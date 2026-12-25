import { useState } from 'react';
import { Download, Share2 } from 'lucide-react';
import type { RecapCounts } from '../types';
import { CATEGORIES } from '../lib/actions';
import {
  buildRecapShareText,
  getPlayfulRecapLine,
  renderRecapPngBlob,
} from '../lib/recapCanvas';

interface RecapViewProps {
  counts: RecapCounts;
  pendingCount: number;
  onDigUp: () => void;
  onOpenSaved: () => void;
}

export function RecapView({ counts, pendingCount, onDigUp, onOpenSaved }: RecapViewProps) {
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');

  const dateLabel = new Date().toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const playfulLine = getPlayfulRecapLine(counts);

  const handleSaveImage = async () => {
    setBusy(true);
    setFeedback('');
    try {
      const blob = await renderRecapPngBlob(counts);
      if (!blob) {
        setFeedback('Could not create poster image in this browser.');
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `unbury-poster-${new Date().toISOString().slice(0, 10)}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setFeedback('9:16 poster saved.');
    } finally {
      setBusy(false);
    }
  };

  const handleShare = async () => {
    setBusy(true);
    setFeedback('');
    try {
      const text = buildRecapShareText(counts);
      const blob = await renderRecapPngBlob(counts);

      if (navigator.share) {
        if (blob) {
          const file = new File([blob], 'unbury-poster.png', { type: 'image/png' });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({ title: 'Unbury recap', text, files: [file] });
            setFeedback('Poster shared.');
            return;
          }
        }
        await navigator.share({ title: 'Unbury recap', text });
        setFeedback('Summary shared.');
        return;
      }

      // Fallback when Web Share API is unavailable (e.g. desktop browsers): save image directly
      if (blob) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `unbury-poster-${new Date().toISOString().slice(0, 10)}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        setFeedback('Share unavailable here — saved 9:16 image instead.');
      }
    } catch {
      // User dismissed share sheet
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mx-auto flex w-full max-w-lg flex-col items-center px-4 py-6 sm:px-6 lg:py-10">
      {/* 9:16 Scrapbook Poster Preview */}
      <article
        className="cutout-card relative flex aspect-[9/16] w-full max-w-[390px] flex-col justify-between p-5 sm:p-7"
        style={{ transform: 'rotate(-0.9deg)' }}
        aria-label="9:16 screenshot recap poster"
      >
        {/* Masking tape strips */}
        <div
          className="tape-strip pointer-events-none absolute -top-3 left-7 h-5 w-20 -rotate-6"
          aria-hidden="true"
        />
        <div
          className="tape-strip pointer-events-none absolute -top-2.5 right-7 h-5 w-20 rotate-6"
          aria-hidden="true"
        />
        <div
          className="tape-strip pointer-events-none absolute -bottom-2.5 left-9 h-4 w-16 rotate-3"
          aria-hidden="true"
        />

        {/* Top header */}
        <div>
          <div className="ticket-edge flex items-baseline justify-between gap-3 pb-3">
            <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">Unbury</h1>
            <span className="font-mono text-[11px] text-graphite tabular-nums">{dateLabel}</span>
          </div>

          {/* Dominant Dug up count */}
          <div className="mt-5">
            <p className="font-mono text-[11px] font-medium text-graphite">
              Screenshots dug up
            </p>
            <p className="mt-0.5 font-display text-6xl font-bold leading-none text-ink tabular-nums sm:text-7xl">
              {counts.totalReviewed}
            </p>
            <div className="mt-2 h-1.5 w-20 bg-stamp" aria-hidden="true" />
          </div>

          {/* Two mini taped cutouts: Rescued vs Dumped */}
          <div className="mt-5 grid grid-cols-2 gap-3 tabular-nums">
            <div
              className="border-[1.5px] border-ink bg-paper p-3 text-center"
              style={{ transform: 'rotate(-1.6deg)' }}
            >
              <p className="font-display text-4xl font-bold leading-none text-stamp">
                {counts.kept}
              </p>
              <p className="mt-1.5 font-mono text-[11px] font-semibold text-ink">Rescued</p>
            </div>

            <div
              className="border-[1.5px] border-ink bg-paper-deep p-3 text-center"
              style={{ transform: 'rotate(1.6deg)' }}
            >
              <p className="font-display text-4xl font-bold leading-none text-ink">
                {counts.dumped}
              </p>
              <p className="mt-1.5 font-mono text-[11px] font-semibold text-graphite">Dumped</p>
            </div>
          </div>

          {/* One playful line based on counts */}
          <p
            className="mt-5 border-y border-dashed border-ink/40 py-3 font-display text-lg font-semibold leading-snug text-ink sm:text-xl"
            style={{ textWrap: 'balance' }}
          >
            {playfulLine}
          </p>

          {/* Compact pile counts (counts only) */}
          <dl className="mt-4 space-y-1.5">
            {CATEGORIES.map((cat) => {
              const total = counts.byCategory[cat];
              const keptCount = counts.keptByCategory[cat];
              return (
                <div
                  key={cat}
                  className="flex items-baseline justify-between border-b border-ink/10 pb-1 text-xs sm:text-sm"
                >
                  <dt className="font-medium text-ink">{cat}</dt>
                  <dd
                    className={`font-mono text-xs tabular-nums ${
                      keptCount > 0 ? 'font-semibold text-stamp' : 'text-graphite'
                    }`}
                  >
                    {keptCount} / {total}
                  </dd>
                </div>
              );
            })}
          </dl>
        </div>

        {/* Bottom footer with privacy note + rubber stamp */}
        <div className="mt-4 flex items-end justify-between gap-3 pt-2">
          <p className="max-w-[175px] font-mono text-[10px] leading-relaxed text-graphite">
            Counts only. Zero screenshot content included.
          </p>

          {counts.totalReviewed > 0 && (
            <div className="rubber-stamp stamp-slam-inline shrink-0 border-stamp px-2.5 py-1 text-xs text-stamp sm:text-sm">
              {pendingCount > 0 ? 'IN PROGRESS' : 'CLEARED'}
            </div>
          )}
        </div>
      </article>

      {/* Primary Share & Save image buttons */}
      <div className="mt-7 grid w-full max-w-[390px] grid-cols-2 gap-3">
        <button
          type="button"
          onClick={handleShare}
          disabled={busy || counts.totalReviewed === 0}
          className="accent-button inline-flex min-h-[50px] items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold whitespace-nowrap cursor-pointer disabled:opacity-45"
        >
          <Share2 className="h-4 w-4" />
          <span>Share</span>
        </button>

        <button
          type="button"
          onClick={handleSaveImage}
          disabled={busy || counts.totalReviewed === 0}
          className="ink-button inline-flex min-h-[50px] items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold whitespace-nowrap cursor-pointer disabled:opacity-45"
        >
          <Download className="h-4 w-4" />
          <span>Save image</span>
        </button>
      </div>

      {feedback && (
        <p className="mt-3 text-center font-mono text-xs text-graphite" role="status">
          {feedback}
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-center gap-5 border-t border-ink/15 pt-5">
        <button
          type="button"
          onClick={onOpenSaved}
          className="min-h-[44px] text-sm font-medium text-ink underline underline-offset-4 hover:text-stamp whitespace-nowrap cursor-pointer"
        >
          Open saved pile
        </button>
        <button
          type="button"
          onClick={onDigUp}
          className="paper-button min-h-[44px] px-4 py-2 text-sm font-medium whitespace-nowrap cursor-pointer"
        >
          Dig up more screenshots
        </button>
      </div>
    </section>
  );
}
