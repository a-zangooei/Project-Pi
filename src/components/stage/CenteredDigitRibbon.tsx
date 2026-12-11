import React from 'react';
import { getStreamWindowSlice } from '../../lib/infinityLab';

export interface CenteredDigitRibbonProps {
  /** Source digit string (0-indexed) */
  digits: string;
  /** 0-based start index of the highlighted span, or null when only previewing */
  highlightStart?: number | null;
  /** Length of the highlighted span */
  highlightLength?: number;
  /** 0-based anchor index used when moving a scanner cursor without a hit */
  cursorIndex?: number | null;
  /** Optional tone for the highlighted match cells */
  highlightTone?: 'discovery' | 'active';
  /** Prepends a subtle "3." prefix when window starts at index 0 */
  showPiIntegerPrefix?: boolean;
  reducedMotion?: boolean;
  testId?: string;
}

/**
 * Single-row, strictly LTR centered digit ribbon.
 * Displays 9 centered cells on narrow mobile viewports, 15 on `sm`, and 19 on `md+`
 * so ordinary patterns never wrap mid-match or clip behind viewport edges.
 * Automatically switches to a smooth horizontal scroll track when a custom
 * match exceeds 8 digits.
 */
export const CenteredDigitRibbon: React.FC<CenteredDigitRibbonProps> = ({
  digits,
  highlightStart = null,
  highlightLength = 0,
  cursorIndex = null,
  highlightTone = 'discovery',
  showPiIntegerPrefix = false,
  reducedMotion = false,
  testId,
}) => {
  const hasHighlight =
    highlightStart !== null &&
    highlightStart >= 0 &&
    highlightLength > 0 &&
    highlightStart < digits.length;

  // For long custom patterns (9..24 digits), show a horizontally scrollable strip so zero digits clip.
  if (hasHighlight && highlightLength > 8) {
    const pad = 6;
    const start = Math.max(0, highlightStart - pad);
    const end = Math.min(digits.length, highlightStart + highlightLength + pad);
    const before = digits.slice(start, highlightStart);
    const match = digits.slice(highlightStart, highlightStart + highlightLength);
    const after = digits.slice(highlightStart + highlightLength, end);

    return (
      <div
        dir="ltr"
        data-testid={testId}
        className="w-full overflow-x-auto rounded-xl stage-well px-3 py-3.5 text-center font-mono text-base sm:text-lg tracking-[0.16em] whitespace-nowrap"
      >
        {start > 0 ? (
          <span className="text-slate-600 text-xs mr-1.5" aria-hidden="true">
            …
          </span>
        ) : showPiIntegerPrefix ? (
          <span className="text-sky-300 font-semibold mr-1">3.</span>
        ) : null}
        <span className="text-[#C7CDD8]">{before}</span>
        <mark
          className={`rounded-md px-1.5 py-0.5 font-bold ${
            highlightTone === 'discovery'
              ? 'bg-amber-400 text-slate-950'
              : 'bg-sky-400 text-slate-950'
          }`}
        >
          {match}
        </mark>
        <span className="text-[#C7CDD8]">{after}</span>
        {end < digits.length && (
          <span className="text-slate-600 text-xs ml-1.5" aria-hidden="true">
            …
          </span>
        )}
      </div>
    );
  }

  const windowSize = 19;
  const anchor = hasHighlight
    ? highlightStart
    : cursorIndex !== null && cursorIndex >= 0
    ? cursorIndex
    : null;
  const spanLen = hasHighlight ? highlightLength : 1;

  const sliceInfo = getStreamWindowSlice(digits, windowSize, anchor, spanLen);
  const chars = sliceInfo.slice.split('');
  const centerIdx = hasHighlight
    ? highlightStart - sliceInfo.startIndex0Based + (highlightLength - 1) / 2
    : cursorIndex !== null && cursorIndex >= 0
    ? cursorIndex - sliceInfo.startIndex0Based
    : (chars.length - 1) / 2;

  const matchClasses =
    highlightTone === 'discovery'
      ? `bg-amber-400 text-slate-950 font-bold shadow-[0_0_16px_rgba(251,191,36,0.32)] ${
          reducedMotion ? '' : 'animate-digit-pop'
        }`
      : 'bg-sky-400 text-slate-950 font-bold';

  return (
    <div
      dir="ltr"
      data-testid={testId}
      className="flex flex-nowrap items-center justify-center gap-1 rounded-xl stage-well px-2.5 sm:px-4 py-3.5 sm:py-4 font-mono text-sm sm:text-base md:text-lg overflow-hidden select-none"
    >
      {sliceInfo.hasBefore ? (
        <span className="text-slate-600 text-xs shrink-0 px-0.5" aria-hidden="true">
          …
        </span>
      ) : showPiIntegerPrefix ? (
        <span className="text-sky-300 font-bold shrink-0 pr-0.5">3.</span>
      ) : null}

      {chars.map((digit, offset) => {
        const absIdx = sliceInfo.startIndex0Based + offset;
        const isMatch =
          hasHighlight &&
          absIdx >= highlightStart &&
          absIdx < highlightStart + highlightLength;
        const isCursor =
          !hasHighlight &&
          cursorIndex !== null &&
          cursorIndex >= 0 &&
          absIdx >= cursorIndex &&
          absIdx < cursorIndex + Math.max(1, Math.min(4, highlightLength || 1));

        const dist = Math.abs(offset - centerIdx);
        const responsiveVisibility =
          isMatch || dist <= 4
            ? 'inline-flex'
            : dist <= 7
            ? 'hidden sm:inline-flex'
            : 'hidden md:inline-flex';

        return (
          <span
            key={absIdx}
            className={`${responsiveVisibility} h-8 w-6 sm:h-9 sm:w-7 md:h-10 md:w-8 shrink-0 items-center justify-center rounded-md tabular-nums transition-colors ${
              isMatch
                ? matchClasses
                : isCursor
                ? 'border border-sky-400/75 bg-sky-500/18 text-sky-100 font-semibold'
                : 'text-[#C7CDD8]/90'
            }`}
          >
            {digit}
          </span>
        );
      })}

      {sliceInfo.hasAfter && (
        <span className="text-slate-600 text-xs shrink-0 px-0.5" aria-hidden="true">
          …
        </span>
      )}
    </div>
  );
};
