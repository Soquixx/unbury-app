import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { Pencil, RotateCcw, ThumbsDown, ThumbsUp, X, ZoomIn } from 'lucide-react';
import type { ScreenshotCard } from '../types';
import { formatShortDate, formatShortTime } from '../lib/actions';
import { CardActionsBar } from './CardActionsBar';

interface SwipeDeckProps {
  pendingCards: ScreenshotCard[];
  keptCount: number;
  dumpedCount: number;
  canUndo: boolean;
  onDecide: (card: ScreenshotCard, decision: 'do' | 'dump') => void;
  onUndo: () => void;
  onEdit: (card: ScreenshotCard) => void;
  onOpenRecap: () => void;
}

const SWIPE_THRESHOLD = 84;
const FLICK_VELOCITY = 0.55;
const FLICK_MIN_DIST = 36;

interface DragState {
  pointerId: number;
  startX: number;
  startY: number;
  startTime: number;
  lastX: number;
  lastY: number;
  rafId: number | null;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function CardBody({
  card,
  onEdit,
  onInspect,
  interactive = true,
}: {
  card: ScreenshotCard;
  onEdit: (card: ScreenshotCard) => void;
  onInspect: (url: string) => void;
  interactive?: boolean;
}) {
  const metaParts = [
    card.category,
    formatShortDate(card.dateISO),
    formatShortTime(card.time),
  ].filter(Boolean);

  return (
    <>
      <div
        className="tape-strip pointer-events-none absolute -top-3 left-7 h-6 w-24 -rotate-6"
        aria-hidden="true"
      />
      <div
        className="tape-strip pointer-events-none absolute -top-2.5 right-7 h-6 w-20 rotate-6"
        aria-hidden="true"
      />

      {/* Header metadata row (zero pills) + Edit trigger */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-xs text-graphite tabular-nums">
            {metaParts.map((part, idx) => (
              <span key={`${part}-${idx}`} className="inline-flex items-center gap-2">
                {idx > 0 && <span aria-hidden="true">·</span>}
                <span className={idx === 0 ? 'font-semibold text-stamp' : ''}>{part}</span>
              </span>
            ))}
          </p>
          <h2 className="mt-1.5 font-display text-2xl font-bold leading-tight text-ink">
            {card.title}
          </h2>
        </div>

        <button
          type="button"
          data-no-drag="true"
          tabIndex={interactive ? 0 : -1}
          onClick={() => interactive && onEdit(card)}
          className="paper-button inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center cursor-pointer"
          aria-label="Edit card"
        >
          <Pencil className="h-4 w-4" />
        </button>
      </div>

      {/* Screenshot thumbnail preview */}
      {card.imageDataUrl && (
        <button
          type="button"
          data-no-drag="true"
          tabIndex={interactive ? 0 : -1}
          onClick={() => interactive && onInspect(card.imageDataUrl)}
          className="group relative mt-4 block w-full overflow-hidden border border-ink/25 bg-paper-deep text-left cursor-pointer"
          aria-label="Inspect full screenshot"
        >
          <img
            src={card.imageDataUrl}
            alt={`Screenshot: ${card.title}`}
            referrerPolicy="no-referrer"
            className="h-44 w-full object-cover object-top sm:h-52"
          />
          <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 border border-ink bg-cardstock px-2 py-1 font-mono text-[11px] font-medium text-ink">
            <ZoomIn className="h-3.5 w-3.5" />
            <span>Inspect</span>
          </span>
        </button>
      )}

      {/* Extracted fields + raw text debug box */}
      <div className="mt-4 space-y-2 border-t border-ink/15 pt-3">
        {card.code && (
          <div className="flex items-baseline justify-between gap-3 border border-dashed border-ink/50 bg-paper px-3 py-2">
            <span className="font-mono text-xs text-graphite">Code</span>
            <span className="truncate font-mono text-base font-semibold tracking-wider text-ink">
              {card.code}
            </span>
          </div>
        )}

        {card.location && (
          <p className="text-sm text-ink">
            <span className="font-mono text-xs text-graphite">Place: </span>
            {card.location}
          </p>
        )}

        <div className="pt-1" data-no-drag="true">
          <p className="mb-1 font-mono text-[11px] font-medium text-graphite">Raw text</p>
          <pre className="max-h-24 overflow-y-auto whitespace-pre-wrap break-words border border-ink/20 bg-paper-deep px-2.5 py-2 font-mono text-[11px] leading-relaxed text-ink select-text">
            {card.rawText || '(No text detected)'}
          </pre>
        </div>
      </div>

      {/* Direct actionable tools */}
      <div className="mt-4 pt-1" data-no-drag="true">
        <CardActionsBar
          card={card}
          compact
          onRequestEdit={() => interactive && onEdit(card)}
        />
      </div>
    </>
  );
}

export function SwipeDeck({
  pendingCards,
  keptCount,
  dumpedCount,
  canUndo,
  onDecide,
  onUndo,
  onEdit,
  onOpenRecap,
}: SwipeDeckProps) {
  const activeCard = pendingCards[0];
  const nextCards = pendingCards.slice(1, 3);

  const [stamped, setStamped] = useState<'do' | 'dump' | null>(null);
  const [phase, setPhase] = useState<'idle' | 'fling-done' | 'tearing'>('idle');
  const [flingOrigin, setFlingOrigin] = useState<{ x: number; y: number; rot: number }>({
    x: 0,
    y: 0,
    rot: 0,
  });
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);

  const cardElRef = useRef<HTMLElement | null>(null);
  const doneStampRef = useRef<HTMLDivElement | null>(null);
  const dumpStampRef = useRef<HTMLDivElement | null>(null);
  const nextCardRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const busyRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  };

