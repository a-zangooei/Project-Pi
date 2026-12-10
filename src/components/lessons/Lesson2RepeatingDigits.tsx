import React, { useEffect, useMemo, useState } from 'react';
import { Play, RefreshCw, Eye } from 'lucide-react';
import { createPrng } from '../../lib/prng';
import { runSeededSimulations } from '../../lib/probability';
import { formatFaNumber, formatPercentFa, formatScientificProbability } from '../../lib/persianFormat';
import { DigitHighlighter } from '../DigitHighlighter';
import { OverlapPuzzleCard } from '../OverlapPuzzleCard';
import { LearnMore } from '../LearnMore';

interface Lesson2RepeatingDigitsProps {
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

const DIGIT_PRESETS = [
  { label: '123', hint: '۳ رقمی' },
  { label: '777', hint: 'سه‌تایی مشابه' },
  { label: '2026', hint: '۴ رقمی' },
];

export const Lesson2RepeatingDigits: React.FC<Lesson2RepeatingDigitsProps> = ({
  seed,
  patternLength,
  sequenceLength,
  simulations,
  runNumber,
  onChangeConfig,
  onCompleteStep,
}) => {
  const [customPattern, setCustomPattern] = useState<string>('123');
  const [selectedSampleIdx, setSelectedSampleIdx] = useState<number>(0);
  // Visual scanner over first 36 digits of active sample
  const [scannerPos, setScannerPos] = useState<number>(0);
  const [isScanning, setIsScanning] = useState<boolean>(false);

  const seededFallback = useMemo(() => {
    const rng = createPrng(seed, `lesson2-target:k=${patternLength}`);
    return rng.nextDigits(patternLength);
  }, [seed, patternLength]);

  const activePattern = useMemo(() => {
    const cleaned = customPattern.replace(/[^0-9]/g, '');
    if (cleaned.length >= 1 && cleaned.length <= 6) return cleaned;
    return seededFallback;
  }, [customPattern, seededFallback]);

  const simulation = useMemo(() => {
    return runSeededSimulations({
      seed,
      pattern: activePattern,
      sequenceLength,
      numSimulations: simulations,
      runNumber,
      streamName: 'probability-lab',
      maxInspectableSamples: 6,
    });
  }, [seed, activePattern, sequenceLength, simulations, runNumber]);

  const selectedSample =
    simulation.samples[Math.min(selectedSampleIdx, Math.max(0, simulation.samples.length - 1))];
  const summary = simulation.probabilitySummary;

  // Scanner tape uses first 36 digits of selected sample
  const scannerTape = (selectedSample?.digits ?? '').slice(0, 36);
  const k = activePattern.length;
  const maxScannerPos = Math.max(0, scannerTape.length - k);

  useEffect(() => {
    setScannerPos(0);
    setIsScanning(false);
  }, [activePattern, sequenceLength, runNumber, selectedSampleIdx]);

  useEffect(() => {
    if (!isScanning) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setScannerPos(maxScannerPos);
      setIsScanning(false);
      return;
    }

    const timer = window.setInterval(() => {
      setScannerPos((prev) => {
        if (prev >= maxScannerPos) {
          setIsScanning(false);
          return 0;
        }
        return prev + 1;
      });
    }, 180);
    return () => window.clearInterval(timer);
  }, [isScanning, maxScannerPos]);

  const currentWindowSlice = scannerTape.slice(scannerPos, scannerPos + k);
  const isCurrentWindowMatch = currentWindowSlice === activePattern;

  const choosePreset = (pat: string) => {
    setCustomPattern(pat);
    onCompleteStep();
    onChangeConfig({
      patternLength: pat.length,
      sequenceLength,
      simulations,
      runNumber,
    });
  };

