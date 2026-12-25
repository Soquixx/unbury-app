import { useEffect, useState, type FormEvent } from 'react';
import { ChevronDown, ChevronUp, X } from 'lucide-react';
import type { Category, ScreenshotCard } from '../types';
import { CATEGORIES } from '../lib/actions';
import { containsSensitiveAuth } from '../lib/rules';

interface CardEditorProps {
  card: ScreenshotCard;
  onSave: (updated: ScreenshotCard) => void;
  onClose: () => void;
}

export function CardEditor({ card, onSave, onClose }: CardEditorProps) {
  const [category, setCategory] = useState<Category>(card.category);
  const [title, setTitle] = useState(card.title);
  const [code, setCode] = useState(card.code);
  const [dateISO, setDateISO] = useState(card.dateISO);
  const [time, setTime] = useState(card.time);
  const [location, setLocation] = useState(card.location);
  const [notes, setNotes] = useState(card.notes);
  const [showRaw, setShowRaw] = useState(false);
  const [blockedWarning, setBlockedWarning] = useState('');

  useEffect(() => {
    setCategory(card.category);
    setTitle(card.title);
    setCode(card.code);
    setDateISO(card.dateISO);
    setTime(card.time);
    setLocation(card.location);
    setNotes(card.notes);
    setShowRaw(false);
    setBlockedWarning('');
  }, [card]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const combined = [title, code, notes].join('\n');
    if (containsSensitiveAuth(combined)) {
      setBlockedWarning(
        'Cards containing OTPs or passwords cannot be saved. Remove the sensitive text first.'
      );
      return;
    }
    setBlockedWarning('');
    onSave({
      ...card,
      category,
      title: title.trim() || card.title,
      code: code.trim(),
      dateISO,
      time,
      location: location.trim(),
      notes: notes.trim(),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-card-heading"
    >
      <div className="cutout-card relative flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden bg-cardstock">
        <div
          className="tape-strip pointer-events-none absolute -top-2.5 left-1/2 h-5 w-28 -translate-x-1/2 -rotate-1"
          aria-hidden="true"
        />

        <div className="flex items-center justify-between border-b border-ink/20 px-5 py-4">
          <h2 id="edit-card-heading" className="font-display text-xl font-bold text-ink">
            Edit cutout
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-ink/20 bg-paper text-ink transition-colors hover:bg-paper-deep cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-y-auto px-5 py-4">
          <div className="space-y-4">
            <div>
              <span className="mb-2 block font-mono text-xs font-medium text-graphite">
                Pile
              </span>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((item) => {
                  const active = category === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setCategory(item)}
                      className={`min-h-[40px] border px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'border-ink bg-ink text-cardstock'
                          : 'border-ink/25 bg-paper text-ink hover:bg-paper-deep'
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="block">
              <span className="mb-1.5 block font-mono text-xs font-medium text-graphite">
                Title
              </span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="What is this screenshot?"
                className="min-h-[44px] w-full border border-ink bg-paper px-3 py-2 text-sm text-ink placeholder:text-graphite/60"
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block font-mono text-xs font-medium text-graphite">
                Coupon or promo code
              </span>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g. SAVE200 or WELCOME15"
                className="min-h-[44px] w-full border border-ink bg-paper px-3 py-2 font-mono text-sm text-ink placeholder:font-sans placeholder:text-graphite/60"
              />
            </label>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block font-mono text-xs font-medium text-graphite">
                  Date
                </span>
                <input
                  type="date"
                  value={dateISO}
                  onChange={(e) => setDateISO(e.target.value)}
                  className="min-h-[44px] w-full border border-ink bg-paper px-3 py-2 font-mono text-sm text-ink"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block font-mono text-xs font-medium text-graphite">
                  Time
                </span>
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="min-h-[44px] w-full border border-ink bg-paper px-3 py-2 font-mono text-sm text-ink"
                />
              </label>
            </div>

            <label className="block">
              <span className="mb-1.5 block font-mono text-xs font-medium text-graphite">
                Place or address
              </span>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Venue name or street address"
                className="min-h-[44px] w-full border border-ink bg-paper px-3 py-2 text-sm text-ink placeholder:text-graphite/60"
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block font-mono text-xs font-medium text-graphite">
                Notes
              </span>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Extra details worth remembering"
                className="w-full resize-y border border-ink bg-paper px-3 py-2 text-sm leading-relaxed text-ink placeholder:text-graphite/60"
              />
            </label>

            {card.rawText && (
              <div className="border-t border-ink/15 pt-3">
                <button
                  type="button"
                  onClick={() => setShowRaw((prev) => !prev)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 font-mono text-xs font-medium text-graphite hover:text-ink cursor-pointer"
                >
                  {showRaw ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  <span>{showRaw ? 'Hide scanned text' : 'Show scanned text'}</span>
                </button>
                {showRaw && (
                  <pre className="mt-2 max-h-40 overflow-y-auto whitespace-pre-wrap break-words border border-ink/20 bg-paper-deep p-3 font-mono text-xs leading-relaxed text-ink">
                    {card.rawText}
                  </pre>
                )}
              </div>
            )}
          </div>

          {blockedWarning && (
            <p
              role="alert"
              className="mt-4 border border-stamp bg-paper px-3 py-2 font-mono text-xs text-stamp"
            >
              {blockedWarning}
            </p>
          )}

          <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-ink/15 pt-4 pb-safe">
            <button
              type="button"
              onClick={onClose}
              className="paper-button min-h-[44px] px-4 py-2 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="accent-button min-h-[44px] px-5 py-2 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              Save changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
