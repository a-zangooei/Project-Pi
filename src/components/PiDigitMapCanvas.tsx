import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Grid3X3, Crosshair } from 'lucide-react';
import { PI_DECIMAL_DIGITS, PI_DIGITS_COUNT } from '../data/piDigits';
import { digitIndexToMapCell, mapCellToDigitIndex } from '../lib/piChallenge';
import { formatFaNumber } from '../lib/persianFormat';

interface PiDigitMapCanvasProps {
  query: string;
  matchIndices: number[];
  onInspectPosition?: (position1Based: number) => void;
}

const COLS = 400;
const ROWS = 250;
const CELL = 2;
const CANVAS_W = COLS * CELL; // 800
const CANVAS_H = ROWS * CELL; // 500

// 10 harmonious colors for digits 0..9 (deep blue -> cyan -> emerald -> violet -> rose)
const DIGIT_PALETTE: ReadonlyArray<readonly [number, number, number, string]> = [
  [15, 39, 82, '#0F2752'],
  [24, 68, 128, '#184480'],
  [29, 102, 168, '#1D66A8'],
  [14, 138, 178, '#0E8AB2'],
  [16, 163, 148, '#10A394'],
  [34, 178, 118, '#22B276'],
  [99, 102, 241, '#6366F1'],
  [139, 92, 246, '#8B5CF6'],
  [192, 72, 168, '#C048A8'],
  [225, 82, 126, '#E1527E'],
];

