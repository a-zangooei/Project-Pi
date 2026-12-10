import React, { useMemo, useState, useEffect } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { createPrng } from '../../lib/prng';
import { findAllMatchIndices } from '../../lib/piSearch';
import { buildLengthProbabilityCurve } from '../../lib/probability';
import { formatFaNumber, formatPercentFa } from '../../lib/persianFormat';
import { DigitHighlighter } from '../DigitHighlighter';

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

  useEffect(() => {
    onCompleteStep();
  }, [onCompleteStep]);

  const seededPattern = useMemo(() => {
    const rng = createPrng(seed, `module5-pattern:k=${patternLen}`);
    return rng.nextDigits(patternLen);
  }, [seed, patternLen]);

  const activePattern = useMemo(() => {
    const cleaned = customPattern.replace(/[^0-9]/g, '');
    if (cleaned.length >= 2 && cleaned.length <= 5) return cleaned;
    return seededPattern;
  }, [customPattern, seededPattern]);

  // Same deterministic 10,000-digit master sequence for fair prefix comparison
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

  const curve = useMemo(
    () => buildLengthProbabilityCurve(activePattern, LENGTH_TIERS),
    [activePattern]
  );

  const selectedTier = tierResults[tierIndex];
  const selectedCurvePt = curve[tierIndex];

  // Chart geometry
  const chartW = 540;
  const chartH = 200;
  const padL = 46;
  const padR = 24;
  const padT = 18;
  const padB = 34;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const xForTierIdx = (idx: number) => padL + (idx / (LENGTH_TIERS.length - 1)) * plotW;
  const yForProb = (p: number) => padT + (1 - Math.max(0, Math.min(1, p))) * plotH;

  const pathD = curve
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${xForTierIdx(idx).toFixed(1)} ${yForProb(pt.exactProbability).toFixed(1)}`)
    .join(' ');

  return (
    <div className="space-y-7">
      <div className="space-y-3">
        <div className="text-xs text-slate-400 flex flex-wrap items-center gap-2">
          <span className="text-sky-400 font-medium">بخش پنجم</span>
          <span aria-hidden="true">·</span>
          <span>مقایسه مقیاس‌های ۱۰ تا ۱۰٬۰۰۰ رقم</span>
          <span aria-hidden="true">·</span>
          <span>بذر: <span dir="ltr" className="font-mono text-sky-300">{seed}</span></span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-50 leading-snug text-balance">
          چرا طول دنباله این‌قدر تفاوت ایجاد می‌کند؟
        </h1>
        <p className="text-slate-300 text-base leading-relaxed max-w-3xl">
          یک الگوی ثابت را در پیشوندهای <strong className="text-slate-100">۱۰، ۱۰۰، ۱٬۰۰۰ و ۱۰٬۰۰۰ رقمی</strong> از همان دنباله بذرمحور بررسی کنید. هر چه متن طولانی‌تر می‌شود، همان الگو فرصت‌های بیشتری برای ظاهر شدن پیدا می‌کند — اما افزایش احتمال هرگز معادل «تضمین قطعی» در یک نمونه متناهی نیست.
        </p>
      </div>

      {/* Controls */}
      <div className="rounded-xl border border-slate-800 bg-[#111A2E] p-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="flex flex-wrap items-end gap-4">
          <div className="space-y-1.5">
            <span className="block text-xs text-slate-400">طول الگوی نمونه:</span>
            <div className="flex gap-2">
              {([3, 4] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setCustomPattern('');
                    setPatternLen(k);
                  }}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium min-h-[40px] ${
                    patternLen === k && !customPattern
                      ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                      : 'border-slate-700 bg-[#0B1120] text-slate-300'
                  }`}
                >
                  {k} رقمی ({createPrng(seed, `module5-pattern:k=${k}`).nextDigits(k)})
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="m5-pattern-input" className="block text-xs text-slate-400">
              یا الگوی ۲ تا ۵ رقمی دلخواه:
            </label>
            <input
              id="m5-pattern-input"
              type="text"
              dir="ltr"
              maxLength={5}
              value={customPattern || seededPattern}
              onChange={(e) => setCustomPattern(e.target.value.replace(/[^0-9]/g, ''))}
              className="w-32 rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2 text-sm font-mono text-amber-300 min-h-[40px]"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => setTierIndex((prev) => (prev + 1) % LENGTH_TIERS.length)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-medium text-white hover:bg-indigo-500 transition-colors min-h-[42px]"
        >
          <span>گسترش تدریجی دنباله (۱۰ ← ۱۰٬۰۰۰)</span>
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* 4-tier comparison cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {tierResults.map((item, idx) => {
          const prob = curve[idx].exactProbability;
          const active = idx === tierIndex;
          return (
            <button
              key={item.length}
              type="button"
              onClick={() => setTierIndex(idx)}
              className={`text-right rounded-xl border p-4 space-y-2 transition-colors ${
                active
                  ? 'border-sky-400 bg-sky-500/10'
                  : 'border-slate-800 bg-[#111A2E] hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-100 tabular-nums">
                  {formatFaNumber(item.length)} رقم
                </span>
                <span className="font-mono text-sky-300 tabular-nums" dir="ltr">
                  {formatPercentFa(prob, 1)}
                </span>
              </div>
              <div className="text-lg font-bold tabular-nums text-slate-100">
                {item.matches.length > 0 ? (
                  <span className="text-emerald-300">{formatFaNumber(item.matches.length)} رخداد یافت شد</span>
                ) : (
                  <span className="text-slate-400">هنوز یافت نشد</span>
                )}
              </div>
              <div className="text-[11px] text-slate-400">
                {item.matches.length > 0
                  ? `نخستین جایگاه: رقم ${formatFaNumber(item.matches[0] + 1)}`
                  : 'احتمال نظری در این طول پایین یا تصادفی بوده است'}
              </div>
            </button>
          );
        })}
      </div>

      {/* Chart + Sequence Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#0E1629] p-4 space-y-3">
          <div className="text-xs font-medium text-slate-200">
            منحنی افزایش احتمال یافتن الگو با رشد تعداد ارقام
          </div>
          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            className="w-full h-auto"
            role="img"
            aria-label="نمودار احتمال یافتن الگو از ۱۰ تا ۱۰ هزار رقم"
          >
            {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
              const y = yForProb(tick);
              return (
                <g key={tick}>
                  <line x1={padL} y1={y} x2={chartW - padR} y2={y} stroke="#1E293B" strokeWidth="1" />
                  <text
                    x={padL - 8}
                    y={y + 4}
                    textAnchor="end"
                    fill="#94A3B8"
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {Math.round(tick * 100)}%
                  </text>
                </g>
              );
            })}

            {LENGTH_TIERS.map((len, idx) => (
              <text
                key={len}
                x={xForTierIdx(idx)}
                y={chartH - 12}
                textAnchor="middle"
                fill={idx === tierIndex ? '#38BDF8' : '#94A3B8'}
                fontSize="10"
                fontWeight={idx === tierIndex ? '700' : '400'}
                fontFamily="JetBrains Mono, monospace"
              >
                {len}
              </text>
            ))}

            <path d={pathD} fill="none" stroke="#818CF8" strokeWidth="2.5" />

            {curve.map((pt, idx) => (
              <circle
                key={pt.sequenceLength}
                cx={xForTierIdx(idx)}
                cy={yForProb(pt.exactProbability)}
                r={idx === tierIndex ? 6 : 4}
                fill={idx === tierIndex ? '#38BDF8' : '#818CF8'}
                stroke="#0B1120"
                strokeWidth="2"
              />
            ))}
          </svg>
          <p className="text-xs text-slate-400 leading-relaxed">
            در طول <strong className="text-slate-200">{formatFaNumber(selectedTier.length)} رقم</strong>، احتمال نظری دقیق برابر با{' '}
            <strong className="text-sky-300">{formatPercentFa(selectedCurvePt.exactProbability, 2)}</strong> است.
          </p>
        </div>

        <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#111A2E] p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-200">
              بازرسی پیشوند {formatFaNumber(selectedTier.length)} رقمی (الگوی{' '}
              <span dir="ltr" className="font-mono text-amber-300">{activePattern}</span>)
            </span>
            <span className="text-slate-400 tabular-nums">
              {selectedTier.matches.length} رخداد علامت‌گذاری‌شده
            </span>
          </div>
          <DigitHighlighter
            digits={selectedTier.slice}
            pattern={activePattern}
            matchIndices={selectedTier.matches}
            maxDisplayChars={700}
          />
          <p className="text-xs text-slate-400 leading-relaxed">
            توجه کنید که در یک دنباله کوتاه ممکن است هیچ رخدادی نبینید، اما با افزایش تعداد ارقام در همان دنباله بذرمحور، الگوی مورد نظر سرانجام پدیدار می‌شود — بدون آنکه هیچ قطعیت ۱۰۰٪ در نمونه متناهی وجود داشته باشد.
          </p>
        </div>
      </div>
    </div>
  );
};