  return (
    <article className="space-y-7">
      <header className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-50 leading-snug text-balance">
          تکرار آزمایش و پنجره‌های لغزان روی ارقام تصادفی
        </h1>
        <p className="text-base text-slate-200 leading-relaxed">
          جای سکه، از هر جایگاهِ دنباله یکی از ده رقم ۰ تا ۹ بیرون می‌آید. یک عدد کوتاه انتخاب کن و ببین جستجوگر چطور ده‌تا ده‌تا و صدتا صدتا میان رقم‌ها سرک می‌کشد.
        </p>
      </header>

      {/* Visual Choice & Animated Window Scanner */}
      <section className="rounded-2xl border border-slate-800 bg-[#080D1A] p-4 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <span className="block text-xs font-medium text-slate-300">چه عددی را جستجو کنیم؟</span>
            <div className="flex flex-wrap items-center gap-2">
              {DIGIT_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => choosePreset(preset.label)}
                  className={`rounded-xl border px-3 py-2 text-xs transition-colors min-h-[40px] ${
                    activePattern === preset.label
                      ? 'border-sky-400 bg-sky-500/20 text-white'
                      : 'border-slate-700 bg-[#10182B] text-slate-200 hover:border-slate-500'
                  }`}
                >
                  <span dir="ltr" className="font-mono font-bold text-sky-300 ml-1">{preset.label}</span>
                  <span className="text-slate-300">({preset.hint})</span>
                </button>
              ))}
              <input
                aria-label="الگوی دلخواه ۱ تا ۶ رقمی"
                type="text"
                dir="ltr"
                maxLength={6}
                value={customPattern}
                onChange={(e) => {
                  const val = e.target.value.replace(/[^0-9]/g, '');
                  setCustomPattern(val);
                  onCompleteStep();
                  if (val.length >= 1) {
                    onChangeConfig({
                      patternLength: Math.min(6, val.length),
                      sequenceLength,
                      simulations,
                      runNumber,
                    });
                  }
                }}
                placeholder="دلخواه..."
                className="w-28 rounded-xl border border-slate-700 bg-[#10182B] px-3 py-2 text-sm font-mono text-amber-300 min-h-[40px]"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setIsScanning((s) => !s);
                onCompleteStep();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-950 hover:bg-sky-400 min-h-[40px]"
            >
              <Eye className="h-4 w-4" aria-hidden="true" />
              <span>{isScanning ? 'توقف ذره‌بین' : 'حرکت پنجره روی رقم‌ها'}</span>
            </button>
          </div>
        </div>

        {/* Live Sliding Window Strip */}
        <div className="rounded-xl border border-slate-800 bg-[#0D1528] p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-300">
              پنجره در موقعیت {formatFaNumber(scannerPos + 1)}:{' '}
              <span
                dir="ltr"
                className={`font-mono font-bold px-1.5 py-0.5 rounded ${
                  isCurrentWindowMatch ? 'bg-amber-400 text-slate-950' : 'text-sky-300'
                }`}
              >
                [{currentWindowSlice}]
              </span>
            </span>
            <span className="text-slate-400 tabular-nums">
              شانس همین یک پنجره: {formatScientificProbability(summary.singlePositionProbability)}
            </span>
          </div>

          <div dir="ltr" className="flex flex-wrap items-center justify-center gap-1 font-mono text-sm sm:text-base">
            {scannerTape.split('').map((d, idx) => {
              const insideScanner = idx >= scannerPos && idx < scannerPos + k;
              return (
                <span
                  key={idx}
                  className={`inline-flex h-8 w-7 items-center justify-center rounded-md border transition-all ${
                    insideScanner
                      ? isCurrentWindowMatch
                        ? 'border-amber-300 bg-amber-400 text-slate-950 font-bold scale-110'
                        : 'border-sky-400 bg-sky-500/25 text-white font-bold'
                      : 'border-slate-800 bg-[#0B1120] text-slate-400'
                  }`}
                >
                  {d}
                </span>
              );
            })}
          </div>
        </div>

        {/* Contrast: Fixed Spot vs Growing Sequence */}
        <div className="space-y-3 border-t border-slate-800/80 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <span className="text-sm font-medium text-slate-100">
                طول دنباله جستجو را عوض کن: <strong className="text-sky-300">{formatFaNumber(sequenceLength)} رقم</strong>
              </span>
              <div className="text-xs text-slate-400 tabular-nums">
                ({formatFaNumber(summary.possibleStartPositions)} جایگاه شروعِ لغزان در هر رشته)
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[20, 100, 1000, 5000].map((lenOpt) => (
                <button
                  key={lenOpt}
                  type="button"
                  onClick={() => {
                    onCompleteStep();
                    onChangeConfig({
                      patternLength: activePattern.length,
                      sequenceLength: lenOpt,
                      simulations,
                      runNumber,
                    });
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium min-h-[36px] ${
                    sequenceLength === lenOpt
                      ? 'border-sky-400 bg-sky-500/20 text-white'
                      : 'border-slate-700 bg-[#10182B] text-slate-300 hover:border-slate-500'
                  }`}
                >
                  {formatFaNumber(lenOpt)} رقم
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setSelectedSampleIdx(0);
                  onCompleteStep();
                  onChangeConfig({
                    patternLength: activePattern.length,
                    sequenceLength,
                    simulations,
                    runNumber: runNumber + 1,
                  });
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 border border-emerald-500/40 px-3 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-500/30 min-h-[36px]"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>سری تازه (نوبت {formatFaNumber(runNumber + 1)})</span>
              </button>
            </div>
          </div>

          <input
            aria-label="طول دنباله ارقام"
            type="range"
            dir="ltr"
            min={10}
            max={10000}
            step={10}
            value={sequenceLength}
            onChange={(e) => {
              onCompleteStep();
              onChangeConfig({
                patternLength: activePattern.length,
                sequenceLength: Number(e.target.value),
                simulations,
                runNumber,
              });
            }}
            className="w-full accent-sky-400 cursor-pointer"
          />

          {/* Single visual comparison bar + sample explorer */}
          <div className="rounded-xl border border-slate-800 bg-[#10182B] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
              <span className="text-slate-200">
                از {formatFaNumber(simulation.numSimulations)} رشته تصادفی به طول {formatFaNumber(sequenceLength)} رقم:
              </span>
              <strong className="text-emerald-300 tabular-nums">
                {formatFaNumber(simulation.successCount)} رشته حاوی <span dir="ltr" className="font-mono">{activePattern}</span> بودند (
                {formatPercentFa(simulation.observedFrequency, 1)})
              </strong>
            </div>

            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-sky-400 transition-all duration-300"
                style={{ width: `${Math.round(simulation.observedFrequency * 100)}%` }}
              />
            </div>

            {/* Pick one of the sample sequences to see matches inside */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {simulation.samples.map((sample, idx) => (
                <button
                  key={sample.trialIndex}
                  type="button"
                  onClick={() => {
                    setSelectedSampleIdx(idx);
                    onCompleteStep();
                  }}
                  className={`rounded-lg border px-2.5 py-1 text-xs min-h-[34px] ${
                    selectedSampleIdx === idx
                      ? 'border-sky-400 bg-sky-500/20 text-white'
                      : 'border-slate-700 bg-[#0B1120] text-slate-300 hover:border-slate-500'
                  }`}
                >
                  نمونه {formatFaNumber(sample.trialIndex)} ({sample.found ? `${formatFaNumber(sample.matchIndices.length)} بار` : 'نیامد'})
                </button>
              ))}
            </div>

            {selectedSample && (
              <DigitHighlighter
                digits={selectedSample.digits}
                pattern={activePattern}
                matchIndices={selectedSample.matchIndices}
                maxDisplayChars={420}
              />
            )}
          </div>
        </div>
      </section>

      {/* Redesigned 111 vs 123 Visual Overlap Puzzle */}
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

      <LearnMore title="پشت صحنه ریاضی: مقایسه دقیق شانس یک جایگاه با کل دنباله">
        <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
          در یک جایگاهِ ثابت، شانس دیدن <span dir="ltr" className="font-mono text-amber-300">{activePattern}</span> برابر{' '}
          <strong className="text-slate-50">{formatScientificProbability(summary.singlePositionProbability)}</strong> است. اما در یک دنباله {formatFaNumber(sequenceLength)} رقمی، {formatFaNumber(summary.possibleStartPositions)} جایگاه شروع داریم و احتمال دقیق (با محاسبه هم‌پوشانی‌ها) به{' '}
          <strong className="text-sky-300">{formatPercentFa(summary.exactSequenceProbability, 2)}</strong> می‌رسد.
        </p>
        <div className="flex flex-wrap items-center gap-2 pt-2 text-xs">
          <span className="text-slate-300">تعداد شبیه‌سازی‌ها برای مقایسه آماری:</span>
          {[50, 100, 300, 500].map((mOpt) => (
            <button
              key={mOpt}
              type="button"
              onClick={() =>
                onChangeConfig({
                  patternLength: activePattern.length,
                  sequenceLength,
                  simulations: mOpt,
                  runNumber,
                })
              }
              className={`rounded-md border px-2.5 py-1 ${
                simulations === mOpt
                  ? 'border-sky-400 bg-sky-500/20 text-white'
                  : 'border-slate-700 bg-[#0B1120] text-slate-300'
              }`}
            >
              {formatFaNumber(mOpt)} بار
            </button>
          ))}
        </div>
      </LearnMore>
    </article>
  );
};