export const PiDigitMapCanvas: React.FC<PiDigitMapCanvasProps> = ({
  query,
  matchIndices,
  onInspectPosition,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [inspectedIdx, setInspectedIdx] = useState<number | null>(null);

  // Precompute two 800x500 pixel buffers once: full brightness & dimmed (when highlighting matches)
  const pixelBuffers = useMemo(() => {
    const len = CANVAS_W * CANVAS_H * 4;
    const bright = new Uint8ClampedArray(len);
    const dimmed = new Uint8ClampedArray(len);

    const total = Math.min(PI_DECIMAL_DIGITS.length, COLS * ROWS);
    for (let idx = 0; idx < total; idx++) {
      const d = PI_DECIMAL_DIGITS.charCodeAt(idx) - 48;
      const [r, g, b] = DIGIT_PALETTE[d >= 0 && d <= 9 ? d : 0];
      const dr = Math.round(r * 0.45);
      const dg = Math.round(g * 0.45);
      const db = Math.round(b * 0.45);

      const row = Math.floor(idx / COLS);
      const col = idx % COLS;
      const baseY = row * CELL;
      const baseX = col * CELL;

      for (let dy = 0; dy < CELL; dy++) {
        const rowOffset = (baseY + dy) * CANVAS_W;
        for (let dx = 0; dx < CELL; dx++) {
          const p = (rowOffset + baseX + dx) * 4;
          bright[p] = r;
          bright[p + 1] = g;
          bright[p + 2] = b;
          bright[p + 3] = 255;

          dimmed[p] = dr;
          dimmed[p + 1] = dg;
          dimmed[p + 2] = db;
          dimmed[p + 3] = 255;
        }
      }
    }
    const brightImageData =
      typeof ImageData !== 'undefined' ? new ImageData(bright, CANVAS_W, CANVAS_H) : null;
    const dimmedImageData =
      typeof ImageData !== 'undefined' ? new ImageData(dimmed, CANVAS_W, CANVAS_H) : null;
    return { brightImageData, dimmedImageData };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const hasMatches = matchIndices.length > 0 && query.length > 0;
    const imgData = hasMatches ? pixelBuffers.dimmedImageData : pixelBuffers.brightImageData;
    if (!imgData) return;
    ctx.putImageData(imgData, 0, 0);

    if (hasMatches) {
      const qLen = Math.max(1, query.length);
      if (matchIndices.length > 200) {
        // Dense matches: crisp bright gold rectangles over the matched digit spans
        ctx.fillStyle = '#FBBF24';
        for (const startIdx of matchIndices) {
          for (let offset = 0; offset < qLen; offset++) {
            const idx = startIdx + offset;
            if (idx >= PI_DIGITS_COUNT) break;
            const { col, row } = digitIndexToMapCell(idx, COLS);
            ctx.fillRect(col * CELL, row * CELL, CELL, CELL);
          }
        }
      } else {
        // Sparse matches (1..200): highlight the digit strip AND draw target rings so single hits pop out
        for (const startIdx of matchIndices) {
          const { col, row } = digitIndexToMapCell(startIdx, COLS);
          const cx = col * CELL + CELL / 2;
          const cy = row * CELL + CELL / 2;

          ctx.save();
          ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
          ctx.beginPath();
          ctx.arc(cx, cy, 12, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = '#FBBF24';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx, cy, 7.5, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = '#FEF08A';
          for (let offset = 0; offset < qLen; offset++) {
            const cell = digitIndexToMapCell(startIdx + offset, COLS);
            ctx.fillRect(cell.col * CELL, cell.row * CELL, CELL, CELL);
          }
          ctx.restore();
        }
      }
    }

    if (inspectedIdx !== null) {
      const { col, row } = digitIndexToMapCell(inspectedIdx, COLS);
      ctx.save();
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2;
      ctx.strokeRect(col * CELL - 4, row * CELL - 4, CELL + 8, CELL + 8);
      ctx.restore();
    }
  }, [pixelBuffers, matchIndices, query, inspectedIdx]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = COLS / rect.width;
    const scaleY = ROWS / rect.height;
    const col = Math.floor((e.clientX - rect.left) * scaleX);
    const row = Math.floor((e.clientY - rect.top) * scaleY);
    const idx = mapCellToDigitIndex(col, row, COLS, PI_DIGITS_COUNT);
    if (idx !== null) {
      setInspectedIdx(idx);
      onInspectPosition?.(idx + 1);
    }
  };

  const activePreviewIdx = inspectedIdx ?? (matchIndices.length > 0 ? matchIndices[0] : null);
  const previewWindow =
    activePreviewIdx !== null
      ? {
          pos1: activePreviewIdx + 1,
          digit: PI_DECIMAL_DIGITS[activePreviewIdx],
          slice: PI_DECIMAL_DIGITS.slice(
            Math.max(0, activePreviewIdx - 6),
            Math.min(PI_DIGITS_COUNT, activePreviewIdx + 12)
          ),
        }
      : null;

  return (
    <div className="rounded-xl border border-slate-800 bg-[#111A2E] p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Grid3X3 className="h-4 w-4 text-sky-400 shrink-0" aria-hidden="true" />
          <h2 className="text-sm sm:text-base font-semibold text-slate-100">
            نقشه تصویری {formatFaNumber(PI_DIGITS_COUNT)} رقم پی
          </h2>
        </div>
        <span className="text-xs text-slate-300">
          {matchIndices.length > 0 && query
            ? `${formatFaNumber(matchIndices.length)} رخداد روی نقشه با رنگ طلایی مشخص شده است`
            : `هر نقطه = یک رقم (۴۰۰ ستون × ۲۵۰ ردیف)`}
        </span>
      </div>

      <p className="text-xs text-slate-300 leading-relaxed">
        تمامی ۱۰۰٬۰۰۰ رقم اعشار پی به‌صورت یک شبکه رنگی رسم شده‌اند (هر رقم از ۰ تا ۹ یک رنگ دارد). با جستجوی هر الگو، جایگاه‌های دقیق آن روی نقشه روشن می‌شوند؛ برای بررسی هر نقطه روی تصویر ضربه بزنید.
      </p>

      <div dir="ltr" className="rounded-lg border border-slate-800 bg-[#070B14] p-2">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          onClick={handleCanvasClick}
          data-testid="pi-digit-map"
          data-matches-count={matchIndices.length}
          aria-label="نقشه تصویری رنگی ۱۰۰٬۰۰۰ رقم اول عدد پی"
          className="w-full h-auto rounded cursor-crosshair block"
        />
      </div>

      {/* Color legend + inspected coordinate */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-1.5" aria-label="راهنمای رنگ ارقام ۰ تا ۹">
          <span className="text-xs text-slate-300 ml-1">رنگ ارقام:</span>
          {DIGIT_PALETTE.map(([, , , hex], digit) => (
            <span
              key={digit}
              dir="ltr"
              className="inline-flex items-center gap-1 rounded border border-slate-800 bg-[#0B1120] px-1.5 py-0.5 text-xs font-mono text-slate-200"
            >
              <span
                className="h-2.5 w-2.5 rounded-sm inline-block"
                style={{ backgroundColor: hex }}
                aria-hidden="true"
              />
              {digit}
            </span>
          ))}
        </div>

        {previewWindow && (
          <div className="flex items-center gap-2 text-xs text-slate-200 rounded-lg border border-slate-800 bg-[#0B1120] px-3 py-1.5">
            <Crosshair className="h-3.5 w-3.5 text-sky-400 shrink-0" aria-hidden="true" />
            <span>
              {inspectedIdx !== null ? 'نقطه انتخابی' : 'نخستین رخداد'}: رقم{' '}
              <strong className="text-sky-300">{formatFaNumber(previewWindow.pos1)}</strong>
            </span>
            <span dir="ltr" className="font-mono text-amber-300 tracking-wider">
              {previewWindow.slice}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
