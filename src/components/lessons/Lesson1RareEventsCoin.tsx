import React, { useMemo, useState } from 'react';
import { RotateCcw, Sparkles, CheckCircle2 } from 'lucide-react';
import { createPrng } from '../../lib/prng';
import { runCoinTossExperiment } from '../../lib/coinToss';
import { formatFaNumber, formatPercentFa, formatScientificProbability } from '../../lib/persianFormat';
import { LearnMore } from '../LearnMore';

interface Lesson1RareEventsCoinProps {
  seed: string;
  onCompleteStep: () => void;
}

type CoinGuess = 'fast' | 'many' | 'impossible';

export const Lesson1RareEventsCoin: React.FC<Lesson1RareEventsCoinProps> = ({
  seed,
  onCompleteStep,
}) => {
  const [guess, setGuess] = useState<CoinGuess | null>(null);
  // Hand-flipped coin stream seeded deterministically by round + step
  const [manualRun, setManualRun] = useState<number>(1);
  const [flips, setFlips] = useState<Array<'H' | 'T'>>([]);
  const [isSpinning, setIsSpinning] = useState<boolean>(false);

  // Batch comparison explorer (unlocked seamlessly as user interacts or clicks batch)
  const [batchLength, setBatchLength] = useState<number>(60);
  const [batchRun, setBatchRun] = useState<number>(1);
  const [hasTriedBatch, setHasTriedBatch] = useState<boolean>(false);

  const deterministicFlipStream = useMemo(() => {
    const rng = createPrng(seed, `interactive-coin:run=${manualRun}`);
    const out: Array<'H' | 'T'> = [];
    for (let i = 0; i < 300; i++) {
      out.push(rng.nextInt(2) === 0 ? 'H' : 'T');
    }
    return out;
  }, [seed, manualRun]);

  const batchExperiment = useMemo(
    () =>
      runCoinTossExperiment({
        seed,
        streakLength: 5,
        tossCount: batchLength,
        numTrials: 40,
        runNumber: batchRun,
      }),
    [seed, batchLength, batchRun]
  );

  // Compute current consecutive heads streak & total 5-head wins in manual trail
  let currentStreak = 0;
  for (let i = flips.length - 1; i >= 0; i--) {
    if (flips[i] === 'H') currentStreak += 1;
    else break;
  }

  const winningIndices = new Set<number>();
  let totalWinsFound = 0;
  for (let i = 0; i <= flips.length - 5; i++) {
    if (
      flips[i] === 'H' &&
      flips[i + 1] === 'H' &&
      flips[i + 2] === 'H' &&
      flips[i + 3] === 'H' &&
      flips[i + 4] === 'H'
    ) {
      totalWinsFound += 1;
      for (let j = 0; j < 5; j++) winningIndices.add(i + j);
    }
  }

  const triggerSpinEffect = () => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;
    setIsSpinning(true);
    window.setTimeout(() => setIsSpinning(false), 420);
  };

  const handleFlipOnce = () => {
    onCompleteStep();
    triggerSpinEffect();
    setFlips((prev) => {
      const nextIdx = prev.length;
      if (nextIdx >= deterministicFlipStream.length) return prev;
      return [...prev, deterministicFlipStream[nextIdx]];
    });
  };

  const handleFlipTen = () => {
    onCompleteStep();
    triggerSpinEffect();
    setFlips((prev) => {
      const nextSlice = deterministicFlipStream.slice(prev.length, prev.length + 10);
      return [...prev, ...nextSlice];
    });
  };

  const handleResetCoin = () => {
    setFlips([]);
    setManualRun((r) => r + 1);
  };

  const lastFlip = flips.length > 0 ? flips[flips.length - 1] : null;
  const streakWinActive = currentStreak >= 5 || totalWinsFound > 0;

  return (
    <article className="space-y-7">
      <header className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-50 leading-snug text-balance">
          چالش سکه: می‌توانی ۵ بار پشت‌سرهم «شیر» بیاوری؟
        </h1>
        <p className="text-base text-slate-200 leading-relaxed">
          با یک سکه سالم بازی می‌کنیم. هدف ساده است: پنج تا «شیر» دقیقاً پشت هم ردیف شوند.
        </p>
      </header>

      {/* Step 1: Prediction BEFORE flipping */}
      <section
        aria-label="حدس پیش از پرتاب سکه"
        className="rounded-2xl border border-slate-800 bg-[#10182B] p-4 sm:p-5 space-y-3"
      >
        <div className="text-sm font-semibold text-slate-100">
          قبل از شروع پرتاب‌ها حدس بزن: ۵ شیرِ پشت‌سرهم چطور اتفاق می‌افتد؟
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {[
            { id: 'fast' as const, label: 'احتمالاً با همین ۵–۱۰ پرتاب می‌آید' },
            { id: 'many' as const, label: 'شانسش کم است، ولی با تلاش زیاد می‌آید' },
            { id: 'impossible' as const, label: 'تقریباً غیرممکن است' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              aria-pressed={guess === opt.id}
              onClick={() => {
                setGuess(opt.id);
                onCompleteStep();
              }}
              className={`rounded-xl border px-3.5 py-2.5 text-right text-xs sm:text-sm font-medium transition-colors min-h-[44px] ${
                guess === opt.id
                  ? 'border-sky-400 bg-sky-500/15 text-white'
                  : 'border-slate-700 bg-[#0B1120] text-slate-200 hover:border-slate-500'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        {guess && (
          <p className="text-xs sm:text-sm text-sky-200 animate-soft-reveal">
            {guess === 'fast'
              ? 'جالب است! سکه را پایین بینداز و ببین در عمل چقدر طول می‌کشد.'
              : guess === 'many'
              ? 'حس دقیقی داری — خودت با پرتاب سکه آن را امتحان کن.'
              : 'بیایید سکه را دستمان بگیریم و ببینیم واقعاً غیرممکن است یا فقط کمی صبر می‌خواهد.'}
          </p>
        )}
      </section>

      {/* Step 2: Playable Visual Coin Stage */}
      <section className="rounded-2xl border border-slate-800 bg-[#080D1A] p-4 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row items-center gap-6 justify-between">
          {/* Interactive Animated SVG Coin */}
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={handleFlipOnce}
              aria-label="پرتاب یک بار سکه"
              className="group relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-full"
            >
              <div
                className={`h-24 w-24 sm:h-28 sm:w-28 rounded-full flex flex-col items-center justify-center border-4 shadow-lg transition-colors select-none ${
                  isSpinning ? 'animate-coin-spin' : ''
                } ${
                  lastFlip === 'T'
                    ? 'border-slate-400 bg-slate-800 text-slate-200'
                    : 'border-amber-400 bg-amber-500/20 text-amber-200'
                }`}
              >
                <span className="text-2xl sm:text-3xl font-bold">
                  {lastFlip === null ? 'سکه' : lastFlip === 'H' ? 'شیر' : 'خط'}
                </span>
                <span className="text-xs text-slate-300 mt-0.5">
                  {lastFlip === null ? 'بزن تا بیفتد' : `پرتاب ${formatFaNumber(flips.length)}`}
                </span>
              </div>
            </button>

            {/* 5-Slot Streak Meter */}
            <div className="space-y-2">
              <div className="text-xs text-slate-300">
                زنجیره شیرِ فعلی:{' '}
                <strong className={currentStreak >= 5 ? 'text-amber-300' : 'text-sky-300'}>
                  {formatFaNumber(currentStreak)} از ۵
                </strong>
              </div>
              <div className="flex items-center gap-1.5" aria-label="پیشرفت ۵ شیر پیاپی">
                {[1, 2, 3, 4, 5].map((slot) => {
                  const filled = slot <= Math.min(5, currentStreak);
                  return (
                    <div
                      key={slot}
                      className={`h-9 w-9 rounded-lg border flex items-center justify-center text-xs font-bold transition-all ${
                        filled
                          ? 'border-amber-400 bg-amber-400 text-slate-950 scale-105'
                          : 'border-slate-700 bg-[#10182B] text-slate-500'
                      }`}
                    >
                      {filled ? 'ش' : formatFaNumber(slot)}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleFlipOnce}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-amber-300 transition-colors min-h-[44px]"
            >
              <span>پرتاب سکه</span>
            </button>
            <button
              type="button"
              onClick={handleFlipTen}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-sky-400/50 bg-sky-500/15 px-4 py-3 text-sm font-medium text-sky-200 hover:bg-sky-500/25 transition-colors min-h-[44px]"
            >
              <span>۱۰ پرتاب پشت‌هم</span>
            </button>
            {flips.length > 0 && (
              <button
                type="button"
                onClick={handleResetCoin}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-transparent px-3.5 py-3 text-xs font-medium text-slate-300 hover:bg-slate-800 transition-colors min-h-[44px]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>سکه جدید</span>
              </button>
            )}
          </div>
        </div>

        {/* Visual Flip History Trail */}
        <div className="space-y-2 border-t border-slate-800/80 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-300">
              مسیر پرتاب‌های تو ({formatFaNumber(flips.length)} پرتاب):
            </span>
            {totalWinsFound > 0 ? (
              <span className="inline-flex items-center gap-1.5 text-amber-300 font-semibold">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {formatFaNumber(totalWinsFound)} بار ۵ شیرِ پشت‌سرهم آمد!
                </span>
              </span>
            ) : flips.length >= 5 ? (
              <span className="text-slate-400">
                هنوز ۵ شیرِ پیاپی نیامده — ادامه بده!
              </span>
            ) : null}
          </div>

          {flips.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-800 bg-[#0D1528] p-4 text-center text-xs sm:text-sm text-slate-400">
              روی سکه یا دکمه «پرتاب سکه» بزن تا اولین نتیجه‌ها را ببینی.
            </div>
          ) : (
            <div
              dir="ltr"
              data-testid="coin-toss-grid"
              className="rounded-xl border border-slate-800 bg-[#0D1528] p-3 flex flex-wrap gap-1.5"
            >
              {flips.map((flip, idx) => {
                const isHead = flip === 'H';
                const inWin = winningIndices.has(idx);
                return (
                  <span
                    key={idx}
                    title={`پرتاب ${idx + 1}: ${isHead ? 'شیر' : 'خط'}`}
                    className={`inline-flex h-7 w-7 items-center justify-center rounded-md text-xs font-semibold ${
                      inWin
                        ? 'bg-amber-400 text-slate-950 ring-2 ring-amber-300 font-bold'
                        : isHead
                        ? 'bg-sky-500/20 text-sky-200 border border-sky-500/35'
                        : 'bg-slate-800 text-slate-400 border border-slate-700/60'
                    }`}
                  >
                    {isHead ? 'ش' : 'خ'}
                  </span>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Step 3: Side-by-side Batch Discovery (Stop at 5 vs Keep Going) */}
      <section className="rounded-2xl border border-slate-800 bg-[#10182B] p-4 sm:p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-base sm:text-lg font-bold text-slate-50">
            ببین وقتی ده‌ها گروه پرتاب می‌کنیم چه فرق بزرگی می‌افتد
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            اگر فقط ۵ پرتاب انجام دهی و دست بکشی، در بیشتر آزمایش‌ها شکست می‌خوری. اما طول رشته پرتاب را طولانی‌تر کن تا خودت تفاوت را ببینی:
          </p>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs sm:text-sm">
            <label htmlFor="coin-batch-slider" className="font-medium text-slate-100">
              طول هر سری آزمایش:
            </label>
            <span className="font-bold text-sky-300 tabular-nums">
              {formatFaNumber(batchLength)} پرتاب
            </span>
          </div>
          <input
            id="coin-batch-slider"
            type="range"
            dir="ltr"
            min={5}
            max={150}
            step={5}
            value={batchLength}
            onChange={(e) => {
              setBatchLength(Number(e.target.value));
              setHasTriedBatch(true);
              onCompleteStep();
            }}
            className="w-full accent-sky-400 cursor-pointer"
          />
          <div className="flex flex-wrap gap-2 pt-1">
            {[
              { len: 5, label: 'فقط ۵ پرتاب' },
              { len: 30, label: '۳۰ پرتاب' },
              { len: 60, label: '۶۰ پرتاب' },
              { len: 120, label: '۱۲۰ پرتاب' },
            ].map((preset) => (
              <button
                key={preset.len}
                type="button"
                onClick={() => {
                  setBatchLength(preset.len);
                  setHasTriedBatch(true);
                  onCompleteStep();
                }}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium min-h-[36px] transition-colors ${
                  batchLength === preset.len
                    ? 'border-sky-400 bg-sky-500/20 text-white'
                    : 'border-slate-700 bg-[#0B1120] text-slate-300 hover:border-slate-500'
                }`}
              >
                {preset.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setBatchRun((r) => r + 1);
                setHasTriedBatch(true);
                onCompleteStep();
              }}
              className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-500/25 min-h-[36px]"
            >
              اجرای ۴۰ آزمایش تازه
            </button>
          </div>
        </div>

        {/* Visual 40-experiment board (40 tiny dots / pills of success or miss) */}
        <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <span className="text-slate-200">
              نتیجه ۴۰ آزمایشِ {formatFaNumber(batchLength)} پرتابی (نوبت {formatFaNumber(batchRun)}):
            </span>
            <strong className="text-emerald-300 tabular-nums">
              در {formatFaNumber(batchExperiment.successCount)} آزمایش ۵ شیر پیاپی آمد (
              {formatPercentFa(batchExperiment.observedFrequency, 0)})
            </strong>
          </div>

          <div className="h-3 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-emerald-400 transition-all duration-300"
              style={{ width: `${Math.round(batchExperiment.observedFrequency * 100)}%` }}
            />
          </div>

          <p className="text-xs text-slate-300 leading-relaxed">
            {batchLength === 5
              ? 'وقتی هر آزمایش فقط ۵ پرتاب دارد، ۵ شیر پیاپی واقعاً کمیاب است — حدود ۱ بار در هر ۳۲ آزمایش.'
              : `وقتی طول آزمایش را به ${formatFaNumber(batchLength)} پرتاب می‌رسانی، ${formatFaNumber(
                  batchExperiment.summary.possibleWindows
                )} فرصتِ پنج‌تایی کنار هم قرار می‌گیرند و همان اتفاق نادر دیگر اصلاً غیرمنتظره نیست.`}
          </p>
        </div>

        {(streakWinActive || hasTriedBatch) && (
          <div className="animate-soft-reveal rounded-xl border border-sky-500/30 bg-sky-500/10 p-4 flex items-start gap-2.5 text-sm text-slate-100 leading-relaxed">
            <CheckCircle2 className="h-5 w-5 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
            <p>
              <strong>نکته کلیدی این آزمایش:</strong> «نادر بودن» یعنی شانسِ یک بارش کم است؛ «غیرممکن بودن» یعنی هیچ‌وقت رخ نمی‌دهد. سکه فقط با گرفتن فرصت‌های بیشتر، خودش این مرز را جابه‌جا کرد.
            </p>
          </div>
        )}
      </section>

      {/* Optional Mathematical Deeper Layer */}
      <LearnMore title="پشت صحنه ریاضی: عددهای دقیق چطور به دست می‌آیند؟">
        <p>
          در ۵ پرتاب دقیق، تنها یک حالت از ۳۲ حالت ممکن (<span dir="ltr" className="font-mono text-sky-300">HHHHH</span>) پنج شیر پیاپی می‌سازد، بنابراین احتمال یک پنجره تکی برابر{' '}
          <strong className="text-slate-100">{formatScientificProbability(batchExperiment.summary.exactWindowProbability)}</strong> است.
        </p>
        <p>
          وقتی <strong className="text-slate-100">{formatFaNumber(batchLength)}</strong> پرتاب پشت‌سرهم انجام می‌دهیم، از پرتاب ۱ تا {formatFaNumber(batchLength)}، تعداد{' '}
          <strong className="text-slate-100">{formatFaNumber(batchExperiment.summary.possibleWindows)}</strong> پنجره ۵تاییِ لغزان به وجود می‌آید. محاسبه دقیق زنجیره مارکوف برای این طول، احتمال دیدن دست‌کم یک بار ۵ شیر را برابر{' '}
          <strong className="text-sky-300">{formatPercentFa(batchExperiment.summary.exactSequenceProbability, 1)}</strong> می‌دهد.
        </p>
      </LearnMore>
    </article>
  );
};
