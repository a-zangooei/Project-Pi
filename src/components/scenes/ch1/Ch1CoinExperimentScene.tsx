import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { createPrng } from '../../../lib/prng';
import { formatFaNumber } from '../../../lib/persianFormat';
import type { SceneComponentProps } from '../../../experience/types';
import {
  InstructionHint,
  NarrativeText,
  SceneTitle,
} from '../../stage/NarrativeBlock';
import { ProgressiveReveal } from '../../stage/ProgressiveReveal';
import {
  DiscoveryHighlight,
  PressHoldOrTapButton,
  RepeatActionButton,
  SceneContinue,
} from '../../stage/InteractionPrimitives';

interface Ch1ExperimentState {
  manualRun: number;
  flips: Array<'H' | 'T'>;
}

const Ch1CoinExperimentScene: React.FC<SceneComponentProps<Ch1ExperimentState>> = ({
  sceneMeta,
  experiment,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
  reducedMotion,
}) => {
  const manualRun = sceneState?.manualRun ?? 1;
  const flips = sceneState?.flips ?? [];
  const [isSpinning, setIsSpinning] = useState(false);
  const spinTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (spinTimerRef.current !== null) {
        window.clearTimeout(spinTimerRef.current);
      }
    };
  }, []);

  const deterministicFlipStream = useMemo(() => {
    const rng = createPrng(experiment.seed, `interactive-coin:run=${manualRun}`);
    const out: Array<'H' | 'T'> = [];
    for (let i = 0; i < 300; i++) {
      out.push(rng.nextInt(2) === 0 ? 'H' : 'T');
    }
    return out;
  }, [experiment.seed, manualRun]);

  // Compute current consecutive heads streak & winning indices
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

  const reachedFlipLimit = flips.length >= deterministicFlipStream.length;

  const triggerSpinEffect = () => {
    if (reducedMotion) return;
    if (spinTimerRef.current !== null) {
      window.clearTimeout(spinTimerRef.current);
    }
    setIsSpinning(true);
    spinTimerRef.current = window.setTimeout(() => {
      setIsSpinning(false);
      spinTimerRef.current = null;
    }, 380);
  };

  const handleFlipOnce = () => {
    if (reachedFlipLimit) return;
    markCompleted();
    triggerSpinEffect();
    setSceneState((prev) => {
      const prevFlips = prev?.flips ?? [];
      const nextIdx = prevFlips.length;
      if (nextIdx >= deterministicFlipStream.length) {
        return { manualRun: prev?.manualRun ?? 1, flips: prevFlips };
      }
      return {
        manualRun: prev?.manualRun ?? 1,
        flips: [...prevFlips, deterministicFlipStream[nextIdx]],
      };
    });
  };

  const handleFlipTen = () => {
    if (reachedFlipLimit) return;
    markCompleted();
    triggerSpinEffect();
    setSceneState((prev) => {
      const prevFlips = prev?.flips ?? [];
      if (prevFlips.length >= deterministicFlipStream.length) {
        return { manualRun: prev?.manualRun ?? 1, flips: prevFlips };
      }
      const nextSlice = deterministicFlipStream.slice(
        prevFlips.length,
        prevFlips.length + 10
      );
      return {
        manualRun: prev?.manualRun ?? 1,
        flips: [...prevFlips, ...nextSlice],
      };
    });
  };

  const handleResetCoin = () => {
    setSceneState((prev) => ({
      manualRun: (prev?.manualRun ?? 1) + 1,
      flips: [],
    }));
  };

  const lastFlip = flips.length > 0 ? flips[flips.length - 1] : null;
  const prevFlip = flips.length > 1 ? flips[flips.length - 2] : null;
  const streakJustBroke = lastFlip === 'T' && prevFlip === 'H';
  const showObservation = totalWinsFound > 0 || flips.length >= 10;

  return (
    <article className="space-y-7">
      <header className="space-y-3">
        <SceneTitle eyebrow="بخش ۲ · آزمایش دست‌اول">
          سکه را پرتاب کن و مراقب زنجیره شیرها باش
        </SceneTitle>
        <NarrativeText>
          هر بار که «شیر» می‌آید یک قدم جلو می‌روی؛ اما کافی است یک «خط» وسط راه بیفتد تا شمارنده دوباره از صفر شروع کند.
        </NarrativeText>
      </header>

      {/* Focal Coin & Streak Stage */}
      <section
        aria-label="صحنه پرتاب سکه"
        className="rounded-2xl stage-well p-4 sm:p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <button
              type="button"
              disabled={reachedFlipLimit}
              onClick={handleFlipOnce}
              aria-label="پرتاب یک بار سکه"
              className="group relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-full disabled:opacity-55 disabled:cursor-not-allowed"
            >
              <div
                className={`h-24 w-24 sm:h-28 sm:w-28 rounded-full flex flex-col items-center justify-center border-4 transition-colors select-none ${
                  isSpinning ? 'animate-coin-spin' : ''
                } ${
                  lastFlip === 'T'
                    ? 'border-slate-500 bg-slate-800/90 text-[#C7CDD8]'
                    : 'border-amber-400 bg-amber-400/18 text-amber-200'
                }`}
              >
                <span className="text-2xl sm:text-3xl font-bold">
                  {lastFlip === null ? 'سکه' : lastFlip === 'H' ? 'شیر' : 'خط'}
                </span>
                <span className="text-xs text-[#C7CDD8] mt-0.5 tabular-nums">
                  {lastFlip === null ? 'بزن تا بیفتد' : `پرتاب ${formatFaNumber(flips.length)}`}
                </span>
              </div>
            </button>

            <div className="space-y-2">
              <div className="text-xs sm:text-sm text-[#C7CDD8]">
                زنجیره شیرِ فعلی:{' '}
                <strong
                  className={
                    currentStreak >= 5 ? 'text-amber-300' : 'text-sky-300'
                  }
                >
                  {formatFaNumber(currentStreak)} از ۵
                </strong>
              </div>
              <div
                className="flex items-center gap-1.5"
                aria-label="پیشرفت ۵ شیر پیاپی"
              >
                {[1, 2, 3, 4, 5].map((slot) => {
                  const filled = slot <= Math.min(5, currentStreak);
                  return (
                    <div
                      key={slot}
                      className={`h-9 w-9 rounded-lg border flex items-center justify-center text-xs font-bold transition-all ${
                        filled
                          ? 'border-amber-400 bg-amber-400 text-slate-950 scale-105'
                          : 'border-slate-700 bg-[#111726] text-slate-500'
                      }`}
                    >
                      {filled ? 'ش' : formatFaNumber(slot)}
                    </div>
                  );
                })}
              </div>
              {streakJustBroke && (
                <p className="text-xs text-rose-300 animate-soft-reveal">
                  یک «خط» وسط راه آمد و زنجیره صفر شد!
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              disabled={reachedFlipLimit}
              onClick={handleFlipOnce}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-amber-300 transition-colors min-h-[46px] disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              <span>پرتاب سکه</span>
            </button>

            <PressHoldOrTapButton
              label="۱۰ پرتاب پیاپی"
              holdingLabel="در حال پرتاب..."
              holdDurationMs={380}
              reducedMotion={reducedMotion}
              disabled={reachedFlipLimit}
              onTrigger={handleFlipTen}
            />

            {flips.length > 0 && (
              <RepeatActionButton label="سکه تازه" onClick={handleResetCoin} />
            )}
          </div>
        </div>

        {reachedFlipLimit && (
          <p
            role="status"
            data-testid="coin-limit-note"
            className="rounded-xl border border-amber-400/35 bg-amber-400/10 px-3.5 py-2.5 text-xs text-amber-200 leading-relaxed"
          >
            به سقف {formatFaNumber(deterministicFlipStream.length)} پرتابِ این سکه رسیدی. برای ادامه «سکه تازه» بزن یا به نمای ۴۰ آزمایش هم‌زمان برو.
          </p>
        )}

        {/* Visual Flip Trail */}
        <div className="space-y-2.5 border-t border-slate-800/70 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#C7CDD8] tabular-nums">
              مسیر پرتاب‌های تو ({formatFaNumber(flips.length)} پرتاب · سکه شماره {formatFaNumber(manualRun)}):
            </span>
            {totalWinsFound > 0 ? (
              <span className="inline-flex items-center gap-1.5 text-amber-300 font-semibold">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {formatFaNumber(totalWinsFound)} بار ۵ شیرِ پشت‌سرهم آمد!
                </span>
              </span>
            ) : flips.length >= 5 ? (
              <span className="text-[#939CAD]">
                هنوز ۵ شیرِ پیاپی نیامده — ادامه بده!
              </span>
            ) : null}
          </div>

          {flips.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-800 bg-[#0A0E17] p-4 text-center">
              <InstructionHint>
                روی سکه یا دکمه «پرتاب سکه» بزن تا اولین نتیجه‌ها را ببینی.
              </InstructionHint>
            </div>
          ) : (
            <div
              dir="ltr"
              data-testid="coin-toss-grid"
              className="rounded-xl bg-[#0A0E17] border border-slate-800/80 p-3 flex flex-wrap gap-1.5 max-h-56 overflow-y-auto"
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
                        ? 'bg-sky-500/18 text-sky-200 border border-sky-400/35'
                        : 'bg-slate-800/80 text-[#939CAD] border border-slate-700/60'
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

      <ProgressiveReveal show={showObservation} reducedMotion={reducedMotion}>
        <DiscoveryHighlight
          tone={totalWinsFound > 0 ? 'discovery' : 'active'}
          title={
            totalWinsFound > 0
              ? 'خودت پیدایش کردی!'
              : 'می‌بینی چقدر زود زنجیره می‌شکند؟'
          }
        >
          <p>
            {totalWinsFound > 0
              ? `در همین ${formatFaNumber(flips.length)} پرتاب، سکه دقیقاً ${formatFaNumber(
                  totalWinsFound
                )} بار ۵ «شیر» پشت‌سرهم ساخت. یک اتفاقِ به‌ظاهر نادر، وقتی زمان کافی بدهی رخ می‌دهد.`
              : `تا اینجا ${formatFaNumber(
                  flips.length
                )} بار سکه را انداختی و هنوز به ۵ تا نرسیده است. حالا اگر به‌جای ۱۰ یا ۲۰ پرتاب، طول رشته را خیلی بیشتر کنیم چطور؟`}
          </p>
        </DiscoveryHighlight>
      </ProgressiveReveal>

      <SceneContinue
        label={sceneMeta.continueLabel ?? 'حالا ده‌ها آزمایش را با هم ببینیم'}
        variant={showObservation ? 'primary' : 'subtle'}
        promptText={
          <span>
            بیایید همین آزمایش را هم‌زمان روی{' '}
            <strong className="text-sky-300">۴۰ گروه پرتاب</strong> ببینیم و طولش را بالا ببریم.
          </span>
        }
        onContinue={() => {
          markCompleted();
          goNext();
        }}
      />
    </article>
  );
};

export default Ch1CoinExperimentScene;
