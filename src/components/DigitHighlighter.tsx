import React, { useState, useEffect } from 'react';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import { formatFaNumber } from '../lib/persianFormat';

interface DigitHighlighterProps {
  digits: string;
  pattern: string;
  matchIndices: number[];
  maxDisplayChars?: number;
  startPosition1Based?: number;
}

/**
 * Renders a sequence of decimal digits strictly LTR in monospace,
 * highlighting all characters covered by any match in `matchIndices`.
 * For long sequences, centers a sliding window around the currently selected
 * match and provides Previous/Next match navigation so no counted match is hidden.
 */
export const DigitHighlighter: React.FC<DigitHighlighterProps> = ({
  digits,
  pattern,
  matchIndices,
  maxDisplayChars = 540,
  startPosition1Based,
}) => {
  const [activeMatchIdx, setActiveMatchIdx] = useState<number>(0);

  useEffect(() => {
    setActiveMatchIdx(0);
  }, [digits, pattern, matchIndices.length]);

  const clampedMatchPos =
    matchIndices.length > 0
      ? Math.min(activeMatchIdx, matchIndices.length - 1)
      : 0;
  const focusedMatchStart =
    matchIndices.length > 0 ? matchIndices[clampedMatchPos] : 0;

  const needsWindowing = digits.length > maxDisplayChars;

  let windowStart = 0;
  let windowEnd = digits.length;

  if (needsWindowing) {
    if (matchIndices.length > 0) {
      const half = Math.floor((maxDisplayChars - pattern.length) / 2);
      windowStart = Math.max(0, focusedMatchStart - half);
      windowEnd = windowStart + maxDisplayChars;
      if (windowEnd > digits.length) {
        windowEnd = digits.length;
        windowStart = Math.max(0, windowEnd - maxDisplayChars);
      }
    } else {
      windowStart = 0;
      windowEnd = maxDisplayChars;
    }
  }

  const visibleDigits = digits.slice(windowStart, windowEnd);
  const k = pattern.length;

  // Build masks for all visible matches and the currently focused match
  const mask = new Uint8Array(visibleDigits.length);
  const activeMask = new Uint8Array(visibleDigits.length);

  for (let m = 0; m < matchIndices.length; m++) {
    const absIdx = matchIndices[m];
    const relStart = absIdx - windowStart;
    const relEnd = relStart + k;
    if (relEnd <= 0 || relStart >= visibleDigits.length) continue;
    const clampedStart = Math.max(0, relStart);
    const clampedEnd = Math.min(visibleDigits.length, relEnd);
    for (let pos = clampedStart; pos < clampedEnd; pos++) {
      mask[pos] = 1;
      if (m === clampedMatchPos) {
        activeMask[pos] = 1;
      }
    }
  }

  // Group contiguous runs of (highlighted, isFocused)
  const segments: Array<{
    text: string;
    highlighted: boolean;
    focused: boolean;
    key: number;
  }> = [];

  let i = 0;
  while (i < visibleDigits.length) {
    const isHl = mask[i] === 1;
    const isFoc = activeMask[i] === 1;
    let j = i + 1;
    while (
      j < visibleDigits.length &&
      (mask[j] === 1) === isHl &&
      (activeMask[j] === 1) === isFoc
    ) {
      j++;
    }
    segments.push({
      text: visibleDigits.slice(i, j),
      highlighted: isHl,
      focused: isFoc,
      key: i,
    });
    i = j;
  }

  const baseOffset = startPosition1Based !== undefined ? startPosition1Based - 1 : 0;
  const displayStartPos = baseOffset + windowStart + 1;
  const displayEndPos = baseOffset + windowEnd;

  return (
    <div className="space-y-2">
      {needsWindowing && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
          {matchIndices.length > 0 ? (
            <>
              <span>
                تطابق{' '}
                <strong className="text-amber-300">
                  {formatFaNumber(clampedMatchPos + 1)}
                </strong>{' '}
                از {formatFaNumber(matchIndices.length)} · موقعیت رقم{' '}
                <strong className="text-slate-100">
                  {formatFaNumber(baseOffset + focusedMatchStart + 1)}
                </strong>{' '}
                <span className="text-slate-300">
                  (بازه نمایش: {formatFaNumber(displayStartPos)} تا {formatFaNumber(displayEndPos)} از {formatFaNumber(digits.length)})
                </span>
              </span>

              {matchIndices.length > 1 && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={clampedMatchPos <= 0}
                    onClick={() => setActiveMatchIdx((p) => Math.max(0, p - 1))}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-[#111726] px-2.5 py-1 text-xs text-[#C7CDD8] hover:border-slate-500 hover:text-[#F4F1EA] disabled:opacity-40 transition-colors min-h-[38px]"
                  >
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>تطابق قبلی</span>
                  </button>
                  <button
                    type="button"
                    disabled={clampedMatchPos >= matchIndices.length - 1}
                    onClick={() =>
                      setActiveMatchIdx((p) => Math.min(matchIndices.length - 1, p + 1))
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-[#111726] px-2.5 py-1 text-xs text-[#C7CDD8] hover:border-slate-500 hover:text-[#F4F1EA] disabled:opacity-40 transition-colors min-h-[38px]"
                  >
                    <span>تطابق بعدی</span>
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </>
          ) : (
            <span>
              نمایش ارقام {formatFaNumber(displayStartPos)} تا {formatFaNumber(displayEndPos)} از {formatFaNumber(digits.length)} رقم (تطابقی یافت نشد)
            </span>
          )}
        </div>
      )}

      <div
        dir="ltr"
        className="rounded-lg border border-slate-800/80 bg-[#0A0E17] p-3 font-mono text-xs sm:text-sm leading-7 tracking-wider text-[#C7CDD8] break-all select-all"
      >
        {(startPosition1Based !== undefined || windowStart > 0) && (
          <span className="text-slate-400 mr-2 select-none text-xs">
            {windowStart > 0 ? '... ' : ''}[{displayStartPos}..]:
          </span>
        )}
        {segments.map((seg) =>
          seg.highlighted ? (
            <mark
              key={seg.key}
              className={
                seg.focused
                  ? 'rounded bg-amber-400/35 px-0.5 text-amber-100 ring-2 ring-amber-400 font-bold'
                  : 'rounded bg-amber-400/20 px-0.5 text-amber-200 ring-1 ring-amber-400/40 font-semibold'
              }
            >
              {seg.text}
            </mark>
          ) : (
            <span key={seg.key}>{seg.text}</span>
          )
        )}
        {windowEnd < digits.length && (
          <span dir="rtl" className="text-slate-300 ml-2 select-none text-xs inline-block font-sans">
            ... ({formatFaNumber(digits.length - windowEnd)} رقم دیگر پس از این بازه)
          </span>
        )}
      </div>
    </div>
  );
};
