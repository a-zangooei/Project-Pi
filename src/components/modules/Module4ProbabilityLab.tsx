import React, { useMemo, useState } from 'react';
import { Play, Dice5 } from 'lucide-react';
import { createPrng } from '../../lib/prng';
import {
  buildSmoothLogProbabilityCurve,
  runSeededSimulations,
} from '../../lib/probability';
import { formatFaNumber, formatPercentFa, formatScientificProbability } from '../../lib/persianFormat';
import { DigitHighlighter } from '../DigitHighlighter';
import { OverlapPuzzleCard } from '../OverlapPuzzleCard';
import { LearnMore } from '../LearnMore';

interface Module4ProbabilityLabProps {
  seed: string;
  patternLength: number;
  sequenceLength: number;
  simulations: number;
  runNumber: number;
  onChangeConfig: (cfg: {
    patternLength: number;
    sequenceLength: number;
    simulations: number;
    runNumber: number;
  }) => void;
  onCompleteStep: () => void;
}

export const Module4ProbabilityLab: React.FC<Module4ProbabilityLabProps> = ({
  seed,
  patternLength,
  sequenceLength,
  simulations,
  runNumber,
  onChangeConfig,
  onCompleteStep,
}) => {
  const [customPattern, setCustomPattern] = useState<string>('');
  const [selectedSampleIdx, setSelectedSampleIdx] = useState<number>(0);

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
    return runSeededSimulations({
      seed,
      pattern: activePattern,
      sequenceLength,
      numSimulations: simulations,
      runNumber,
      streamName: 'probability-lab',
      maxInspectableSamples: 8,
    });
  }, [seed, activePattern, sequenceLength, simulations, runNumber]);

  const curve = useMemo(
    () => buildSmoothLogProbabilityCurve(activePattern, 10, 10000, 48, [sequenceLength]),
    [activePattern, sequenceLength]
  );

  const selectedSample =
    simulation.samples[Math.min(selectedSampleIdx, Math.max(0, simulation.samples.length - 1))];

  const summary = simulation.probabilitySummary;

  // Mobile-friendly SVG Chart geometry (380px viewBox -> >= 12px rendered text at 390px)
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

  const pathD = curve
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xForLen(pt.sequenceLength).toFixed(1)} ${yForProb(pt.exactProbability).toFixed(1)}`)
    .join(' ');

  const currentX = xForLen(sequenceLength);
  const currentTheoryY = yForProb(summary.exactSequenceProbability);
  const currentObservedY = yForProb(simulation.observedFrequency);

  return (
    <div className="space-y-5">
      {/* 1. Short question */}
      <div className="space-y-1.5">
        <div className="text-xs font-medium text-sky-300">
          بخش ۴ از ۸ · آزمایشگاه احتمال · کد آزمایش: <span dir="ltr" className="font-mono">{seed}</span>
        </div>
        <h1 className="text-xl sm:text-3xl font-bold text-slate-50 leading-snug text-balance">
          چرا با بیشتر شدن ارقام، شانس دیدن الگو بالا می‌رود؟
        </h1>
        <p className="text-slate-200 text-sm sm:text-base leading-relaxed">
          طول الگو و طول دنباله را تغییر دهید و دکمه «اجرای آزمایش» را بزنید.
        </p>
      </div>

      {/* 2. Main interaction */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#111A2E] p-4 sm:p-5 space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs sm:text-sm">
              <label htmlFor="prob-k-slider" className="font-medium text-slate-100">
                طول الگو
              </label>
              <span className="text-sky-300 font-semibold">
                {formatFaNumber(patternLength)} رقم
              </span>
            </div>
            <input
              id="prob-k-slider"
              type="range"
              dir="ltr"
              min={1}
              max={6}
              step={1}
              value={patternLength}
              onChange={(e) => {
                setCustomPattern('');
                onCompleteStep();
                onChangeConfig({
                  patternLength: Number(e.target.value),
                  sequenceLength,
                  simulations,
                  runNumber,
                });
              }}
              className="w-full accent-sky-400 cursor-pointer"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="prob-pattern-input" className="block text-xs font-medium text-slate-200">
              الگوی هدف ({formatFaNumber(patternLength)} رقمی):
            </label>
            <input
              id="prob-pattern-input"
              type="text"
              dir="ltr"
              maxLength={patternLength}
              value={customPattern || seededDefaultPattern}
              onChange={(e) => {
                setCustomPattern(e.target.value.replace(/[^0-9]/g, ''));
                onCompleteStep();
              }}
              className="w-full rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2 text-base font-mono text-amber-300 min-h-[42px]"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs sm:text-sm">
              <label htmlFor="prob-n-slider" className="font-medium text-slate-100">
                طول هر دنباله (N)
              </label>
              <span className="text-indigo-300 font-semibold">
                {formatFaNumber(sequenceLength)} رقم
              </span>
            </div>
            <input
              id="prob-n-slider"
              type="range"
              dir="ltr"
              min={10}
              max={10000}
              step={10}
              value={sequenceLength}
              onChange={(e) => {
                onCompleteStep();
                onChangeConfig({
                  patternLength,
                  sequenceLength: Number(e.target.value),
                  simulations,
                  runNumber,
                });
              }}
              className="w-full accent-indigo-400 cursor-pointer"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs sm:text-sm">
              <label htmlFor="prob-m-slider" className="font-medium text-slate-100">
                تعداد تکرار آزمایش (M)
              </label>
              <span className="text-emerald-300 font-semibold">
                {formatFaNumber(simulations)} آزمایش
              </span>
            </div>
            <input
              id="prob-m-slider"
              type="range"
              dir="ltr"
              min={10}
              max={500}
              step={10}
              value={simulations}
              onChange={(e) => {
                onCompleteStep();
                onChangeConfig({
                  patternLength,
                  sequenceLength,
                  simulations: Number(e.target.value),
                  runNumber,
                });
              }}
              className="w-full accent-emerald-400 cursor-pointer"
            />
          </div>

          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between text-xs text-slate-200">
              <span>نوبت آزمایش:</span>
              <span className="font-semibold text-sky-300">
                اجرای شماره {formatFaNumber(runNumber)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedSampleIdx(0);
                onCompleteStep();
                onChangeConfig({
                  patternLength,
                  sequenceLength,
                  simulations,
                  runNumber: runNumber + 1,
                });
              }}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-500 transition-colors min-h-[44px]"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>اجرای آزمایش</span>
            </button>
          </div>
        </div>

        {/* Readouts + Smooth SVG Chart */}
        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border border-slate-800 bg-[#111A2E] p-4 space-y-1">
              <div className="text-xs text-slate-300">شانس در یک جایگاه</div>
              <div className="text-lg font-bold text-slate-50">
                {formatScientificProbability(summary.singlePositionProbability)}
              </div>
            </div>

            <div className="rounded-xl border border-sky-500/35 bg-[#111A2E] p-4 space-y-1">
              <div className="text-xs text-sky-300">احتمال در کل دنباله</div>
              <div className="text-lg font-bold text-sky-300">
                {formatPercentFa(summary.exactSequenceProbability, 2)}
              </div>
            </div>

            <div className="rounded-xl border border-emerald-500/35 bg-[#111A2E] p-4 space-y-1">
              <div className="text-xs text-emerald-300">نتیجه شبیه‌سازی</div>
              <div className="text-lg font-bold text-emerald-300">
                {formatPercentFa(simulation.observedFrequency, 1)}
              </div>
              <div className="text-xs text-slate-300">
                {formatFaNumber(simulation.successCount)} از {formatFaNumber(simulation.numSimulations)} موفق
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0E1629] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-200">
              <span className="font-medium">منحنی احتمال ریاضی در برابر نتیجه آزمایش</span>
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5 text-sky-300">
                  <span className="h-2 w-4 rounded-sm bg-sky-400 inline-block" />
                  احتمال نظری
                </span>
                <span className="inline-flex items-center gap-1.5 text-emerald-300">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 inline-block" />
                  نتیجه فعلی
                </span>
              </div>
            </div>

            <div dir="ltr">
              <svg
                viewBox={`0 0 ${chartW} ${chartH}`}
                className="w-full h-auto"
                role="img"
                aria-label="نمودار تغییر احتمال یافتن الگو با افزایش طول دنباله"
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

                {[10, 100, 1000, 10000].map((lenTick) => {
                  const x = xForLen(lenTick);
                  return (
                    <g key={lenTick}>
                      <line x1={x} y1={padT} x2={x} y2={chartH - padB} stroke="#1E293B" strokeWidth="1" />
                      <text
                        x={x}
                        y={chartH - 12}
                        textAnchor="middle"
                        fill="#CBD5E1"
                        fontSize="14"
                      >
                        {formatFaNumber(lenTick)}
                      </text>
                    </g>
                  );
                })}

                <path d={pathD} fill="none" stroke="#38BDF8" strokeWidth="2.5" strokeLinejoin="round" />

                <line
                  x1={currentX}
                  y1={padT}
                  x2={currentX}
                  y2={chartH - padB}
                  stroke="#818CF8"
                  strokeDasharray="3 3"
                  strokeWidth="1.5"
                />

                <circle cx={currentX} cy={currentTheoryY} r="5.5" fill="#38BDF8" stroke="#0B1120" strokeWidth="2" />
                <circle cx={currentX} cy={currentObservedY} r="5.5" fill="#10B981" stroke="#0B1120" strokeWidth="2" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Inspect Generated Seeded Sequences */}
      <div className="rounded-xl border border-slate-800 bg-[#111A2E] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Dice5 className="h-4 w-4 text-indigo-400 shrink-0" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-slate-100">
              بررسی دنباله‌های نمونه (اجرای شماره {formatFaNumber(runNumber)})
            </h2>
          </div>
          <span className="text-xs text-slate-300">
            {formatFaNumber(summary.possibleStartPositions)} جایگاه شروع ممکن
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {simulation.samples.map((sample, idx) => (
            <button
              key={sample.trialIndex}
              type="button"
              onClick={() => {
                setSelectedSampleIdx(idx);
                onCompleteStep();
              }}
              className={`rounded-lg border px-3 py-1.5 text-xs transition-colors min-h-[38px] ${
                selectedSampleIdx === idx
                  ? 'border-sky-400 bg-sky-500/20 text-slate-50'
                  : 'border-slate-800 bg-[#0B1120] text-slate-200 hover:border-slate-600'
              }`}
            >
              آزمایش {formatFaNumber(sample.trialIndex)}{' '}
              <span className={sample.found ? 'text-emerald-300' : 'text-slate-300'}>
                ({sample.found ? `${formatFaNumber(sample.matchIndices.length)} رخداد` : 'یافت نشد'})
              </span>
            </button>
          ))}
        </div>

        {selectedSample && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-200">
              <span>
                آزمایش شماره {formatFaNumber(selectedSample.trialIndex)}:{' '}
                <strong className={selectedSample.found ? 'text-emerald-300' : 'text-slate-200'}>
                  {selectedSample.found
                    ? `الگوی ${activePattern} در ${formatFaNumber(selectedSample.matchIndices.length)} جایگاه پیدا شد`
                    : `الگوی ${activePattern} در این دنباله ظاهر نشد`}
                </strong>
              </span>
              <span>طول: {formatFaNumber(selectedSample.digits.length)} رقم</span>
            </div>
            <DigitHighlighter
              digits={selectedSample.digits}
              pattern={activePattern}
              matchIndices={selectedSample.matchIndices}
              maxDisplayChars={540}
            />
          </div>
        )}
      </div>

      {/* 111 vs 123 Overlap Puzzle */}
      <OverlapPuzzleCard
        onCompleteStep={onCompleteStep}
        onTryPatternInLab={(pat) => {
          setCustomPattern(pat);
          onCompleteStep();
          onChangeConfig({
            patternLength: pat.length,
            sequenceLength: 1000,
            simulations,
            runNumber,
          });
        }}
      />

      {/* 3. One takeaway sentence */}
      <div className="rounded-xl border border-sky-500/35 bg-sky-500/10 px-4 py-3 text-sm text-slate-100 leading-relaxed">
        <strong className="text-sky-300">نکته کلیدی: </strong>
        حتی وقتی شانس یک جایگاه بسیار کوچک است، افزایش طول دنباله فرصت‌های شروع بیشتری می‌سازد و احتمال دیدن الگو را به‌سرعت بالا می‌برد.
      </div>

      {/* 4. Learn more */}
      <LearnMore title="بیشتر بدانید: تفاوت محاسبه دقیق و تقریب مستقل">
        <p>
          مثل انداختن تاس است: در یک پرتاب شانس آمدن ۶ کم است، اما با ۱۰۰ پرتاب فرصت‌های زیادی دارید.
        </p>
        <p className="text-xs sm:text-sm text-slate-200">
          در دنباله‌ای با طول {formatFaNumber(sequenceLength)} و الگوی{' '}
          <span dir="ltr" className="font-mono text-amber-300">{activePattern}</span>، احتمال دقیق (با در نظر گرفتن هم‌پوشانی‌ها) برابر با{' '}
          <strong className="text-sky-300">{formatPercentFa(summary.exactSequenceProbability, 2)}</strong> و تقریب مستقل برابر با{' '}
          <strong className="text-slate-100">{formatPercentFa(summary.approxSequenceProbability, 2)}</strong> است.
        </p>
      </LearnMore>
    </div>
  );
};
