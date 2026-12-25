import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { Archive, FolderUp, Layers, ReceiptText, TestTube2 } from 'lucide-react';
import type { AppView, OcrProgress, ScreenshotCard } from './types';
import { clearAllCards, deleteCard, getAllCards, saveCard, saveCardsBatch } from './lib/db';
import { MAX_BATCH, processScreenshots } from './lib/ocr';
import { computeRecapCounts } from './lib/actions';
import { generateSampleScreenshotFiles } from './lib/sampleScreenshots';
import { ScanningOverlay } from './components/ScanningOverlay';
import { SwipeDeck } from './components/SwipeDeck';
import { SavedListView } from './components/SavedListView';
import { RecapView } from './components/RecapView';
import { CardEditor } from './components/CardEditor';
import { ScrapbookDoodle } from './components/ScrapbookDoodle';
import { OfflineBanner, PWAInstallButton } from './components/PWAControls';

const IMAGE_EXT_RE = /\.(png|jpe?g|webp|gif|bmp|avif)$/i;

function isImageFile(file: File): boolean {
  if (file.type && file.type.startsWith('image/')) return true;
  if (!file.type && IMAGE_EXT_RE.test(file.name)) return true;
  return IMAGE_EXT_RE.test(file.name);
}

function summarizeFileNames(names: string[], limit = 3): string {
  if (names.length <= limit) return names.join(', ');
  return `${names.slice(0, limit).join(', ')} +${names.length - limit} more`;
}

