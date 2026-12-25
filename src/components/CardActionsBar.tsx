import { useState } from 'react';
import { CalendarPlus, Check, Copy, ExternalLink } from 'lucide-react';
import type { ScreenshotCard } from '../types';
import { buildMapsSearchUrl, copyToClipboard, downloadIcsFile } from '../lib/actions';

interface CardActionsBarProps {
  card: ScreenshotCard;
  compact?: boolean;
  onRequestEdit?: () => void;
}

export function CardActionsBar({ card, compact = false, onRequestEdit }: CardActionsBarProps) {
  const [copied, setCopied] = useState(false);
  const [icsSaved, setIcsSaved] = useState(false);

  const hasDate = Boolean(card.dateISO && /^\d{4}-\d{2}-\d{2}$/.test(card.dateISO));
  const showCopy = Boolean(card.code.trim()) || card.category === 'Code';
  const showCalendar =
    hasDate || card.category === 'Deadline' || card.category === 'Event';
  const showMaps =
    Boolean(card.location.trim()) || card.category === 'Place' || card.category === 'Event';

  const handleCopy = async () => {
    const value = card.code.trim() || card.title.trim();
    const ok = await copyToClipboard(value);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleCalendarClick = () => {
    if (!hasDate) {
      if (onRequestEdit) onRequestEdit();
      return;
    }
    const ok = downloadIcsFile(card);
    if (ok) {
      setIcsSaved(true);
      setTimeout(() => setIcsSaved(false), 1800);
    }
  };

  const sizeClass = compact
    ? 'min-h-[40px] px-3 py-1.5 text-xs'
    : 'min-h-[44px] px-3.5 py-2 text-sm';

  if (!showCopy && !showCalendar && !showMaps) {
    return (
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={handleCalendarClick}
          className={`paper-button inline-flex items-center justify-center gap-1.5 font-medium whitespace-nowrap shrink-0 cursor-pointer ${sizeClass}`}
        >
          <CalendarPlus className="h-4 w-4" />
          <span>Add date for .ics</span>
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {showCopy && (
        <button
          type="button"
          onClick={handleCopy}
          className={`accent-button inline-flex items-center justify-center gap-1.5 font-medium whitespace-nowrap shrink-0 cursor-pointer ${sizeClass}`}
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          <span>{copied ? 'Copied' : 'Copy code'}</span>
        </button>
      )}

      {showCalendar && (
        <button
          type="button"
          onClick={handleCalendarClick}
          className={`paper-button inline-flex items-center justify-center gap-1.5 font-medium whitespace-nowrap shrink-0 cursor-pointer ${sizeClass}`}
        >
          {icsSaved ? <Check className="h-4 w-4 text-stamp" /> : <CalendarPlus className="h-4 w-4" />}
          <span>
            {icsSaved
              ? 'Downloaded .ics'
              : hasDate
                ? 'Download .ics'
                : 'Add date for .ics'}
          </span>
        </button>
      )}

      {showMaps && (
        <a
          href={buildMapsSearchUrl(card)}
          target="_blank"
          rel="noopener noreferrer"
          className={`paper-button inline-flex items-center justify-center gap-1.5 font-medium whitespace-nowrap shrink-0 ${sizeClass}`}
        >
          <ExternalLink className="h-4 w-4" />
          <span>Open Maps</span>
        </a>
      )}
    </div>
  );
}
