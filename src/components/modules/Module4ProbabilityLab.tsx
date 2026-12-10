import React, { useMemo, useState, useEffect } from 'react';
import { Play, Dice5 } from 'lucide-react';
import { createPrng } from '../../lib/prng';
import {
  buildLengthProbabilityCurve,
  runSeededSimulations,
} from '../../lib/probability';
import { formatFaNumber, formatPercentFa, formatScientificProbability } from '../../lib/persianFormat';
import { DigitHighlighter } from '../DigitHighlighter';

interface Module4ProbabilityLabProps {
  seed: string;
  patternLength: number;
  sequenceLength: number;
  simulations: number;
  onChangeConfig: (cfg: {
    patternLength: number;
    sequenceLength: number;
    simulations: number;
  }) => void;
  onCompleteStep: () => void;
}

export const Module4ProbabilityLab: React.FC<Module4ProbabilityLabProps> = ({
  seed,
  patternLength,
  sequenceLength,
  simulations,
  onChangeConfig,
  onCompleteStep,
}) => {
  const [customPattern, setCustomPattern] = useState<string>('');
  const [selectedSampleIdx, setSelectedSampleIdx] = useState<number>(0);
  const [runVersion, setRunVersion] = useState<number>(0);

  useEffect(() => {
    onCompleteStep();
  }, [onCompleteStep]);

  // Seeded default target pattern of length k
  const seededDefaultPattern = useMemo(() => {
    const rng = createPrng(seed, `module4-target:k=${patternLength}`);
    return rng.nextDigits(patternLength);
  }, [seed, patternLength]);

  const activePattern = useMemo(() => {
    const cleaned = customPattern.replace(/[^0-9]/g, '');
    if (cleaned.length === patternLength) return cleaned;
    return seededDefaultPattern;
  }, [customPattern, patternLength, seededDefaultPattern]);

  const simulation = useMemo(() => {
    // Re-runs deterministically for current (seed, pattern, sequenceLength, simulations)
    void runVersion;
    return runSeededSimulations({
      seed,
      pattern: activePattern,
      sequenceLength,
      numSimulations: simulations,
      streamName: 'probability-lab',
      maxInspectableSamples: 8,
    });
  }, [seed, activePattern, sequenceLength, simulations, runVersion]);

  const curveLengths = useMemo(() => {
    const base = [10, 50, 100, 250, 500, 1000, 2500, 5000, 10000];
    if (!base.includes(sequenceLength)) {
      base.push(sequenceLength);
      base.sort((a, b) => a - b);
    }
    return base;
  }, [sequenceLength]);

  const curve = useMemo(
    () => buildLengthProbabilityCurve(activePattern, curveLengths),
    [activePattern, curveLengths]
  );

  const selectedSample =
    simulation.samples[Math.min(selectedSampleIdx, Math.max(0, simulation.samples.length - 1))];

  const summary = simulation.probabilitySummary;

  // SVG Chart geometry
  const chartW = 580;
  const chartH = 220;
  const padL = 48;
  const padR = 20;
  const padT = 20;
  const padB = 34;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const logMin = Math.log10(10);
  const logMax = Math.log10(10000);
  const xForLen = (len: number) =>
    padL + ((Math.log10(Math.max(10, Math.min(10000, len))) - logMin) / (logMax - logMin)) * plotW;
  const yForProb = (p: number) => padT + (1 - Math.max(0, Math.min(1, p))) * plotH;

  const pathD = curve
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xForLen(pt.sequenceLength).toFixed(1)} ${yForProb(pt.exactProbability).toFixed(1)}`)
    .join(' ');

  const currentX = xForLen(sequenceLength);
  const currentTheoryY = yForProb(summary.exactSequenceProbability);
  const currentObservedY = yForProb(simulation.observedFrequency);

  return (
    <div className="space-y-7">
      <div className="space-y-3">
        <div className="text-xs text-slate-400 flex flex-wrap items-center gap-2">
          <span className="text-sky-400 font-medium">بخش چهارم</span>
          <span aria-hidden="true">·</span>
          <span>شبیه‌سازی دنباله‌های تصادفی یکنواخت</span>
          <span aria-hidden="true">·</span>
          <span>بذر فعال: <span dir="ltr" className="font-mono text-sky-300">{seed}</span></span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-50 leading-snug text-balance">
          آزمایشگاه احتمال: چرا شانس با تعداد فرصت‌ها بالا می‌رود؟
        </h1>
        <p className="text-slate-300 text-base leading-relaxed max-w-3xl">
          فرض کنید یک تاس ۶ وجهی می‌اندازید و دنبال عدد ۶ هستید. در یک پرتاب، شانس شما کم است؛ اما اگر ۱۰۰ بار تاس بیندازید، فرصت‌های بسیار بیشتری برای دیدن عدد ۶ دارید. در دنباله‌ای از ارقام تصادفی مستقل هم، هر چه طول دنباله بزرگ‌تر شود، تعداد جایگاه‌های شروع ممکن افزایش می‌یابد.
        </p>
      </div>

      {/* Controls & Parameters */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#111A2E] p-5 space-y-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="prob-k-slider" className="font-medium text-slate-200">
                طول الگو (k)
              </label>
              <span className="text-sky-300 tabular-nums">
                <span className="ltr-inline font-mono">{patternLength}</span> رقم
              </span>
            </div>
            <input
              id="prob-k-slider"
              type="range"
              min={1}
              max={6}
              step={1}
              value={patternLength}
              onChange={(e) => {
                setCustomPattern('');
                onChangeConfig({
                  patternLength: Number(e.target.value),
                  sequenceLength,
                  simulations,
                });
              }}
              className="w-full accent-sky-400 cursor-pointer"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="prob-pattern-input" className="block text-xs font-medium text-slate-200">
              الگوی هدف ({patternLength} رقمی — پیش‌فرض از بذر {seed}):
            </label>
            <input
              id="prob-pattern-input"
              type="text"
              dir="ltr"
              maxLength={patternLength}
              value={customPattern || seededDefaultPattern}
              onChange={(e) => setCustomPattern(e.target.value.replace(/[^0-9]/g, ''))}
              className="w-full rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2 text-base font-mono text-amber-300"
            />
            {customPattern && customPattern.length !== patternLength && (
              <p className="text-[11px] text-amber-300">
                برای مقایسه دقیق با طول {patternLength}، دقیقاً {patternLength} رقم وارد کنید (در غیر این صورت الگوی بذرمحور {seededDefaultPattern} استفاده می‌شود).
              </p>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="prob-n-slider" className="font-medium text-slate-200">
                طول هر دنباله تصادفی (N)
              </label>
              <span className="text-indigo-300 tabular-nums">
                <span className="ltr-inline font-mono">{sequenceLength.toLocaleString('en-US')}</span> رقم
              </span>
            </div>
            <input
              id="prob-n-slider"
              type="range"
              min={10}
              max={10000}
              step={10}
              value={sequenceLength}
              onChange={(e) =>
                onChangeConfig({
                  patternLength,
                  sequenceLength: Number(e.target.value),
                  simulations,
                })
              }
              className="w-full accent-indigo-400 cursor-pointer"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="prob-m-slider" className="font-medium text-slate-200">
                تعداد تکرار شبیه‌سازی (M)
              </label>
              <span className="text-emerald-300 tabular-nums">
                <span className="ltr-inline font-mono">{simulations}</span> آزمایش
              </span>
            </div>
            <input
              id="prob-m-slider"
              type="range"
              min={10}
              max={500}
              step={10}
              value={simulations}
              onChange={(e) =>
                onChangeConfig({
                  patternLength,
                  sequenceLength,
                  simulations: Number(e.target.value),
                })
              }
              className="w-full accent-emerald-400 cursor-pointer"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setSelectedSampleIdx(0);
              setRunVersion((v) => v + 1);
            }}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-500 transition-colors min-h-[44px]"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            <span>اجرای آزمایش</span>
          </button>
        </div>

        {/* Three Distinct Probability Readouts & Chart */}
        <div className="lg:col-span-7 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl border border-slate-800 bg-[#111A2E] p-4 space-y-1.5">
              <div className="text-xs text-slate-400">۱. احتمال در یک موقعیت ثابت</div>
              <div className="ltr-inline text-lg font-mono font-bold text-slate-100 tabular-nums text-right">
                {formatScientificProbability(summary.singlePositionProbability)}
              </div>
              <div className="text-[11px] text-slate-400">
                برابر با{' '}
                <span dir="ltr" className="inline-block font-mono text-slate-200">
                  1 / 10<sup>{summary.patternLength}</sup>
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-sky-500/35 bg-[#111A2E] p-4 space-y-1.5">
              <div className="text-xs text-sky-300">۲. احتمال رخداد در طول دنباله</div>
              <div className="ltr-inline text-lg font-mono font-bold text-sky-300 tabular-nums text-right">
                {formatPercentFa(summary.exactSequenceProbability, 2)}
              </div>
              <div className="text-[11px] text-slate-400 tabular-nums">
                دقیق (مارکوف) · تقریب مستقل:{' '}
                <span className="ltr-inline font-mono">{formatPercentFa(summary.approxSequenceProbability, 2)}</span>
              </div>
            </div>

            <div className="rounded-xl border border-emerald-500/35 bg-[#111A2E] p-4 space-y-1.5">
              <div className="text-xs text-emerald-300">۳. فراوانی مشاهده‌شده در شبیه‌سازی</div>
              <div className="ltr-inline text-lg font-mono font-bold text-emerald-300 tabular-nums text-right">
                {formatPercentFa(simulation.observedFrequency, 1)}
              </div>
              <div className="text-[11px] text-slate-400 tabular-nums">
                {formatFaNumber(simulation.successCount)} از {formatFaNumber(simulation.numSimulations)} آزمایش موفق
              </div>
            </div>
          </div>

          {/* Probability vs Length Chart */}
          <div className="rounded-xl border border-slate-800 bg-[#0E1629] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
              <span className="font-medium">نمودار احتمال ریاضی در برابر فراوانی آزمایش (محور افقی لگاریتمی)</span>
              <div className="flex items-center gap-4 text-[11px]">
                <span className="inline-flex items-center gap-1.5 text-sky-300">
                  <span className="h-2 w-4 rounded-sm bg-sky-400 inline-block" />
                  احتمال نظری دقیق
                </span>
                <span className="inline-flex items-center gap-1.5 text-emerald-300">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 inline-block" />
                  نتیجه شبیه‌سازی فعلی
                </span>
              </div>
            </div>

            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full h-auto"
              role="img"
              aria-label="نمودار تغییر احتمال یافتن الگو با افزایش طول دنباله"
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

              {[10, 100, 1000, 10000].map((lenTick) => {
                const x = xForLen(lenTick);
                return (
                  <g key={lenTick}>
                    <line x1={x} y1={padT} x2={x} y2={chartH - padB} stroke="#1E293B" strokeWidth="1" />
                    <text
                      x={x}
                      y={chartH - 12}
                      textAnchor="middle"
                      fill="#94A3B8"
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {lenTick}
                    </text>
                  </g>
                );
              })}

              <path d={pathD} fill="none" stroke="#38BDF8" strokeWidth="2.5" strokeLinejoin="round" />

              {/* Vertical guide for current N */}
              <line
                x1={currentX}
                y1={padT}
                x2={currentX}
                y2={chartH - padB}
                stroke="#6366F1"
                strokeDasharray="3 3"
                strokeWidth="1"
              />

              {/* Theoretical point */}
              <circle cx={currentX} cy={currentTheoryY} r="5" fill="#38BDF8" stroke="#0B1120" strokeWidth="2" />
              {/* Observed simulation point */}
              <circle cx={currentX} cy={currentObservedY} r="5" fill="#10B981" stroke="#0B1120" strokeWidth="2" />
            </svg>
          </div>
        </div>
      </div>

      {/* Inspect Generated Seeded Sequences */}
      <div className="rounded-xl border border-slate-800 bg-[#111A2E] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Dice5 className="h-4 w-4 text-indigo-400" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-slate-100">
              بررسی دنباله‌های تصادفی تولیدشده با بذر <span dir="ltr" className="font-mono text-sky-300">{seed}</span>
            </h2>
          </div>
          <span className="text-xs text-slate-400 tabular-nums">
            {formatFaNumber(summary.possibleStartPositions)} جایگاه شروع ممکن در هر دنباله
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {simulation.samples.map((sample, idx) => (
            <button
              key={sample.trialIndex}
              type="button"
              onClick={() => setSelectedSampleIdx(idx)}
              className={`rounded-lg border px-3 py-1.5 text-xs transition-colors min-h-[36px] ${
                selectedSampleIdx === idx
                  ? 'border-sky-400 bg-sky-500/20 text-slate-100'
                  : 'border-slate-800 bg-[#0B1120] text-slate-300 hover:border-slate-700'
              }`}
            >
              آزمایش {sample.trialIndex}{' '}
              <span className={sample.found ? 'text-emerald-400' : 'text-slate-500'}>
                ({sample.found ? `${sample.matchIndices.length} رخداد` : 'یافت نشد'})
              </span>
            </button>
          ))}
        </div>

        {selectedSample && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span>
                آزمایش شماره {selectedSample.trialIndex} · وضعیت:{' '}
                <strong className={selectedSample.found ? 'text-emerald-300' : 'text-slate-300'}>
                  {selectedSample.found
                    ? `الگوی ${activePattern} در ${selectedSample.matchIndices.length} جایگاه پیدا شد`
                    : `الگوی ${activePattern} در این دنباله ظاهر نشد`}
                </strong>
              </span>
              <span className="tabular-nums">نمایش تا ۶۰۰ رقم نخست دنباله</span>
            </div>
            <DigitHighlighter
              digits={selectedSample.digits}
              pattern={activePattern}
              matchIndices={selectedSample.matchIndices}
              maxDisplayChars={600}
            />
          </div>
        )}
      </div>
    </div>
  );
};