  const applyDragStyles = (dx: number, dy: number, baseTilt: number) => {
    const cardEl = cardElRef.current;
    if (cardEl) {
      const rot = baseTilt + dx * 0.045;
      cardEl.style.transition = 'none';
      cardEl.style.willChange = 'transform';
      cardEl.style.transform = `translate3d(${dx}px, ${dy}px, 0) rotate(${rot}deg)`;
    }

    const doneEl = doneStampRef.current;
    const dumpEl = dumpStampRef.current;
    const doneOpacity = dx > 16 ? Math.min(0.95, (dx - 16) / (SWIPE_THRESHOLD - 16)) : 0;
    const dumpOpacity = dx < -16 ? Math.min(0.95, (-dx - 16) / (SWIPE_THRESHOLD - 16)) : 0;

    if (doneEl) {
      doneEl.style.opacity = String(doneOpacity);
      doneEl.style.transform = `translate(-50%, -50%) rotate(-11deg) scale(${0.88 + doneOpacity * 0.12})`;
    }
    if (dumpEl) {
      dumpEl.style.opacity = String(dumpOpacity);
      dumpEl.style.transform = `translate(-50%, -50%) rotate(10deg) scale(${0.88 + dumpOpacity * 0.12})`;
    }

    const nextEl = nextCardRef.current;
    if (nextEl && nextCards[0]) {
      const progress = Math.min(1, Math.abs(dx) / 140);
      const scale = 0.97 + progress * 0.03;
      const liftY = 6 - progress * 5;
      nextEl.style.transition = 'none';
      nextEl.style.transform = `translate3d(0, ${liftY}px, 0) rotate(${
        nextCards[0].tiltDeg - 1.5 * (1 - progress * 0.5)
      }deg) scale(${scale})`;
    }
  };

  const resetDragStyles = (baseTilt: number) => {
    const cardEl = cardElRef.current;
    if (cardEl) {
      cardEl.style.transition = 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)';
      cardEl.style.transform = `translate3d(0, 0, 0) rotate(${baseTilt}deg)`;
      const t = window.setTimeout(() => {
        if (cardElRef.current && !dragRef.current) {
          cardElRef.current.style.willChange = 'auto';
        }
      }, 240);
      timersRef.current.push(t);
    }