export default function App() {
  const [view, setView] = useState<AppView>('desk');
  const [cards, setCards] = useState<ScreenshotCard[]>([]);
  const [loadingDb, setLoadingDb] = useState(true);
  const [ocrProgress, setOcrProgress] = useState<OcrProgress | null>(null);
  const [notice, setNotice] = useState<string>('');
  const [editingCard, setEditingCard] = useState<ScreenshotCard | null>(null);
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    getAllCards()
      .then((stored) => {
        if (!active) return;
        setCards(stored);
      })
      .catch(() => {
        if (!active) return;
        setNotice('Could not open local IndexedDB storage in this browser.');
      })
      .finally(() => {
        if (active) setLoadingDb(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const pendingCards = useMemo(() => cards.filter((c) => c.status === 'pending'), [cards]);
  const keptCount = useMemo(() => cards.filter((c) => c.status === 'do').length, [cards]);
  const dumpedCount = useMemo(() => cards.filter((c) => c.status === 'dump').length, [cards]);
  const recapCounts = useMemo(() => computeRecapCounts(cards), [cards]);

  const openFilePicker = useCallback(() => {
    if (ocrProgress) return;
    fileInputRef.current?.click();
  }, [ocrProgress]);

  const ingestFiles = useCallback(async (rawList: File[]) => {
    const validImages: File[] = [];
    const wrongTypeNames: string[] = [];

    for (const file of rawList) {
      if (isImageFile(file)) {
        validImages.push(file);
      } else {
        wrongTypeNames.push(file.name || 'unnamed file');
      }
    }

    if (validImages.length === 0) {
      const skippedText =
        wrongTypeNames.length > 0
          ? `Skipped non-image files: ${summarizeFileNames(wrongTypeNames)}. `
          : '';
      setNotice(`${skippedText}Choose PNG, JPG, WebP, GIF, or BMP screenshots.`);
      return;
    }

    const messages: string[] = [];
    if (wrongTypeNames.length > 0) {
      messages.push(
        `Skipped ${wrongTypeNames.length} unsupported ${
          wrongTypeNames.length === 1 ? 'file' : 'files'
        } (${summarizeFileNames(wrongTypeNames)}).`
      );
    }

    let batch = validImages;
    if (validImages.length > MAX_BATCH) {
      const extra = validImages.length - MAX_BATCH;
      batch = validImages.slice(0, MAX_BATCH);
      messages.push(
        `Picked the first ${MAX_BATCH} screenshots (${extra} extra ${
          extra === 1 ? 'file was' : 'files were'
        } skipped).`
      );
    }

    setView('desk');
    setNotice(messages.join(' '));

    try {
      const {
        cards: processed,
        unreadableFiles,
        skippedSensitiveFiles,
      } = await processScreenshots(batch, (progress) => {
        setOcrProgress(progress);
      });

      if (skippedSensitiveFiles.length > 0) {
        messages.push(
          `Skipped ${skippedSensitiveFiles.length} ${
            skippedSensitiveFiles.length === 1 ? 'screenshot' : 'screenshots'
          } containing an OTP or password (never saved).`
        );
      }

      if (unreadableFiles.length > 0) {
        messages.push(
          `Could not open ${unreadableFiles.length} unreadable ${
            unreadableFiles.length === 1 ? 'image' : 'images'
          } (${summarizeFileNames(unreadableFiles)}).`
        );
      }

      if (processed.length > 0) {
        await saveCardsBatch(processed).catch(() => undefined);
        setCards((prev) => [...processed, ...prev]);
      } else if (unreadableFiles.length > 0 && skippedSensitiveFiles.length === 0) {
        messages.push('No readable screenshots were added.');
      }

      setOcrProgress(null);
      setNotice(messages.join(' '));
    } catch {
      setOcrProgress(null);
      setNotice(
        'Local OCR reader could not start. If you are offline on your first visit, connect once to cache the reader files.'
      );
    }
  }, []);

  const handleTrySamples = useCallback(async () => {
    if (ocrProgress) return;
    setNotice('');
    try {
      const sampleFiles = await generateSampleScreenshotFiles();
      await ingestFiles(sampleFiles);
    } catch {
      setNotice('Could not generate sample screenshots in this browser.');
    }
  }, [ingestFiles, ocrProgress]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    if (files.length > 0) {
      void ingestFiles(files);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    if (ocrProgress) return;
    const files = e.dataTransfer?.files ? Array.from(e.dataTransfer.files) : [];
    if (files.length > 0) {
      void ingestFiles(files);
    }
  };

  const handleDecide = useCallback(
    async (card: ScreenshotCard, decision: 'do' | 'dump') => {
      const updated: ScreenshotCard = {
        ...card,
        status: decision,
        decidedAt: Date.now(),
      };
      setCards((prev) => {
        const next = prev.map((c) => (c.id === card.id ? updated : c));
        const remaining = next.filter((c) => c.status === 'pending').length;
        if (remaining === 0) {
          setView('recap');
        }
        return next;
      });
      setUndoStack((prev) => [...prev.slice(-19), card.id]);
      await saveCard(updated).catch(() => undefined);
    },
    []
  );

  const handleUndo = useCallback(async () => {
    const lastId = undoStack[undoStack.length - 1];
    if (!lastId) return;
    setUndoStack((prev) => prev.slice(0, -1));

    let restored: ScreenshotCard | undefined;
    setCards((prev) =>
      prev.map((c) => {
        if (c.id === lastId) {
          restored = { ...c, status: 'pending', decidedAt: undefined };
          return restored;
        }
        return c;
      })
    );
    setView('desk');
    if (restored) {
      await saveCard(restored).catch(() => undefined);
    }
  }, [undoStack]);

  const handleSaveEdit = useCallback(async (updated: ScreenshotCard) => {
    const saved = await saveCard(updated).catch(() => false);
    if (!saved) {
      setNotice('Cards containing OTPs or passwords are never saved.');
      setCards((prev) => prev.filter((c) => c.id !== updated.id));
      return;
    }
    setCards((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  }, []);

  const handleToggleSavedStatus = useCallback(
    async (card: ScreenshotCard, status: 'do' | 'dump') => {
      const updated: ScreenshotCard = { ...card, status, decidedAt: Date.now() };
      setCards((prev) => prev.map((c) => (c.id === card.id ? updated : c)));
      await saveCard(updated).catch(() => undefined);
    },
    []
  );

  const handleDeleteCard = useCallback(async (id: string) => {
    setCards((prev) => prev.filter((c) => c.id !== id));
    setUndoStack((prev) => prev.filter((item) => item !== id));
    await deleteCard(id).catch(() => undefined);
  }, []);

  const handleClearAll = useCallback(async () => {
    setCards([]);
    setUndoStack([]);
    setNotice('Cleared all saved cards from this browser.');
    await clearAllCards().catch(() => undefined);
  }, []);

  const isScanning = ocrProgress !== null;
  const showEmptyHero = !loadingDb && !isScanning && pendingCards.length === 0;

  return (
    <div className="paper-surface flex min-h-dvh flex-col text-ink">
      {/* Hidden local file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFileChange}
        className="hidden"
        aria-hidden="true"
      />

      {/* Top Bar: strict 3-zone contract on desktop, compact 48px on mobile */}
      <header className="sticky top-0 z-30 border-b-[1.5px] border-ink bg-paper">
        <div className="mx-auto flex h-12 max-w-6xl items-center justify-between gap-8 px-4 sm:h-16 sm:px-6">
          {/* Zone 1: Wordmark */}
          <button
            type="button"
            onClick={() => setView('desk')}
            className="font-display text-2xl font-bold tracking-tight text-ink whitespace-nowrap shrink-0 cursor-pointer"
          >
            Unbury
          </button>

          {/* Zone 2: Single-line nav links (desktop) */}
          <nav className="hidden items-center gap-7 md:flex" aria-label="Primary navigation">
            {(
              [
                { id: 'desk', label: 'Deck' },
                { id: 'saved', label: `Saved (${keptCount})` },
                { id: 'recap', label: 'Recap' },
              ] as const
            ).map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  className={`min-h-[40px] border-b-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'border-stamp text-ink'
                      : 'border-transparent text-graphite hover:text-ink'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action */}
          <button
            type="button"
            onClick={openFilePicker}
            disabled={isScanning}
            className="ink-button inline-flex min-h-[36px] items-center justify-center px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 sm:min-h-[40px] sm:px-4 sm:text-sm"
          >
            Dig up screenshots
          </button>
        </div>
      </header>

      {/* Main content area */}
      <main className="flex-1 pb-20 md:pb-10">
        <OfflineBanner />

        {notice && (
          <div className="mx-auto mt-3 max-w-4xl px-4 sm:px-6" role="status">
            <div className="flex items-start justify-between gap-3 border border-ink/35 bg-cardstock px-4 py-2.5 text-xs leading-relaxed text-ink sm:text-sm">
              <span>{notice}</span>
              <button
                type="button"
                onClick={() => setNotice('')}
                className="min-h-[32px] shrink-0 font-mono text-xs font-medium text-graphite hover:text-ink whitespace-nowrap cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {isScanning && ocrProgress && <ScanningOverlay progress={ocrProgress} />}

        {!isScanning && view === 'desk' && loadingDb && (
          <div className="mx-auto max-w-lg px-4 py-20 text-center font-mono text-xs text-graphite">
            Opening local scrapbook…
          </div>
        )}

        {!isScanning && view === 'desk' && !loadingDb && pendingCards.length > 0 && (
          <SwipeDeck
            pendingCards={pendingCards}
            keptCount={keptCount}
            dumpedCount={dumpedCount}
            canUndo={undoStack.length > 0}
            onDecide={handleDecide}
            onUndo={handleUndo}
            onEdit={setEditingCard}
            onOpenRecap={() => setView('recap')}
          />
        )}

        {view === 'desk' && showEmptyHero && (
          <section
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragOver(true);
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={handleDrop}
            className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14 lg:py-20"
          >
            {/* Left column: Hero pitch & dominant CTA */}
            <div>
              <p className="font-mono text-xs text-graphite">
                Zero uploads · Works offline after first load
              </p>

              <h1
                className="mt-3 font-display text-[clamp(2.4rem,5vw,4.1rem)] font-bold leading-[1.06] tracking-tight text-ink"
                style={{ textWrap: 'balance' }}
              >
                Turn forgotten screenshots into actions.
              </h1>

              <p className="mt-5 max-w-[54ch] text-base leading-relaxed text-graphite sm:text-lg">
                Pick up to 20 screenshots at a time. Unbury reads text locally, sorts each cutout
                into Code, Deadline, Event, Place, or Check this, and lets you swipe right to act
                or left to tear and dump.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={openFilePicker}
                  className="accent-button inline-flex min-h-[52px] items-center justify-center gap-2.5 px-6 py-3 text-base font-semibold whitespace-nowrap cursor-pointer"
                >
                  <FolderUp className="h-5 w-5" />
                  <span>Dig up screenshots</span>
                </button>

                <button
                  type="button"
                  onClick={handleTrySamples}
                  disabled={isScanning}
                  className="paper-button inline-flex min-h-[52px] items-center justify-center gap-2 px-5 py-3 text-sm font-semibold whitespace-nowrap cursor-pointer disabled:opacity-50"
                >
                  <TestTube2 className="h-4 w-4" />
                  <span>Try sample screenshots</span>
                </button>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-4">
                <PWAInstallButton />
                {recapCounts.totalReviewed > 0 && (
                  <button
                    type="button"
                    onClick={() => setView('saved')}
                    className="min-h-[40px] text-sm font-medium text-ink underline underline-offset-4 hover:text-stamp whitespace-nowrap cursor-pointer"
                  >
                    Open saved pile ({keptCount})
                  </button>
                )}
              </div>

              <div className="mt-8 grid max-w-md grid-cols-3 gap-4 border-t border-ink/20 pt-5">
                <div>
                  <p className="font-mono text-sm font-semibold text-ink tabular-nums">Max 20</p>
                  <p className="mt-0.5 text-xs text-graphite">Per batch</p>
                </div>
                <div>
                  <p className="font-mono text-sm font-semibold text-ink">Self-hosted</p>
                  <p className="mt-0.5 text-xs text-graphite">Local OCR</p>
                </div>
                <div>
                  <p className="font-mono text-sm font-semibold text-ink">IndexedDB</p>
                  <p className="mt-0.5 text-xs text-graphite">Saved on device</p>
                </div>
              </div>
            </div>

            {/* Right column: Tactile scrapbook collage preview */}
            <div className="relative mx-auto w-full max-w-md lg:max-w-none">
              <div
                className={`cutout-card relative p-6 transition-transform duration-150 sm:p-8 ${
                  isDragOver ? 'border-stamp bg-paper-deep' : ''
                }`}
                style={{ transform: 'rotate(-1.2deg)' }}
              >
                <div
                  className="tape-strip pointer-events-none absolute -top-3 left-8 h-6 w-24 -rotate-6"
                  aria-hidden="true"
                />
                <div
                  className="tape-strip pointer-events-none absolute -top-3 right-8 h-6 w-20 rotate-6"
                  aria-hidden="true"
                />

                <div className="mb-3 flex justify-center">
                  <ScrapbookDoodle />
                </div>

                <p className="font-mono text-xs text-graphite">Five plain-rule piles</p>

                <div className="mt-4 divide-y divide-ink/15 border-y border-ink/20">
                  {[
                    { pile: 'Code', detail: 'Copy coupon or promo code' },
                    { pile: 'Deadline', detail: 'Download an .ics reminder file' },
                    { pile: 'Event', detail: 'Save date, time, and venue to calendar' },
                    { pile: 'Place', detail: 'Open a Google Maps search' },
                    { pile: 'Check this', detail: 'Edit label or dump in one swipe' },
                  ].map((row) => (
                    <div
                      key={row.pile}
                      className="flex items-baseline justify-between gap-4 py-3 text-sm"
                    >
                      <span className="font-mono text-xs font-semibold text-stamp whitespace-nowrap shrink-0">
                        {row.pile}
                      </span>
                      <span className="text-right text-graphite">{row.detail}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-6 flex items-center justify-between gap-4">
                  <span className="font-mono text-xs text-graphite">
                    {isDragOver ? 'Drop images to start sorting' : 'Or drop screenshots right here'}
                  </span>
                  <div
                    className="rubber-stamp shrink-0 border-stamp text-xs text-stamp"
                    style={{ transform: 'rotate(-7deg)' }}
                  >
                    OFFLINE OK
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {!isScanning && view === 'saved' && (
          <SavedListView
            cards={cards}
            onEdit={setEditingCard}
            onToggleStatus={handleToggleSavedStatus}
            onDelete={handleDeleteCard}
            onClearAll={handleClearAll}
            onDigUp={openFilePicker}
          />
        )}

        {!isScanning && view === 'recap' && (
          <RecapView
            counts={recapCounts}
            pendingCount={pendingCards.length}
            onDigUp={openFilePicker}
            onOpenSaved={() => setView('saved')}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed right-0 bottom-0 left-0 z-40 border-t-[1.5px] border-ink bg-paper pb-safe md:hidden"
      >
        <div className="grid h-14 grid-cols-3 items-center">
          {(
            [
              { id: 'desk', label: 'Deck', Icon: Layers },
              { id: 'saved', label: `Saved (${keptCount})`, Icon: Archive },
              { id: 'recap', label: 'Recap', Icon: ReceiptText },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = view === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setView(id)}
                className={`flex h-full min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                  active ? 'text-stamp' : 'text-graphite'
                }`}
              >
                <Icon className="h-[19px] w-[19px]" strokeWidth={active ? 2.4 : 1.9} />
                <span className="tabular-nums">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Card editor modal */}
      {editingCard && (
        <CardEditor
          card={editingCard}
          onSave={handleSaveEdit}
          onClose={() => setEditingCard(null)}
        />
      )}
    </div>
  );
}
