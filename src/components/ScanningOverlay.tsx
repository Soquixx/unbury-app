import type { CSSProperties } from 'react';
import type { OcrProgress } from '../types';

interface ScanningOverlayProps {
  progress: OcrProgress;
}

const DIG_SHEETS = [
  {
    label: 'Code',
    className: 'dig-sheet',
    style: {
      '--dig-start-rot': '-11deg',
      '--dig-mid-rot': '-7deg',
      '--dig-end-rot': '-14deg',
      '--dig-x': '-34px',
      '--dig-out-x': '-54px',
    } as CSSProperties,
  },
  {
    label: 'Date',
    className: 'dig-sheet dig-sheet-delay-1',
    style: {
      '--dig-start-rot': '4deg',
      '--dig-mid-rot': '1deg',
      '--dig-end-rot': '6deg',
      '--dig-x': '0px',
      '--dig-out-x': '8px',
    } as CSSProperties,
  },
  {
    label: 'Place',
    className: 'dig-sheet dig-sheet-delay-2',
    style: {
      '--dig-start-rot': '10deg',
      '--dig-mid-rot': '7deg',
      '--dig-end-rot': '15deg',
      '--dig-x': '36px',
      '--dig-out-x': '56px',
    } as CSSProperties,
  },
];

export function ScanningOverlay({ progress }: ScanningOverlayProps) {
  const displayIndex = Math.min(progress.currentIndex + 1, progress.total);

  return (
    <section
      className="mx-auto my-8 w-full max-w-lg px-4"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="cutout-card relative p-6 sm:p-8" style={{ transform: 'rotate(-0.6deg)' }}>
        <div
          className="tape-strip pointer-events-none absolute -top-3 left-8 h-6 w-24 -rotate-6"
          aria-hidden="true"
        />
        <div
          className="tape-strip pointer-events-none absolute -top-3 right-8 h-6 w-24 rotate-4"
          aria-hidden="true"
        />

        {/* Animated "digging up" screenshot stack */}
        <div
          className="relative mx-auto mb-5 flex h-36 w-full max-w-[260px] items-end justify-center overflow-hidden"
          aria-hidden="true"
        >
          {/* Floating cutout sheets rising out of the folder */}
          {DIG_SHEETS.map((sheet) => (
            <div
              key={sheet.label}
              className={`${sheet.className} absolute bottom-8 left-1/2 h-20 w-16 border-[1.8px] border-ink bg-cardstock p-1.5`}
              style={sheet.style}
            >
              <span className="block font-mono text-[9px] font-semibold text-stamp">
                {sheet.label}
              </span>
              <span className="mt-1.5 block h-1 w-full bg-ink/80" />
              <span className="mt-1 block h-1 w-4/5 bg-graphite/50" />
              <span className="mt-1 block h-1 w-3/5 bg-graphite/40" />
              <span className="mt-2 block h-4 w-full border border-ink/25 bg-paper-deep" />
            </div>
          ))}

          {/* Folder / archival box front */}
          <div className="dig-wiggle relative z-10 w-44">
            <div className="h-3 w-16 border-[1.8px] border-b-0 border-ink bg-paper-deep" />
            <div className="flex h-16 flex-col items-center justify-center border-[2px] border-ink bg-kraft">
              <div className="w-24 border-[1.5px] border-ink bg-cardstock px-2 py-0.5 text-center font-mono text-[10px] font-semibold text-ink">
                UNBURYING
              </div>
              <div className="mt-1.5 h-px w-32 border-t border-dashed border-ink/50" />
            </div>
          </div>
        </div>

        <p className="font-mono text-xs text-graphite">
          {progress.stage === 'loading'
            ? 'Warming up local reader'
            : `Digging up screenshot ${displayIndex} of ${progress.total}`}
        </p>

        <h2 className="mt-1.5 font-display text-2xl font-bold text-ink sm:text-3xl">
          Sorting on your device
        </h2>

        <p className="mt-1.5 truncate font-mono text-xs text-graphite">
          {progress.fileName || 'Stacking cards…'}
        </p>

        <div className="mt-5">
          <div className="mb-2 flex items-baseline justify-between font-mono text-xs text-ink tabular-nums">
            <span>{progress.stage === 'loading' ? 'Loading OCR' : 'Reading text'}</span>
            <span className="font-semibold text-stamp">{progress.overallProgress}%</span>
          </div>
          <div
            className="h-4 w-full overflow-hidden border-[1.5px] border-ink bg-paper"
            role="progressbar"
            aria-valuenow={progress.overallProgress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full bg-stamp transition-transform duration-150 ease-out"
              style={{
                width: '100%',
                transformOrigin: 'left center',
                transform: `scaleX(${Math.max(0.03, progress.overallProgress / 100)})`,
              }}
            />
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-graphite">
          Nothing leaves this tab. Images are sharpened on-device before text reading.
        </p>
      </div>
    </section>
  );
}
