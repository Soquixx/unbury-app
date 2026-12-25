import type { RecapCounts } from '../types';
import { CATEGORIES } from './actions';

export function getPlayfulRecapLine(counts: RecapCounts): string {
  const { totalReviewed, kept: rescued, dumped } = counts;

  if (totalReviewed === 0) {
    return 'Nothing dug up yet. Your camera roll is still winning.';
  }
  if (rescued === 0 && dumped > 0) {
    return dumped >= 10
      ? 'Zero keepers, maximum peace of mind.'
      : 'Pure paper-confetti energy. Nothing kept.';
  }
  if (dumped === 0 && rescued > 0) {
    return rescued >= 8
      ? 'Every single cutout earned its tape.'
      : 'All rescued, zero regrets.';
  }
  if (totalReviewed >= 15) {
    return 'A whole archaeological dig in one sitting.';
  }
  if (dumped > rescued * 2) {
    return 'Ruthless sweep. Your gallery just sighed in relief.';
  }
  if (rescued > dumped * 2) {
    return 'Turns out past-you had pretty good taste.';
  }
  if (rescued === dumped) {
    return 'Half rescued, half torn up. Tidy balance.';
  }
  if (dumped > rescued) {
    return 'More torn paper than to-dos. Not bad at all.';
  }
  return 'Rescued the useful stuff and tossed the clutter.';
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function renderRecapPngBlob(counts: RecapCounts): Promise<Blob | null> {
  // True 9:16 story/poster dimensions
  const width = 1080;
  const height = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Flat newsprint base (no gradients)
  ctx.fillStyle = '#EFEAE0';
  ctx.fillRect(0, 0, width, height);

  // Subtle deterministic paper grain speckles
  for (let i = 0; i < 9000; i++) {
    const x = (i * 733) % width;
    const y = (i * 1291 + Math.floor(i / 4) * 41) % height;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(20,20,19,0.032)' : 'rgba(255,255,255,0.048)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Hand-drawn ink corner doodles on background mat
  ctx.strokeStyle = 'rgba(20, 20, 19, 0.25)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(64, 108);
  ctx.lineTo(94, 88);
  ctx.moveTo(76, 134);
  ctx.lineTo(106, 128);
  ctx.stroke();

  ctx.strokeStyle = '#E12F1D';
  ctx.beginPath();
  ctx.moveTo(width - 96, height - 110);
  ctx.lineTo(width - 62, height - 122);
  ctx.moveTo(width - 82, height - 86);
  ctx.lineTo(width - 54, height - 84);
  ctx.stroke();

  // Main tilted cardstock poster cutout
  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.rotate(-0.015);

  const cardW = 900;
  const cardH = 1620;
  const left = -cardW / 2;
  const top = -cardH / 2;

  // Offset solid ink shadow
  ctx.fillStyle = 'rgba(20, 20, 19, 0.16)';
  ctx.fillRect(left + 18, top + 22, cardW, cardH);

  // Paper body + crisp ink border
  ctx.fillStyle = '#FAF7F2';
  ctx.fillRect(left, top, cardW, cardH);
  ctx.strokeStyle = '#141413';
  ctx.lineWidth = 5;
  ctx.strokeRect(left, top, cardW, cardH);

  // Masking tape strips at top & bottom corners
  const drawTape = (tx: number, ty: number, tw: number, rot: number) => {
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(rot);
    ctx.fillStyle = 'rgba(223, 211, 184, 0.92)';
    ctx.fillRect(-tw / 2, -26, tw, 52);
    ctx.strokeStyle = 'rgba(20, 20, 19, 0.18)';
    ctx.lineWidth = 2;
    ctx.strokeRect(-tw / 2, -26, tw, 52);
    ctx.restore();
  };
  drawTape(left + 150, top - 4, 240, -0.14);
  drawTape(left + cardW - 145, top - 2, 220, 0.13);
  drawTape(left + 135, top + cardH + 2, 180, 0.1);

  // Poster top wordmark & date
  ctx.fillStyle = '#141413';
  ctx.font = '700 76px Fraunces, Georgia, serif';
  ctx.textBaseline = 'top';
  ctx.fillText('Unbury', left + 68, top + 76);

  const dateLabel = new Date().toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  ctx.fillStyle = '#55524A';
  ctx.font = '500 28px "IBM Plex Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(dateLabel, left + cardW - 68, top + 104);
  ctx.textAlign = 'left';

  // Dashed ticket divider
  ctx.strokeStyle = '#141413';
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.moveTo(left + 68, top + 190);
  ctx.lineTo(left + cardW - 68, top + 190);
  ctx.stroke();
  ctx.setLineDash([]);

  // Hero stat: Dug up
  ctx.fillStyle = '#55524A';
  ctx.font = '600 26px "IBM Plex Mono", monospace';
  ctx.fillText('SCREENSHOTS DUG UP', left + 68, top + 248);

  ctx.fillStyle = '#141413';
  ctx.font = '700 210px Fraunces, Georgia, serif';
  ctx.fillText(String(counts.totalReviewed), left + 62, top + 286);

  // Hand-drawn vermilion underline flourish beneath hero number
  ctx.strokeStyle = '#E12F1D';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(left + 68, top + 518);
  ctx.lineTo(left + 320, top + 510);
  ctx.stroke();

  // Secondary side-by-side taped cutouts: Rescued vs Dumped
  const splitTop = top + 576;
  const halfW = (cardW - 136 - 32) / 2;

  // Rescued card
  ctx.save();
  ctx.translate(left + 68 + halfW / 2, splitTop + 125);
  ctx.rotate(-0.025);
  ctx.fillStyle = '#EFEAE0';
  ctx.fillRect(-halfW / 2, -120, halfW, 240);
  ctx.strokeStyle = '#141413';
  ctx.lineWidth = 4;
  ctx.strokeRect(-halfW / 2, -120, halfW, 240);
  ctx.fillStyle = '#E12F1D';
  ctx.font = '700 116px Fraunces, Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(counts.kept), 0, -78);
  ctx.fillStyle = '#141413';
  ctx.font = '600 28px "IBM Plex Mono", monospace';
  ctx.fillText('RESCUED', 0, 56);
  ctx.restore();

  // Dumped card
  ctx.save();
  ctx.translate(left + 68 + halfW + 32 + halfW / 2, splitTop + 125);
  ctx.rotate(0.025);
  ctx.fillStyle = '#E4DDD0';
  ctx.fillRect(-halfW / 2, -120, halfW, 240);
  ctx.strokeStyle = '#141413';
  ctx.lineWidth = 4;
  ctx.strokeRect(-halfW / 2, -120, halfW, 240);
  ctx.fillStyle = '#141413';
  ctx.font = '700 116px Fraunces, Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(counts.dumped), 0, -78);
  ctx.fillStyle = '#55524A';
  ctx.font = '600 28px "IBM Plex Mono", monospace';
  ctx.fillText('DUMPED', 0, 56);
  ctx.restore();
  ctx.textAlign = 'left';

  // Playful one-liner quote box
  const lineTop = splitTop + 318;
  ctx.strokeStyle = '#141413';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(left + 68, lineTop);
  ctx.lineTo(left + cardW - 68, lineTop);
  ctx.stroke();
  ctx.setLineDash([]);

  const playful = getPlayfulRecapLine(counts);
  ctx.fillStyle = '#141413';
  ctx.font = '600 44px Fraunces, Georgia, serif';
  const wrapped = wrapCanvasText(ctx, playful, cardW - 136);
  wrapped.slice(0, 3).forEach((ln, idx) => {
    ctx.fillText(ln, left + 68, lineTop + 42 + idx * 58);
  });

  // Breakdown by pile (counts only)
  const listTop = lineTop + 42 + Math.max(2, wrapped.slice(0, 3).length) * 58 + 56;
  ctx.fillStyle = '#55524A';
  ctx.font = '600 24px "IBM Plex Mono", monospace';
  ctx.fillText('BY PILE (COUNTS ONLY)', left + 68, listTop);

  let rowY = listTop + 58;
  for (const cat of CATEGORIES) {
    const total = counts.byCategory[cat];
    const keptCount = counts.keptByCategory[cat];

    ctx.fillStyle = '#141413';
    ctx.font = '600 34px "DM Sans", system-ui, sans-serif';
    ctx.fillText(cat, left + 68, rowY);

    ctx.fillStyle = keptCount > 0 ? '#E12F1D' : '#55524A';
    ctx.font = '600 30px "IBM Plex Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`${keptCount} / ${total}`, left + cardW - 68, rowY + 4);
    ctx.textAlign = 'left';

    ctx.strokeStyle = '#DFD8CC';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(left + 68, rowY + 56);
    ctx.lineTo(left + cardW - 68, rowY + 56);
    ctx.stroke();

    rowY += 78;
  }

  // Rubber stamp bottom right
  if (counts.totalReviewed > 0) {
    ctx.save();
    ctx.translate(left + cardW - 208, top + cardH - 128);
    ctx.rotate(-0.14);
    ctx.strokeStyle = '#E12F1D';
    ctx.lineWidth = 7;
    ctx.strokeRect(-132, -46, 264, 92);
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-120, -34, 240, 68);
    ctx.fillStyle = '#E12F1D';
    ctx.font = '600 38px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CLEARED', 0, 2);
    ctx.restore();
  }

  // Privacy note bottom left
  ctx.fillStyle = '#55524A';
  ctx.font = '500 23px "IBM Plex Mono", monospace';
  ctx.fillText('Counts only.', left + 68, top + cardH - 140);
  ctx.fillText('No screenshots included.', left + 68, top + cardH - 102);

  ctx.restore();

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}

export function buildRecapShareText(counts: RecapCounts): string {
  const playful = getPlayfulRecapLine(counts);
  return [
    `Unbury — ${counts.totalReviewed} dug up · ${counts.kept} rescued · ${counts.dumped} dumped`,
    playful,
    '(Counts only — no screenshot content shared.)',
  ].join('\n');
}
