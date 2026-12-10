import React, { useMemo, useState } from 'react';
import { RefreshCw, CheckCircle2, Info } from 'lucide-react';
import { runCoinTossExperiment } from '../../lib/coinToss';
import { formatFaNumber, formatPercentFa, formatScientificProbability } from '../../lib/persianFormat';
import { LearnMore } from '../LearnMore';

interface Lesson1RareEventsCoinProps {
  seed: string;
  onCompleteStep: () => void;
}

export const Lesson1RareEventsCoin: React.FC<Lesson1RareEventsCoinProps> = ({
  seed,
  onCompleteStep,
}) => {
  const [streakLength, setStreakLength] = useState<number>(5);
  const [tossCount, setTossCount] = useState<number>(60);
  const [coinRun, setCoinRun] = useState<number>(1);
  const [selectedSampleIdx, setSelectedSampleIdx] = useState<number>(0);

  const experiment = useMemo(
    () =>
      runCoinTossExperiment({
        seed,
        streakLength,
        tossCount,
        numTrials: 50,
        runNumber: coinRun,
      }),
    [seed, streakLength, tossCount, coinRun]
  );

  const activeSample =
    experiment.samples[Math.min(selectedSampleIdx, Math.max(0, experiment.samples.length - 1))];

  // Build index set of highlighted characters in the selected sample sequence
  const highlightedIndices = useMemo(() => {
    const set = new Set<number>();
    if (!activeSample) return set;
    for (const startIdx of activeSample.matchIndices) {
      for (let offset = 0; offset < streakLength; offset++) {
        set.add(startIdx + offset);
      }
    }
    return set;
  }, [activeSample, streakLength]);

  const singleWindowPercent = formatScientificProbability(
    experiment.summary.exactWindowProbability
  );

  return (
    <article className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-50 leading-snug text-balance">
          یک اتفاق نادر، غیرممکن نیست
        </h1>
        <p className="text-base text-slate-200 leading-relaxed">
          اگر یک سکه سالم را دقیقاً <strong className="text-slate-50">{formatFaNumber(streakLength)} بار</strong> بیندازید، شانس اینکه هر {formatFaNumber(streakLength)} بار «شیر» بیاید خیلی کم است ({singleWindowPercent}). اما اگر به‌جای توقف،{' '}
          <strong className="text-sky-300">{formatFaNumber(tossCount)} بار</strong> سکه بیندازید چطور؟
        </p>
      </header>

      {/* Main Simulator */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Controls */}
        <div className="lg:col-span-4 rounded-xl border border-slate-800 bg-[#10182B] p-4 sm:p-5 space-y-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs sm:text-sm">
              <label htmlFor="coin-streak-slider" className="font-medium text-slate-100">
                تعداد شیرِ پشت‌سرهم
              </label>
              <span className="font-semibold text-sky-300 tabular-nums">
                {formatFaNumber(streakLength)} شیر پیاپی
              </span>
            </div>
            <input
              id="coin-streak-slider"
              type="range"
              dir="ltr"
              min={3}
              max={7}
              step={1}
              value={streakLength}
              onChange={(e) => {
                setStreakLength(Number(e.target.value));
                setSelectedSampleIdx(0);
                onCompleteStep();
              }}
              className="w-full accent-sky-400 cursor-pointer"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs sm:text-sm">
              <label htmlFor="coin-n-slider" className="font-medium text-slate-100">
                تعداد کل پرتاب‌ها در هر دور
              </label>
              <span className="font-semibold text-emerald-300 tabular-nums">
                {formatFaNumber(tossCount)} پرتاب
              </span>
            </div>
            <input
              id="coin-n-slider"
              type="range"
              dir="ltr"
              min={10}
              max={200}
              step={5}
              value={tossCount}
              onChange={(e) => {
                setTossCount(Number(e.target.value));
                setSelectedSampleIdx(0);
                onCompleteStep();
              }}
              className="w-full accent-emerald-400 cursor-pointer"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setCoinRun((r) => r + 1);
              setSelectedSampleIdx(0);
              onCompleteStep();
            }}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-400 transition-colors min-h-[44px]"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>پرتاب دوباره (دور {formatFaNumber(coinRun + 1)})</span>
          </button>

          {/* Direct numeric contrast */}
          <div className="border-t border-slate-800 pt-4 space-y-2.5 text-xs sm:text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-300">شانس در {formatFaNumber(streakLength)} پرتابِ تنها:</span>
              <strong className="text-slate-100 tabular-nums whitespace-nowrap shrink-0">{singleWindowPercent}</strong>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-300">شانسِ دست‌کم یک بار در {formatFaNumber(tossCount)} پرتاب:</span>
              <strong className="text-sky-300 tabular-nums whitespace-nowrap shrink-0">
                {formatPercentFa(experiment.summary.exactSequenceProbability, 1)}
              </strong>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-300">نتیجه ۵۰ آزمایش هم‌اندازه:</span>
              <strong className="text-emerald-300 tabular-nums whitespace-nowrap shrink-0">
                {formatFaNumber(experiment.successCount)} از ۵۰ ({formatPercentFa(experiment.observedFrequency, 0)})
              </strong>
            </div>
          </div>
        </div>

        {/* Visual coin toss sequence */}
        <div className="lg:col-span-8 rounded-xl border border-slate-800 bg-[#10182B] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold">
              {activeSample?.found ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
                  <span className="text-emerald-300">
                    الگوی {formatFaNumber(streakLength)} شیر پیاپی در {formatFaNumber(activeSample.matchIndices.length)} جا ظاهر شد
                  </span>
                </>
              ) : (
                <>
                  <Info className="h-4 w-4 text-amber-400 shrink-0" aria-hidden="true" />
                  <span className="text-amber-200">
                    در این {formatFaNumber(tossCount)} پرتاب، {formatFaNumber(streakLength)} شیر پیاپی نیامد
                  </span>
                </>
              )}
            </div>
            <span className="text-xs text-slate-300 tabular-nums">
              نوبت {formatFaNumber(coinRun)}
            </span>
          </div>

          {/* Sample chooser buttons */}
          <div className="flex flex-wrap gap-2">
            {experiment.samples.map((sample, idx) => (
              <button
                key={sample.trialIndex}
                type="button"
                onClick={() => {
                  setSelectedSampleIdx(idx);
                  onCompleteStep();
                }}
                className={`rounded-lg border px-3 py-1.5 text-xs transition-colors min-h-[36px] ${
                  selectedSampleIdx === idx
                    ? 'border-sky-400 bg-sky-500/20 text-white font-semibold'
                    : 'border-slate-700 bg-[#0B1120] text-slate-300 hover:border-slate-500'
                }`}
              >
                سری {formatFaNumber(sample.trialIndex)}{' '}
                <span className={sample.found ? 'text-emerald-300' : 'text-slate-400'}>
                  ({sample.found ? `${formatFaNumber(sample.matchIndices.length)} بار` : 'نیامد'})
                </span>
              </button>
            ))}
          </div>

          {/* Coin Grid (LTR sequence of fair flips) */}
          {activeSample && (
            <div
              dir="ltr"
              data-testid="coin-toss-grid"
              aria-label="نتیجه پرتاب‌های سکه"
              className="rounded-lg border border-slate-800 bg-[#080D1A] p-3 flex flex-wrap gap-1.5"
            >
              {activeSample.sequence.split('').map((flip, idx) => {
                const isHead = flip === 'H';
                const inStreak = highlightedIndices.has(idx);
                return (
                  <span
                    key={idx}
                    title={`پرتاب ${idx + 1}: ${isHead ? 'شیر' : 'خط'}`}
                    className={`inline-flex h-7 w-7 items-center justify-center rounded-md text-xs font-semibold transition-colors ${
                      inStreak
                        ? 'bg-amber-400 text-slate-950 ring-2 ring-amber-300 font-bold'
                        : isHead
                        ? 'bg-sky-500/20 text-sky-200 border border-sky-500/35'
                        : 'bg-slate-800/80 text-slate-400 border border-slate-700/60'
                    }`}
                  >
                    {isHead ? 'ش' : 'خ'}
                  </span>
                );
              })}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-sky-500/20 border border-sky-500/40 text-sky-200 text-[10px]">
                ش
              </span>
              شیر
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-slate-800 border border-slate-700 text-slate-400 text-[10px]">
                خ
              </span>
              خط
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-amber-400 text-slate-950 font-bold text-[10px]">
                ش
              </span>
              الگوی {formatFaNumber(streakLength)} شیر پشت‌سرهم
            </span>
          </div>
        </div>
      </section>

      <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-3.5 text-sm text-slate-100 leading-relaxed">
        <strong className="text-sky-300">برداشت این بخش: </strong>
        یک اتفاق وقتی نادر به نظر می‌رسد که فقط همان لحظه را ببینیم؛ هرچه فرصت‌های شروع بیشتری بسازیم، همان اتفاق نادر آرام‌آرام عادی می‌شود.
      </div>

      <LearnMore title="نگاه دقیق‌تر: فرق شانس ۱ در ۳۲ با ۶۰ پرتاب پیاپی چیست؟">
        <p>
          در ۵ پرتابِ جداگانه فقط یک حالت از ۳۲ حالت (<span dir="ltr" className="font-mono text-sky-300">HHHHH</span>) برنده است، یعنی احتمال <span dir="ltr" className="font-mono">1/32 ≈ 3.1%</span>.
        </p>
        <p>
          اما وقتی <strong className="text-slate-50">{formatFaNumber(tossCount)}</strong> بار سکه می‌اندازید، به جای یک شانس،{' '}
          <strong className="text-slate-50">{formatFaNumber(experiment.summary.possibleWindows)} پنجره ۵تایی پی‌درپی</strong> درست می‌کنید (از پرتاب ۱ تا ۵، بعد ۲ تا ۶، بعد ۳ تا ۷ و الی آخر). دقیقاً به همین دلیل احتمال دیدن آن الگو در {formatFaNumber(tossCount)} پرتاب به{' '}
          <strong className="text-sky-300">{formatPercentFa(experiment.summary.exactSequenceProbability, 1)}</strong> می‌رسد.
        </p>
      </LearnMore>
    </article>
  );
};
