import { createWorker, type LoggerMessage, type Worker } from 'tesseract.js';
import type { OcrProgress, ScreenshotCard } from '../types';
import { classifyByRules, containsSensitiveAuth, deterministicTilt } from './rules';

export const MAX_BATCH = 20;
const THUMB_MAX_DIM = 1100;
const OCR_MIN_DIM = 1100;
const OCR_MAX_DIM = 1800;

export interface ProcessBatchResult {
  cards: ScreenshotCard[];
  unreadableFiles: string[];
  skippedSensitiveFiles: string[];
}

/* -------------------------------------------------------------------------- */
/*          Single Reused Self-Hosted Tesseract.js Worker (Offline-Ready)     */
/* -------------------------------------------------------------------------- */

let sharedWorkerPromise: Promise<Worker> | null = null;
let activeLogger: ((msg: LoggerMessage) => void) | null = null;

function buildAssetUrl(path: string): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}${path}`;
  }
  return path;
}

async function getSharedWorker(): Promise<Worker> {
  if (!sharedWorkerPromise) {
    sharedWorkerPromise = createWorker('eng', 1, {
      workerPath: buildAssetUrl('/tesseract/worker.min.js'),
      corePath: buildAssetUrl('/tesseract/core'),
      langPath: buildAssetUrl('/tesseract/lang'),
      gzip: true,
      cacheMethod: 'write',
      logger: (msg: LoggerMessage) => {
        if (activeLogger) activeLogger(msg);
      },
    }).catch((err) => {
      sharedWorkerPromise = null;
      throw err;
    });
  }
  return sharedWorkerPromise;
}

async function resetSharedWorker(): Promise<void> {
  if (!sharedWorkerPromise) return;
  const oldPromise = sharedWorkerPromise;
  sharedWorkerPromise = null;
  try {
    const worker = await oldPromise;
    await worker.terminate();
  } catch {
    // Ignore cleanup errors
  }
}

/* -------------------------------------------------------------------------- */
/*             Canvas Preprocessing: Resize, Grayscale & Contrast             */
/* -------------------------------------------------------------------------- */

function readFileAsImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    if (file.size === 0) {
      reject(new Error(`Empty file: ${file.name}`));
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      if (img.naturalWidth === 0 || img.naturalHeight === 0) {
        reject(new Error(`Unreadable dimensions: ${file.name}`));
        return;
      }
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Could not decode ${file.name}`));
    };
    img.src = objectUrl;
  });
}

function createLocalThumbnailFromImage(img: HTMLImageElement): string {
  try {
    const scale = Math.min(1, THUMB_MAX_DIM / Math.max(img.width, img.height, 1));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    return canvas.toDataURL('image/jpeg', 0.78);
  } catch {
    return '';
  }
}

