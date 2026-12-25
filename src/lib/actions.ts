import type { Category, RecapCounts, ScreenshotCard } from '../types';

export const CATEGORIES: Category[] = ['Code', 'Deadline', 'Event', 'Place', 'Check this'];

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function formatIcsStamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

export function buildIcsContent(card: ScreenshotCard): string | null {
  if (!card.dateISO || !/^\d{4}-\d{2}-\d{2}$/.test(card.dateISO)) {
    return null;
  }

  const pad = (n: number) => String(n).padStart(2, '0');
  const [year, month, day] = card.dateISO.split('-').map(Number);
  const hasTime = /^\d{2}:\d{2}$/.test(card.time);

  let dtStartLine = '';
  let dtEndLine = '';

  if (hasTime) {
    const [hour, minute] = card.time.split(':').map(Number);
    const start = new Date(year, month - 1, day, hour, minute);
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    dtStartLine = `DTSTART:${formatIcsStamp(start)}`;
    dtEndLine = `DTEND:${formatIcsStamp(end)}`;
  } else {
    const startCompact = `${year}${pad(month)}${pad(day)}`;
    const nextDay = new Date(year, month - 1, day + 1);
    const endCompact = `${nextDay.getFullYear()}${pad(nextDay.getMonth() + 1)}${pad(nextDay.getDate())}`;
    dtStartLine = `DTSTART;VALUE=DATE:${startCompact}`;
    dtEndLine = `DTEND;VALUE=DATE:${endCompact}`;
  }

  const summary = card.title.trim() || `${card.category} reminder`;
  const descriptionParts = [
    card.code ? `Code: ${card.code}` : '',
    card.notes.trim(),
  ].filter(Boolean);

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Unbury//Local Screenshot Actions//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${card.id}@unbury.local`,
    `DTSTAMP:${formatIcsStamp(new Date())}`,
    dtStartLine,
    dtEndLine,
    `SUMMARY:${escapeIcsText(summary)}`,
    card.location ? `LOCATION:${escapeIcsText(card.location)}` : '',
    descriptionParts.length > 0
      ? `DESCRIPTION:${escapeIcsText(descriptionParts.join('\n'))}`
      : '',
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean);

  return lines.join('\r\n');
}

export function downloadIcsFile(card: ScreenshotCard): boolean {
  const ics = buildIcsContent(card);
  if (!ics) return false;
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const slug = (card.title || card.category)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40) || 'event';

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${slug}.ics`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

export function buildMapsSearchUrl(card: ScreenshotCard): string {
  const query = (card.location || card.title).trim();
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

export function computeRecapCounts(cards: ScreenshotCard[]): RecapCounts {
  const byCategory: Record<Category, number> = {
    Code: 0,
    Deadline: 0,
    Event: 0,
    Place: 0,
    'Check this': 0,
  };
  const keptByCategory: Record<Category, number> = {
    Code: 0,
    Deadline: 0,
    Event: 0,
    Place: 0,
    'Check this': 0,
  };

  let kept = 0;
  let dumped = 0;

  for (const card of cards) {
    if (card.status === 'pending') continue;
    byCategory[card.category] += 1;
    if (card.status === 'do') {
      kept += 1;
      keptByCategory[card.category] += 1;
    } else if (card.status === 'dump') {
      dumped += 1;
    }
  }

  return {
    totalReviewed: kept + dumped,
    kept,
    dumped,
    byCategory,
    keptByCategory,
  };
}

export function formatShortDate(dateISO: string): string {
  if (!dateISO || !/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) return '';
  const [y, m, d] = dateISO.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: y !== new Date().getFullYear() ? 'numeric' : undefined,
  });
}

export function formatShortTime(time: string): string {
  if (!time || !/^\d{2}:\d{2}$/.test(time)) return '';
  const [h, m] = time.split(':').map(Number);
  const dt = new Date(2000, 0, 1, h, m);
  return dt.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}
