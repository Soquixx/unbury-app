import { useMemo, useState } from 'react';
import { Pencil, RotateCcw, Trash2 } from 'lucide-react';
import type { Category, ScreenshotCard } from '../types';
import { CATEGORIES, formatShortDate, formatShortTime } from '../lib/actions';
import { CardActionsBar } from './CardActionsBar';
import { ScrapbookDoodle } from './ScrapbookDoodle';

interface SavedListViewProps {
  cards: ScreenshotCard[];
  onEdit: (card: ScreenshotCard) => void;
  onToggleStatus: (card: ScreenshotCard, status: 'do' | 'dump') => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
  onDigUp: () => void;
}

type StatusFilter = 'do' | 'dump' | 'all';

export function SavedListView({
  cards,
  onEdit,
  onToggleStatus,
  onDelete,
  onClearAll,
  onDigUp,
}: SavedListViewProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('do');
  const [categoryFilter, setCategoryFilter] = useState<Category | 'All'>('All');
  const [confirmClear, setConfirmClear] = useState(false);

  const reviewed = useMemo(() => cards.filter((c) => c.status !== 'pending'), [cards]);

  const filtered = useMemo(() => {
    return reviewed
      .filter((c) => (statusFilter === 'all' ? true : c.status === statusFilter))
      .filter((c) => (categoryFilter === 'All' ? true : c.category === categoryFilter))
      .sort((a, b) => (b.decidedAt ?? b.createdAt) - (a.decidedAt ?? a.createdAt));
  }, [reviewed, statusFilter, categoryFilter]);

  const keptTotal = reviewed.filter((c) => c.status === 'do').length;
  const dumpedTotal = reviewed.filter((c) => c.status === 'dump').length;

  return (
    <section className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:py-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink/20 pb-5">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">Saved pile</h1>
          <p className="mt-1 font-mono text-xs text-graphite tabular-nums">
            {keptTotal} Do it · {dumpedTotal} Dump it · Stored in browser IndexedDB
          </p>
        </div>

        {reviewed.length > 0 && (
          <div className="flex items-center gap-2">
            {confirmClear ? (
              <>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="paper-button min-h-[40px] px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                  }}
                  className="accent-button min-h-[40px] px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer"
                >
                  Confirm wipe
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="paper-button min-h-[40px] px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer"
              >
                Clear saved
              </button>
            )}
          </div>
        )}
      </div>

      {/* Interactive filters */}
      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'do', label: `Do it (${keptTotal})` },
              { id: 'dump', label: `Dump it (${dumpedTotal})` },
              { id: 'all', label: `All (${reviewed.length})` },
            ] as const
          ).map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`min-h-[40px] border px-3 py-1.5 text-xs font-medium tabular-nums whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'border-ink bg-ink text-cardstock'
                    : 'border-ink/25 bg-cardstock text-ink hover:bg-paper-deep'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['All', ...CATEGORIES] as const).map((cat) => {
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`min-h-[40px] border px-2.5 py-1.5 font-mono text-xs whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'border-stamp bg-stamp text-cardstock'
                    : 'border-ink/20 bg-paper text-graphite hover:bg-paper-deep hover:text-ink'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Empty states */}
      {reviewed.length === 0 ? (
        <div className="cutout-card-sm mt-10 p-8 text-center" style={{ transform: 'rotate(-0.6deg)' }}>
          <div className="mb-3 flex justify-center">
            <ScrapbookDoodle compact />
          </div>
          <h2 className="font-display text-2xl font-bold text-ink">Nothing filed yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-graphite">
            Swipe right on a screenshot to keep it here for quick calendar downloads, maps links,
            and code copies.
          </p>
          <button
            type="button"
            onClick={onDigUp}
            className="accent-button mt-5 min-h-[48px] px-6 py-2.5 text-sm font-semibold whitespace-nowrap cursor-pointer"
          >
            Dig up screenshots
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-10 border-t border-dashed border-ink/30 pt-8 text-center">
          <p className="text-sm text-graphite">No cards match this filter.</p>
          <button
            type="button"
            onClick={() => {
              setStatusFilter('all');
              setCategoryFilter('All');
            }}
            className="paper-button mt-4 min-h-[40px] px-4 py-2 text-xs font-medium cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
          {filtered.map((card, index) => {
            const meta = [
              card.category,
              formatShortDate(card.dateISO),
              formatShortTime(card.time),
              card.status === 'do' ? 'Do it' : 'Dump it',
            ].filter(Boolean);

            return (
              <article
                key={card.id}
                className="cutout-card-sm relative flex flex-col justify-between p-5"
                style={{
                  transform: `rotate(${index % 2 === 0 ? -0.5 : 0.6}deg)`,
                }}
              >
                <div
                  className="tape-strip pointer-events-none absolute -top-2.5 left-6 h-5 w-16 -rotate-3"
                  aria-hidden="true"
                />

                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-x-2 font-mono text-xs text-graphite tabular-nums">
                        {meta.map((part, i) => (
                          <span key={`${part}-${i}`} className="inline-flex items-center gap-2">
                            {i > 0 && <span aria-hidden="true">·</span>}
                            <span className={i === 0 ? 'font-semibold text-stamp' : ''}>{part}</span>
                          </span>
                        ))}
                      </p>
                      <h3 className="mt-1 font-display text-xl font-bold leading-snug text-ink">
                        {card.title}
                      </h3>
                    </div>

                    {card.imageDataUrl && (
                      <img
                        src={card.imageDataUrl}
                        alt={card.title}
                        referrerPolicy="no-referrer"
                        className="h-14 w-14 shrink-0 border border-ink/25 bg-paper-deep object-cover object-top"
                      />
                    )}
                  </div>

                  {card.code && (
                    <p className="mt-3 border border-dashed border-ink/40 bg-paper px-3 py-1.5 font-mono text-sm font-semibold tracking-wider text-ink">
                      {card.code}
                    </p>
                  )}

                  {card.location && (
                    <p className="mt-2.5 text-sm text-ink">
                      <span className="font-mono text-xs text-graphite">Place: </span>
                      {card.location}
                    </p>
                  )}

                  {card.notes && card.notes !== card.rawText && (
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-graphite">
                      {card.notes}
                    </p>
                  )}

                  <div className="mt-3">
                    <p className="mb-1 font-mono text-[11px] font-medium text-graphite">Raw text</p>
                    <pre className="max-h-24 overflow-y-auto whitespace-pre-wrap break-words border border-ink/20 bg-paper-deep px-2.5 py-2 font-mono text-[11px] leading-relaxed text-ink">
                      {card.rawText || '(No text detected)'}
                    </pre>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-ink/15 pt-3.5">
                  <CardActionsBar
                    card={card}
                    compact
                    onRequestEdit={() => onEdit(card)}
                  />

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEdit(card)}
                      aria-label="Edit card"
                      className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center border border-ink/25 bg-paper text-ink hover:bg-paper-deep cursor-pointer"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleStatus(card, card.status === 'do' ? 'dump' : 'do')}
                      aria-label={card.status === 'do' ? 'Move to Dump it' : 'Move to Do it'}
                      title={card.status === 'do' ? 'Move to Dump it' : 'Move to Do it'}
                      className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center border border-ink/25 bg-paper text-ink hover:bg-paper-deep cursor-pointer"
                    >
                      <RotateCcw className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(card.id)}
                      aria-label="Delete card"
                      className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center border border-ink/25 bg-paper text-ink hover:bg-stamp hover:text-cardstock cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