function preprocessCanvasForOcr(img: HTMLImageElement): HTMLCanvasElement {
  const longest = Math.max(img.width, img.height, 1);
  let scale = 1;
  if (longest > OCR_MAX_DIM) {
    scale = OCR_MAX_DIM / longest;
  } else if (longest < OCR_MIN_DIM) {
    scale = Math.min(2.2, OCR_MIN_DIM / longest);
  }

  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;

  // Flatten transparency against white paper background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, width, height);

  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;
  const pixelCount = width * height;
  const histogram = new Uint32Array(256);
  const gray = new Uint8Array(pixelCount);

  let luminanceSum = 0;

  for (let i = 0, p = 0; i < data.length; i += 4, p += 1) {
    const lum = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
    gray[p] = lum;
    histogram[lum] += 1;
    luminanceSum += lum;
  }

  const avgLuminance = luminanceSum / Math.max(1, pixelCount);
  const invert = avgLuminance < 118;

  const lowTarget = pixelCount * 0.02;
  const highTarget = pixelCount * 0.98;
  let cumulative = 0;
  let pLow = 0;
  let pHigh = 255;

  for (let v = 0; v < 256; v++) {
    cumulative += histogram[v];
    if (cumulative >= lowTarget) {
      pLow = v;
      break;
    }
  }
  cumulative = 0;
  for (let v = 255; v >= 0; v--) {
    cumulative += histogram[v];
    if (pixelCount - cumulative <= highTarget) {
      pHigh = v;
      break;
    }
  }

  const range = Math.max(16, pHigh - pLow);
  const contrastFactor = 1.45;

  for (let i = 0, p = 0; i < data.length; i += 4, p += 1) {
    const stretched = ((gray[p] - pLow) / range) * 255;
    let boosted = (stretched - 128) * contrastFactor + 128;
    if (invert) {
      boosted = 255 - boosted;
    }
    const val = boosted < 0 ? 0 : boosted > 255 ? 255 : Math.round(boosted);
    data[i] = val;
    data[i + 1] = val;
    data[i + 2] = val;
    data[i + 3] = 255;
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas;
}

/* -------------------------------------------------------------------------- */
/*                                Batch Runner                                */
/* -------------------------------------------------------------------------- */

function makeId(index: number): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `card-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function processScreenshots(
  imageFiles: File[],
  onProgress: (progress: OcrProgress) => void
): Promise<ProcessBatchResult> {
  const batch = imageFiles.slice(0, MAX_BATCH);
  if (batch.length === 0) {
    return { cards: [], unreadableFiles: [], skippedSensitiveFiles: [] };
  }

  const sessionId = `session-${Date.now()}`;
  const total = batch.length;
  let activeIndex = 0;
  let activeName = batch[0].name;

  onProgress({
    stage: 'loading',
    currentIndex: 0,
    total,
    fileName: activeName,
    itemProgress: 0,
    overallProgress: 2,
  });

  activeLogger = (msg: LoggerMessage) => {
    const pct = typeof msg.progress === 'number' ? Math.max(0, Math.min(1, msg.progress)) : 0;
    if (msg.status === 'recognizing text') {
      const overall = Math.round(((activeIndex + pct) / total) * 90 + 8);
      onProgress({
        stage: 'reading',
        currentIndex: activeIndex,
        total,
        fileName: activeName,
        itemProgress: Math.round(pct * 100),
        overallProgress: Math.min(99, overall),
      });
    } else if (activeIndex === 0 && msg.status) {
      onProgress({
        stage: 'loading',
        currentIndex: 0,
        total,
        fileName: activeName,
        itemProgress: Math.round(pct * 100),
        overallProgress: Math.min(12, Math.round(pct * 10 + 2)),
      });
    }
  };

  let worker: Worker;
  try {
    worker = await getSharedWorker();
  } catch (err) {
    activeLogger = null;
    throw err;
  }

  const cards: ScreenshotCard[] = [];
  const unreadableFiles: string[] = [];
  const skippedSensitiveFiles: string[] = [];

  try {
    for (let i = 0; i < batch.length; i++) {
      const file = batch[i];
      activeIndex = i;
      activeName = file.name;

      onProgress({
        stage: 'reading',
        currentIndex: i,
        total,
        fileName: file.name,
        itemProgress: 0,
        overallProgress: Math.round((i / total) * 90 + 8),
      });

      let img: HTMLImageElement;
      try {
        img = await readFileAsImage(file);
      } catch {
        unreadableFiles.push(file.name);
        continue;
      }

      const ocrCanvas = preprocessCanvasForOcr(img);
      let rawText = '';

      try {
        const recognition = await worker.recognize(ocrCanvas);
        rawText = (recognition?.data?.text ?? '').trim();
      } catch {
        try {
          await resetSharedWorker();
          worker = await getSharedWorker();
          const retry = await worker.recognize(ocrCanvas);
          rawText = (retry?.data?.text ?? '').trim();
        } catch {
          rawText = '';
        }
      }

      // Privacy rule: never create or save cards containing OTPs or passwords
      if (containsSensitiveAuth(rawText)) {
        skippedSensitiveFiles.push(file.name);
        continue;
      }

      const thumbUrl = createLocalThumbnailFromImage(img);
      const parsed = classifyByRules(rawText, file.name);
      const id = makeId(i);

      cards.push({
        id,
        sessionId,
        fileName: file.name,
        imageDataUrl: thumbUrl,
        rawText,
        category: parsed.category,
        title: parsed.title,
        code: parsed.code,
        dateISO: parsed.dateISO,
        time: parsed.time,
        location: parsed.location,
        notes: parsed.notes,
        status: 'pending',
        tiltDeg: deterministicTilt(id + file.name),
        createdAt: Date.now() + i,
      });
    }

    onProgress({
      stage: 'done',
      currentIndex: total,
      total,
      fileName: '',
      itemProgress: 100,
      overallProgress: 100,
    });
  } finally {
    activeLogger = null;
  }

  return { cards, unreadableFiles, skippedSensitiveFiles };
}
