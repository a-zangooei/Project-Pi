import React, { useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { createPrng } from '../../lib/prng';
import { findAllMatchIndices } from '../../lib/piSearch';
import {
  buildLengthProbabilityCurve,
  buildSmoothLogProbabilityCurve,
} from '../../lib/probability';
import { formatFaNumber, formatPercentFa } from '../../lib/persianFormat';
import { DigitHighlighter } from '../DigitHighlighter';
import { LearnMore } from '../LearnMore';

interface Module5LengthMattersProps {
  seed: string;
  onCompleteStep: () => void;
}

const LENGTH_TIERS = [10, 100, 1000, 10000] as const;

export const Module5LengthMatters: React.FC<Module5LengthMattersProps> = ({
  seed,
  onCompleteStep,
}) => {
  const [tierIndex, setTierIndex] = useState<number>(2); // Default 1,000 digits
  const [patternLen, setPatternLen] = useState<3 | 4>(3);
  const [customPattern, setCustomPattern] = useState<string>('');

  const seededPattern = useMemo(() => {
    const rng = createPrng(seed, `module5-pattern:k=${patternLen}`);
    return rng.nextDigits(patternLen);
  }, [seed, patternLen]);

  const activePattern = useMemo(() => {
    const cleaned = customPattern.replace(/[^0-9]/g, '');
    if (cleaned.length >= 2 && cleaned.length <= 5) return cleaned;
    return seededPattern;
  }, [customPattern, seededPattern]);

  const masterSequence = useMemo(() => {
    const rng = createPrng(seed, 'module5-master-10000');
    return rng.nextDigits(10000);
  }, [seed]);

  const tierResults = useMemo(() => {
    return LENGTH_TIERS.map((len) => {
      const slice = masterSequence.slice(0, len);
      const matches = findAllMatchIndices(slice, activePattern);
      return {
        length: len,
        slice,
        matches,
      };
    });
  }, [masterSequence, activePattern]);

  const tierCurve = useMemo(
    () => buildLengthProbabilityCurve(activePattern, LENGTH_TIERS),
    [activePattern]
  );

  const smoothCurve = useMemo(
    () => buildSmoothLogProbabilityCurve(activePattern, 10, 10000, 48, LENGTH_TIERS),
    [activePattern]
  );

  const selectedTier = tierResults[tierIndex];
  const selectedCurvePt = tierCurve[tierIndex];

  // Mobile-readable SVG chart geometry
  const chartW = 380;
  const chartH = 215;
  const padL = 52;
  const padR = 22;
  const padT = 18;
  const padB = 38;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const logMin = Math.log10(10);
  const logMax = Math.log10(10000);
  const xForLen = (len: number) =>
    padL + ((Math.log10(Math.max(10, Math.min(10000, len))) - logMin) / (logMax - logMin)) * plotW;
  const yForProb = (p: number) => padT + (1 - Math.max(0, Math.min(1, p))) * plotH;

  const pathD = smoothCurve
    .map(
      (pt, idx) =>
        `${idx === 0 ? 'M' : 'L'} ${xForLen(pt.sequenceLength).toFixed(1)} ${yForProb(pt.exactProbability).toFixed(1)}`
    )
    .join(' ');

  return (
    <div className="space-y-5">
      {/* 1. Short question */}
      <div className="space-y-1.5">
        <div className="text-xs font-medium text-sky-300">
          بخش ۵ از ۸ · مقیاس ۱۰ تا ۱۰٬۰۰۰ رقم · کد آزمایش: <span dir="ltr" className="font-mono">{seed}</span>
        </div>
        <h1 className="text-xl sm:text-3xl font-bold text-slate-50 leading-snug text-balance">
          اگر دنباله را ۱۰ برابر طولانی‌تر کنیم، چه اتفاقی می‌افتد؟
        </h1>
        <p className="text-slate-200 text-sm sm:text-base leading-relaxed">
          روی طول‌های مختلف کلیک کنید یا دکمه گسترش دنباله را بزنید تا رشد احتمال و رخدادها را ببینید.
        </p>
      </div>

      {/* 2. Main interaction */}
      <div className="rounded-xl border border-slate-800 bg-[#111A2E] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="flex flex-wrap items-end gap-4">
          <div className="space-y-1.5">
            <span className="block text-xs text-slate-200">الگوی نمونه:</span>
            <div className="flex gap-2">
              {([3, 4] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setCustomPattern('');
                    setPatternLen(k);
                    onCompleteStep();
                  }}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium min-h-[42px] ${
                    patternLen === k && !customPattern
                      ? 'border-sky-400 bg-sky-500/20 text-sky-100'
                      : 'border-slate-700 bg-[#0B1120] text-slate-200 hover:border-slate-500'
                  }`}
                >
                  {formatFaNumber(k)} رقمی (
                  <span dir="ltr" className="font-mono text-sky-300">
                    {createPrng(seed, `module5-pattern:k=${k}`).nextDigits(k)}
                  </span>
                  )
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="m5-pattern-input" className="block text-xs text-slate-200">
              یا الگوی ۲ تا ۵ رقمی دلخواه:
            </label>
            <input
              id="m5-pattern-input"
              type="text"
              dir="ltr"
              maxLength={5}
              value={customPattern || seededPattern}
              onChange={(e) => {
                setCustomPattern(e.target.value.replace(/[^0-9]/g, ''));
                onCompleteStep();
              }}
              className="w-32 rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2 text-sm font-mono text-amber-300 min-h-[42px]"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setTierIndex((prev) => (prev + 1) % LENGTH_TIERS.length);
            onCompleteStep();
          }}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs sm:text-sm font-medium text-white hover:bg-indigo-500 transition-colors min-h-[44px]"
        >
          <span>گسترش تدریجی دنباله (۱۰ ← ۱۰٬۰۰۰)</span>
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* 4-tier comparison cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {tierResults.map((item, idx) => {
          const prob = tierCurve[idx].exactProbability;
          const active = idx === tierIndex;
          const isOver999 = prob > 0.999;
          return (
            <button
              key={item.length}
              type="button"
              onClick={() => {
                setTierIndex(idx);
                onCompleteStep();
              }}
              className={`text-right rounded-xl border p-3.5 sm:p-4 space-y-2 transition-colors min-h-[96px] ${
                active
                  ? 'border-sky-400 bg-sky-500/15'
                  : 'border-slate-800 bg-[#111A2E] hover:border-slate-600'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                <span className="font-semibold text-slate-100">
                  {formatFaNumber(item.length)} رقم
                </span>
                <span className="text-sky-300 font-medium">
                  {isOver999 ? 'بیش از ۹۹٫۹٪' : formatPercentFa(prob, 1)}
                </span>
              </div>
              <div className="text-base sm:text-lg font-bold text-slate-100">
                {item.matches.length > 0 ? (
                  <span className="text-emerald-300">
                    {formatFaNumber(item.matches.length)} رخداد
                  </span>
                ) : (
                  <span className="text-slate-300">یافت نشد</span>
                )}
              </div>
              <div className="text-xs text-slate-300">
                {item.matches.length > 0
                  ? `نخستین جا: رقم ${formatFaNumber(item.matches[0] + 1)}`
                  : 'در این طول دیده نشد'}
              </div>
            </button>
          );
        })}
      </div>

      {/* Smooth Chart + Sequence Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#0E1629] p-4 space-y-3">
          <div className="text-xs font-medium text-slate-200">
            منحنی افزایش احتمال با رشد طول دنباله
          </div>
          <div dir="ltr">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full h-auto"
              role="img"
              aria-label="نمودار احتمال یافتن الگو از ۱۰ تا ۱۰ هزار رقم"
            >
            {[0, 0.5, 1].map((tick) => {
              const y = yForProb(tick);
              return (
                <g key={tick}>
                  <line x1={padL} y1={y} x2={chartW - padR} y2={y} stroke="#1E293B" strokeWidth="1" />
                  <text
                    x={padL - 8}
                    y={y + 5}
                    textAnchor="end"
                    fill="#CBD5E1"
                    fontSize="14"
                  >
                    {formatFaNumber(Math.round(tick * 100))}٪
                  </text>
                </g>
              );
            })}

            {LENGTH_TIERS.map((len, idx) => (
              <text
                key={len}
                x={xForLen(len)}
                y={chartH - 12}
                textAnchor="middle"
                fill={idx === tierIndex ? '#38BDF8' : '#CBD5E1'}
                fontSize="14"
                fontWeight={idx === tierIndex ? '700' : '400'}
              >
                {formatFaNumber(len)}
              </text>
            ))}

            <path d={pathD} fill="none" stroke="#818CF8" strokeWidth="2.5" strokeLinejoin="round" />

            {tierCurve.map((pt, idx) => (
              <circle
                key={pt.sequenceLength}
                cx={xForLen(pt.sequenceLength)}
                cy={yForProb(pt.exactProbability)}
                r={idx === tierIndex ? 6.5 : 4.5}
                fill={idx === tierIndex ? '#38BDF8' : '#818CF8'}
                stroke="#0B1120"
                strokeWidth="2"
              />
              ))}
            </svg>
          </div>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
            در طول <strong className="text-slate-50">{formatFaNumber(selectedTier.length)} رقم</strong>، احتمال نظری برابر با{' '}
            <strong className="text-sky-300">
              {selectedCurvePt.exactProbability > 0.999
                ? 'بیش از ۹۹٫۹٪'
                : formatPercentFa(selectedCurvePt.exactProbability, 2)}
            </strong>{' '}
            است.
          </p>
        </div>

        <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#111A2E] p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-100">
              بررسی {formatFaNumber(selectedTier.length)} رقم (الگوی{' '}
              <span dir="ltr" className="font-mono text-amber-300">{activePattern}</span>)
            </span>
            <span className="text-slate-300">
              {formatFaNumber(selectedTier.matches.length)} رخداد علامت‌گذاری‌شده
            </span>
          </div>
          <DigitHighlighter
            digits={selectedTier.slice}
            pattern={activePattern}
            matchIndices={selectedTier.matches}
            maxDisplayChars={700}
          />
        </div>
      </div>

      {/* 3. One takeaway sentence */}
      <div className="rounded-xl border border-sky-500/35 bg-sky-500/10 px-4 py-3 text-sm text-slate-100 leading-relaxed">
        <strong className="text-sky-300">نکته کلیدی: </strong>
        با طولانی‌تر شدن دنباله، شانس دیدن یک الگوی ثابت به‌سرعت بالا می‌رود، اما در هیچ طول متناهی تضمین صددرصد وجود ندارد.
      </div>

      {/* 4. Learn more */}
      <LearnMore title="بیشتر بدانید: چرا افزایش احتمال به معنای قطعیت نیست؟">
        <p>
          در یک دنباله کوتاه ممکن است هیچ رخدادی نبینید. با افزایش تعداد ارقام، شانس ظاهر شدن الگو بیشتر می‌شود؛ اما در یک دنباله متناهی ممکن است الگوی مورد نظر اصلاً دیده نشود و هیچ تضمینی برای پدیدار شدن آن وجود ندارد.
        </p>
      </LearnMore>
    </div>
  );
};