    if (doneStampRef.current) {
      doneStampRef.current.style.transition = 'opacity 140ms ease';
      doneStampRef.current.style.opacity = '0';
    }
    if (dumpStampRef.current) {
      dumpStampRef.current.style.transition = 'opacity 140ms ease';
      dumpStampRef.current.style.opacity = '0';
    }
    if (nextCardRef.current && nextCards[0]) {
      nextCardRef.current.style.transition = 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)';
      nextCardRef.current.style.transform = `translate3d(0, 6px, 0) rotate(${
        nextCards[0].tiltDeg - 1.5
      }deg) scale(0.97)`;
    }
  };

  const commitDecision = (decision: 'do' | 'dump', fromDrag?: { x: number; y: number }) => {
    if (!activeCard || busyRef.current) return;
    busyRef.current = true;
    clearTimers();

    const reduced = prefersReducedMotion();
    const ox = fromDrag?.x ?? 0;
    const oy = fromDrag?.y ?? 0;
    const oRot = activeCard.tiltDeg + ox * 0.045;

    setFlingOrigin({ x: ox, y: oy, rot: oRot });
    setStamped(decision);

    if (reduced) {
      const t = window.setTimeout(() => {
        onDecide(activeCard, decision);
        setStamped(null);
        setPhase('idle');
        busyRef.current = false;
      }, 120);
      timersRef.current.push(t);
      return;
    }

    if (decision === 'do') {
      const t1 = window.setTimeout(() => {
        setPhase('fling-done');
      }, 190);
      const t2 = window.setTimeout(() => {
        onDecide(activeCard, 'do');
        setStamped(null);
        setPhase('idle');
        busyRef.current = false;
      }, 470);
      timersRef.current.push(t1, t2);
    } else {
      // DUMPED stamp slams, then the paper rips into two halves
      const t1 = window.setTimeout(() => {
        setPhase('tearing');
      }, 190);
      const t2 = window.setTimeout(() => {
        onDecide(activeCard, 'dump');
        setStamped(null);
        setPhase('idle');
        busyRef.current = false;
      }, 560);
      timersRef.current.push(t1, t2);
    }
  };

  useEffect(() => {
    clearTimers();
    setStamped(null);
    setPhase('idle');
    setFlingOrigin({ x: 0, y: 0, rot: activeCard?.tiltDeg ?? 0 });
    busyRef.current = false;
    dragRef.current = null;
    if (cardElRef.current && activeCard) {
      cardElRef.current.style.transition = 'none';
      cardElRef.current.style.willChange = 'auto';
      cardElRef.current.style.transform = `translate3d(0, 0, 0) rotate(${activeCard.tiltDeg}deg)`;
    }
    if (doneStampRef.current) doneStampRef.current.style.opacity = '0';
    if (dumpStampRef.current) dumpStampRef.current.style.opacity = '0';
    return () => {
      clearTimers();
      if (dragRef.current?.rafId) {
        cancelAnimationFrame(dragRef.current.rafId);
      }
    };
  }, [activeCard?.id]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (zoomedImage && e.key === 'Escape') {
        setZoomedImage(null);
        return;
      }
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (!activeCard) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        commitDecision('do');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        commitDecision('dump');
      } else if (e.key.toLowerCase() === 'z' && canUndo && !busyRef.current) {
        e.preventDefault();
        onUndo();
      } else if (e.key.toLowerCase() === 'e' && !busyRef.current) {
        e.preventDefault();
        onEdit(activeCard);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!activeCard) {
    return null;
  }

  const handlePointerDown = (e: ReactPointerEvent<HTMLElement>) => {
    if (busyRef.current) return;
    const target = e.target as HTMLElement;
    if (target.closest('button, a, input, textarea, pre, [data-no-drag="true"]')) return;
    if (doneStampRef.current) doneStampRef.current.style.transition = 'none';
    if (dumpStampRef.current) dumpStampRef.current.style.transition = 'none';
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: performance.now(),
      lastX: e.clientX,
      lastY: e.clientY,
      rafId: null,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
    if (drag.rafId !== null) return;

    drag.rafId = requestAnimationFrame(() => {
      const current = dragRef.current;
      if (!current) return;
      current.rafId = null;
      const dx = current.lastX - current.startX;
      const dy = (current.lastY - current.startY) * 0.24;
      applyDragStyles(dx, dy, activeCard.tiltDeg);
    });
  };

  const handlePointerEnd = (e: ReactPointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    if (drag.rafId !== null) {
      cancelAnimationFrame(drag.rafId);
    }
    const dx = e.clientX - drag.startX;
    const dy = (e.clientY - drag.startY) * 0.24;
    const dt = Math.max(16, performance.now() - drag.startTime);
    const velocityX = dx / dt;
    dragRef.current = null;

    const shouldDo =
      dx > SWIPE_THRESHOLD || (velocityX > FLICK_VELOCITY && dx > FLICK_MIN_DIST);
    const shouldDump =
      dx < -SWIPE_THRESHOLD || (velocityX < -FLICK_VELOCITY && dx < -FLICK_MIN_DIST);

    if (shouldDo) {
      commitDecision('do', { x: dx, y: dy });
    } else if (shouldDump) {
      commitDecision('dump', { x: dx, y: dy });
    } else {
      resetDragStyles(activeCard.tiltDeg);
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-4 sm:px-6 lg:grid lg:grid-cols-[230px_minmax(0,520px)_250px] lg:items-start lg:justify-center lg:gap-10 lg:py-8">
      {/* Desktop Left Rail: Remaining queue */}
      <aside className="hidden lg:block lg:pt-4">
        <p className="font-mono text-xs text-graphite">
          Up next · <span className="tabular-nums">{pendingCards.length} left</span>
        </p>
        <div className="mt-4 space-y-3">
          {pendingCards.slice(1, 5).map((item, idx) => (
            <div
              key={item.id}
              className="cutout-card-sm px-3.5 py-2.5"
              style={{ transform: `rotate(${idx % 2 === 0 ? -1.1 : 1.2}deg)` }}
            >
              <p className="truncate font-mono text-[11px] text-graphite">{item.category}</p>
              <p className="mt-0.5 truncate text-sm font-medium text-ink">{item.title}</p>
            </div>
          ))}
          {pendingCards.length === 1 && (
            <p className="border-t border-ink/15 pt-3 text-sm text-graphite">
              Last screenshot in this stack.
            </p>
          )}
        </div>
      </aside>

      {/* Center Stage: Swipe Deck */}
      <section className="flex flex-col items-center">
        <div className="mb-3 flex w-full max-w-[460px] items-baseline justify-between font-mono text-xs text-graphite tabular-nums lg:hidden">
          <span>{pendingCards.length} left in stack</span>
          <span>
            {keptCount} kept · {dumpedCount} dumped
          </span>
        </div>

        {/* Stacked paper cutouts */}
        <div className="relative flex min-h-[430px] w-full max-w-[460px] items-center justify-center sm:min-h-[470px]">
          {nextCards
            .slice()
            .reverse()
            .map((behind, idx) => {
              const depth = nextCards.length - idx;
              const isImmediate = depth === 1;
              return (
                <div
                  key={behind.id}
                  ref={isImmediate ? nextCardRef : undefined}
                  aria-hidden="true"
                  className="cutout-card pointer-events-none absolute inset-x-2 top-3 bottom-2"
                  style={{
                    transform: `translate3d(0, ${depth * 6}px, 0) rotate(${
                      behind.tiltDeg + (isImmediate ? -1.5 : 1.8)
                    }deg) scale(${1 - depth * 0.03})`,
                    opacity: isImmediate ? 0.94 : 0.72,
                  }}
                >
                  <div className="border-b border-ink/15 px-5 py-3 font-mono text-xs text-graphite">
                    {behind.category}
                  </div>
                </div>
              );
            })}

          {/* Normal active card (or right-fling DONE) */}
          {phase !== 'tearing' && (
            <article
              ref={cardElRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerEnd}
              onPointerCancel={handlePointerEnd}
              className={`cutout-card relative z-10 w-full select-none touch-pan-y p-5 sm:p-6 ${
                phase === 'fling-done' ? 'done-fling' : 'cursor-grab active:cursor-grabbing'
              }`}
              style={
                phase === 'fling-done'
                  ? ({
                      '--fling-x': `${flingOrigin.x}px`,
                      '--fling-y': `${flingOrigin.y}px`,
                      '--fling-rot': `${flingOrigin.rot}deg`,
                    } as CSSProperties)
                  : {
                      transform: `translate3d(0, 0, 0) rotate(${activeCard.tiltDeg}deg)`,
                    }
              }
            >
              {/* Drag-preview stamps (driven directly via rAF refs for 60fps) */}
              <div
                ref={doneStampRef}
                aria-hidden="true"
                className="rubber-stamp pointer-events-none absolute left-1/2 top-1/2 z-30 border-stamp text-3xl text-stamp sm:text-4xl"
                style={{
                  opacity: 0,
                  transform: 'translate(-50%, -50%) rotate(-11deg) scale(0.9)',
                }}
              >
                DONE
              </div>
              <div
                ref={dumpStampRef}
                aria-hidden="true"
                className="rubber-stamp pointer-events-none absolute left-1/2 top-1/2 z-30 border-ink text-3xl text-ink sm:text-4xl"
                style={{
                  opacity: 0,
                  transform: 'translate(-50%, -50%) rotate(10deg) scale(0.9)',
                }}
              >
                DUMPED
              </div>

              {/* Committed rubber-stamp slam animation */}
              {stamped && (
                <div
                  aria-hidden="true"
                  className={`rubber-stamp stamp-slam pointer-events-none absolute left-1/2 top-1/2 z-40 text-3xl sm:text-4xl ${
                    stamped === 'do' ? 'border-stamp text-stamp' : 'border-ink text-ink'
                  }`}
                  style={
                    {
                      '--stamp-rot': stamped === 'do' ? '-11deg' : '10deg',
                    } as CSSProperties
                  }
                >
                  {stamped === 'do' ? 'DONE' : 'DUMPED'}
                </div>
              )}

              <CardBody
                card={activeCard}
                onEdit={onEdit}
                onInspect={setZoomedImage}
                interactive={!stamped}
              />
            </article>
          )}

          {/* Two-half serrated paper-tear animation on DUMPED */}
          {phase === 'tearing' && (
            <div className="pointer-events-none relative z-20 w-full" aria-hidden="true">
              <div
                style={{
                  transform: `translate3d(${flingOrigin.x * 0.25}px, ${flingOrigin.y * 0.25}px, 0) rotate(${activeCard.tiltDeg}deg)`,
                }}
              >
                {/* Left torn half */}
                <div className="tear-half-left cutout-card relative w-full p-5 sm:p-6">
                  <div
                    className="rubber-stamp absolute left-1/2 top-1/2 z-30 border-ink text-3xl text-ink sm:text-4xl"
                    style={{ transform: 'translate(-50%, -50%) rotate(10deg)' }}
                  >
                    DUMPED
                  </div>
                  <CardBody
                    card={activeCard}
                    onEdit={onEdit}
                    onInspect={setZoomedImage}
                    interactive={false}
                  />
                </div>

                {/* Right torn half (layered directly on top before splitting apart) */}
                <div className="tear-half-right cutout-card absolute inset-0 w-full p-5 sm:p-6">
                  <div
                    className="rubber-stamp absolute left-1/2 top-1/2 z-30 border-ink text-3xl text-ink sm:text-4xl"
                    style={{ transform: 'translate(-50%, -50%) rotate(10deg)' }}
                  >
                    DUMPED
                  </div>
                  <CardBody
                    card={activeCard}
                    onEdit={onEdit}
                    onInspect={setZoomedImage}
                    interactive={false}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Thumb-zone swipe action bar */}
        <div className="mt-6 flex w-full max-w-[460px] items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => commitDecision('dump')}
            className="paper-button inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 px-4 py-3 text-sm font-semibold whitespace-nowrap cursor-pointer"
          >
            <ThumbsDown className="h-4 w-4" />
            <span>Dump it</span>
          </button>

          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            aria-label="Undo last swipe"
            className="paper-button inline-flex min-h-[52px] min-w-[52px] shrink-0 items-center justify-center disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <RotateCcw className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => commitDecision('do')}
            className="accent-button inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 px-4 py-3 text-sm font-semibold whitespace-nowrap cursor-pointer"
          >
            <ThumbsUp className="h-4 w-4" />
            <span>Do it</span>
          </button>
        </div>

        <p className="mt-3 text-center font-mono text-[11px] text-graphite">
          Swipe right to mark done · Swipe left to tear and dump
        </p>
      </section>

      {/* Desktop Right Rail: Tally & shortcuts */}
      <aside className="hidden lg:block lg:pt-4">
        <div className="cutout-card-sm p-5" style={{ transform: 'rotate(1deg)' }}>
          <p className="font-mono text-xs text-graphite">This session</p>
          <dl className="mt-4 space-y-3 border-t border-ink/15 pt-3 tabular-nums">
            <div className="flex items-baseline justify-between">
              <dt className="text-sm text-graphite">Done</dt>
              <dd className="font-display text-2xl font-bold text-stamp">{keptCount}</dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-ink/10 pt-2.5">
              <dt className="text-sm text-graphite">Dumped</dt>
              <dd className="font-display text-2xl font-bold text-ink">{dumpedCount}</dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-ink/10 pt-2.5">
              <dt className="text-sm text-graphite">Remaining</dt>
              <dd className="font-display text-2xl font-bold text-ink">{pendingCards.length}</dd>
            </div>
          </dl>

          {keptCount + dumpedCount > 0 && (
            <button
              type="button"
              onClick={onOpenRecap}
              className="ink-button mt-5 min-h-[44px] w-full px-4 py-2 text-sm font-medium whitespace-nowrap cursor-pointer"
            >
              View recap
            </button>
          )}
        </div>

        <div className="mt-5 space-y-1.5 px-1 font-mono text-xs text-graphite">
          <p>← Dumped · → Done</p>
          <p>E Edit · Z Undo</p>
        </div>
      </aside>

      {/* Local screenshot zoom modal */}
      {zoomedImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Screenshot preview"
          onClick={() => setZoomedImage(null)}
        >
          <div
            className="relative max-h-[90dvh] max-w-3xl overflow-auto border-2 border-ink bg-cardstock p-2"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoomedImage(null)}
              aria-label="Close preview"
              className="absolute right-3 top-3 inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-ink bg-cardstock text-ink cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={zoomedImage}
              alt="Full local screenshot"
              referrerPolicy="no-referrer"
              className="max-h-[84dvh] w-auto object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
