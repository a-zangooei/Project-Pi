import React from 'react';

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
 * Handles overlapping matches cleanly via a boolean coverage mask.
 */
export const DigitHighlighter: React.FC<DigitHighlighterProps> = ({
  digits,
  pattern,
  matchIndices,
  maxDisplayChars = 600,
  startPosition1Based,
}) => {
  const truncated = digits.length > maxDisplayChars;
  const visibleDigits = truncated ? digits.slice(0, maxDisplayChars) : digits;
  const k = pattern.length;

  // Build mask of highlighted character positions
  const mask = new Uint8Array(visibleDigits.length);
  for (const idx of matchIndices) {
    if (idx < 0 || idx >= visibleDigits.length) continue;
    const end = Math.min(visibleDigits.length, idx + k);
    for (let pos = idx; pos < end; pos++) {
      mask[pos] = 1;
    }
  }

  // Group contiguous runs of highlighted vs normal digits
  const segments: Array<{ text: string; highlighted: boolean; key: number }> = [];
  let i = 0;
  while (i < visibleDigits.length) {
    const isHl = mask[i] === 1;
    let j = i + 1;
    while (j < visibleDigits.length && (mask[j] === 1) === isHl) {
      j++;
    }
    segments.push({
      text: visibleDigits.slice(i, j),
      highlighted: isHl,
      key: i,
    });
    i = j;
  }

  return (
    <div
      dir="ltr"
      className="rounded-lg border border-slate-800 bg-[#080D1A] p-3 font-mono text-xs sm:text-sm leading-7 tracking-wider text-slate-300 break-all select-all"
    >
      {startPosition1Based !== undefined && (
        <span className="text-slate-500 mr-2 select-none text-[11px]">
          [{startPosition1Based}..]:
        </span>
      )}
      {segments.map((seg) =>
        seg.highlighted ? (
          <mark
            key={seg.key}
            className="rounded bg-amber-400/25 px-0.5 text-amber-200 ring-1 ring-amber-400/50 font-semibold"
          >
            {seg.text}
          </mark>
        ) : (
          <span key={seg.key}>{seg.text}</span>
        )
      )}
      {truncated && (
        <span className="text-slate-500 ml-2 select-none text-xs">
          ... (+{digits.length - maxDisplayChars} رقم دیگر)
        </span>
      )}
    </div>
  );
};
