import React, { useMemo } from 'react';
import { ArrowUpLeft } from 'lucide-react';
import type { SceneComponentProps } from '../../../experience/types';
import { STORY_BEAT } from '../../../experience/storyFlow';
import {
  computeDisjointDecimalMissMetrics,
  formatStrictNonZeroMissFa,
  formatStrictSubCertainHitFa,
} from '../../../lib/infinityLab';
import { formatFaNumber } from '../../../lib/persianFormat';
import {
  ExperimentBox,
  StoryScene,
  type ChoiceOption,
} from '../../stage';

type InfiniteModelGuess = 'prob-one-in-uniform' | 'every-infinite-sequence' | 'stays-missing';

interface Ch4InfiniteSecretState {
  patternLength: number;
  scaleIndex: number;
  guess: InfiniteModelGuess | null;
  beat: number;
}

const LENGTH_SCALE_OPTIONS = [10, 100, 1_000, 25_000, 250_000, 10_000_000] as const;

const PATTERN_EXAMPLES: Record<number, string> = {
  1: '7',
  2: '72',
  3: '123',
  4: '0000',
  5: '12345',
};

const GUESS_OPTIONS: readonly ChoiceOption<InfiniteModelGuess>[] = [
  {
    id: 'prob-one-in-uniform',
    label: 'در مدلِ تصادفیِ مستقل و یکنواخت، هر الگوی محدود با احتمالِ ۱ ظاهر می‌شود',
  },
  {
    id: 'every-infinite-sequence',
    label: 'هر دنبالهٔ بی‌نهایتی — حتی دنباله‌های تکراری — همه الگوها را دارد',
  },
  {
    id: 'stays-missing',
    label: 'الگوهای ۵رقمی در بی‌نهایت هم شانس کوچکی دارند',
  },
];

const Ch4HiddenInfiniteSecretScene: React.FC<SceneComponentProps<Ch4InfiniteSecretState>> = ({
  sceneMeta,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
  reducedMotion,
}) => {
  const patternLength = Math.max(1, Math.min(5, sceneState?.patternLength ?? 3));
  const scaleIndex = Math.max(
    0,
    Math.min(LENGTH_SCALE_OPTIONS.length - 1, sceneState?.scaleIndex ?? 1)
  );
  const guess = sceneState?.guess ?? null;
  const beat = sceneState?.beat ?? STORY_BEAT.PREDICT;

  const examinedDigits = LENGTH_SCALE_OPTIONS[scaleIndex] ?? 100;
  const summary = useMemo(
    () => computeDisjointDecimalMissMetrics(patternLength, examinedDigits),
    [patternLength, examinedDigits]
  );

  const hitText = useMemo(
    () => formatStrictSubCertainHitFa(summary.metrics, 2),
    [summary.metrics]
  );
  const missFormatted = useMemo(
    () => formatStrictNonZeroMissFa(summary.metrics),
    [summary.metrics]
  );

  const missWidthPct = summary.metrics.underflowedToZero
    ? 0.8
    : Math.max(0.8, Math.min(99, summary.metrics.probFailAll * 100));

  const goScale = (idx: number) => {
    const safeIdx = Math.max(0, Math.min(LENGTH_SCALE_OPTIONS.length - 1, idx));
    const reachedDeep = safeIdx >= 3;
    if (reachedDeep) markCompleted();
    setSceneState({
      patternLength,
      scaleIndex: safeIdx,
      guess: guess ?? 'prob-one-in-uniform',
      beat: reachedDeep ? Math.max(beat, STORY_BEAT.DISCOVERY) : Math.max(beat, STORY_BEAT.EXPERIMENT),
    });
  };

  const visual = (
    <div className="space-y-4 rounded-xl border border-slate-800/85 bg-[#070A12] p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs sm:text-sm">
        <span className="text-[#C7CDD8]">
          طول دنباله:{' '}
          <strong data-testid="ch4-secret-n" className="text-[#F4F1EA] tabular-nums">
            {formatFaNumber(examinedDigits)} رقم
          </strong>
        </span>
        <span className="text-xs text-[#939CAD]">
          نمونه {formatFaNumber(patternLength)}رقمی:{' '}
          <span dir="ltr" className="font-mono font-bold text-amber-300">
            {PATTERN_EXAMPLES[patternLength]}
          </span>{' '}
          ({formatFaNumber(summary.independentBlocks)} بستهٔ غیرهم‌پوشان)
        </span>
      </div>

      {/* Honest hit / miss balance */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-emerald-300 font-medium tabular-nums">
            دست‌کم یک بار دیدن: {hitText}
          </span>
          <span
            data-testid="ch4-secret-miss"
            className="text-rose-300 font-medium tabular-nums"
          >
            شانسِ هنوز ندیدن: {missFormatted.faLabel}
          </span>
        </div>

        <div className="h-6 w-full rounded-full bg-slate-900 border border-slate-800 overflow-hidden flex items-stretch">
          <div
            className={`h-full bg-emerald-400 ${
              reducedMotion ? '' : 'transition-[width] duration-400 ease-out'
            }`}
            style={{ width: `calc(${100 - missWidthPct}% - 3px)` }}
          />
          <div
            className="flex-1 min-w-[3px] bg-rose-400/90"
            title="در هر طول محدود، احتمالِ ندیدن کوچک می‌شود اما صفر نیست"
          />
        </div>
      </div>

      {/* Clear 3-way model comparison */}
      <div className="border-t border-slate-800/75 pt-3.5 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs leading-relaxed">
        <div className="space-y-1">
          <p className="font-semibold text-[#C7CDD8]">۱. هر دنبالهٔ بی‌نهایت</p>
          <p dir="ltr" className="font-mono text-[#939CAD]">
            01010101...
          </p>
          <p className="text-[#939CAD]">بی‌نهایت است، اما الگوهایی مثل 7 یا 11 ندارد.</p>
        </div>
        <div className="space-y-1 sm:border-r sm:border-slate-800/75 sm:pr-3">
          <p className="font-semibold text-amber-300">۲. مدلِ تصادفیِ یکنواختِ بی‌نهایت</p>
          <p dir="ltr" className="font-mono text-[#C7CDD8]">
            i.i.d. 0–9 → ∞
          </p>
          <p className="text-[#C7CDD8]">در این مدلِ خاص، هر الگوی محدود با احتمالِ ۱ ظاهر می‌شود.</p>
        </div>
        <div className="space-y-1 sm:border-r sm:border-slate-800/75 sm:pr-3">
          <p className="font-semibold text-sky-300">۳. عدد π (بعداً بررسی می‌کنیم)</p>
          <p dir="ltr" className="font-mono text-[#939CAD]">
            3.14159265...
          </p>
          <p className="text-[#939CAD]">تصادفی نیست؛ اینکه همه الگوها را دارد یا نه هنوز ثابت نشده.</p>
        </div>
      </div>
    </div>
  );

  const controls = (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-[#939CAD]">طول الگو:</span>
        {[1, 2, 3, 4, 5].map((k) => {
          const active = patternLength === k;
          return (
            <button
              key={k}
              type="button"
              aria-pressed={active}
              onClick={() =>
                setSceneState({
                  patternLength: k,
                  scaleIndex,
                  guess: guess ?? 'prob-one-in-uniform',
                  beat: Math.max(beat, STORY_BEAT.EXPERIMENT),
                })
              }
              className={`rounded-lg border px-3 py-2 text-xs sm:text-sm tabular-nums transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                active
                  ? 'border-amber-400 bg-amber-400/18 text-amber-200 font-bold'
                  : 'border-slate-700 bg-[#070A12] text-[#C7CDD8] hover:border-slate-500'
              }`}
            >
              {formatFaNumber(k)} رقم
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {LENGTH_SCALE_OPTIONS.map((n, idx) => {
          const active = idx === scaleIndex;
          return (
            <button
              key={n}
              type="button"
              aria-pressed={active}
              onClick={() => goScale(idx)}
              className={`rounded-lg border px-3 py-2 text-xs tabular-nums transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                active
                  ? 'border-sky-400 bg-sky-500/18 text-[#F4F1EA] font-semibold'
                  : 'border-slate-700 bg-[#070A12] text-[#C7CDD8] hover:border-slate-500'
              }`}
            >
              {formatFaNumber(n)}
            </button>
          );
        })}

        {scaleIndex < LENGTH_SCALE_OPTIONS.length - 1 && (
          <button
            type="button"
            onClick={() => goScale(scaleIndex + 1)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-400 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-950 hover:bg-sky-300 transition-colors min-h-[44px]"
          >
            <span>افزایش طول</span>
            <ArrowUpLeft className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <StoryScene
      eyebrow="فصل ۴ · گامِ بی‌نهایت"
      question="اگر این دنباله یک مدلِ تصادفیِ یکنواخت باشد و هیچ‌وقت تمام نشود، آیا همه الگوهای محدود در آن ظاهر می‌شوند؟"
      lead="در بخش‌های محدود، هرچقدر جلو می‌رفتیم همیشه جای کوچکِ «پیدا نشدن» باقی می‌ماند. حالا ببین وقتی طول دنبالهٔ تصادفی از ده‌ها هزار به میلیون و بی‌نهایت می‌رود چه اتفاقی می‌افتد."
      beat={beat}
      onBeatChange={(nextBeat) =>
        setSceneState((prev) => ({
          patternLength: prev?.patternLength ?? 3,
          scaleIndex: prev?.scaleIndex ?? 1,
          guess: prev?.guess ?? null,
          beat: nextBeat,
        }))
      }
      prediction={{
        heading: 'وقتی دنبالهٔ تصادفیِ یکنواخت هیچ‌وقت تمام نشود، کدام جمله دقیق است؟',
        options: GUESS_OPTIONS,
        selectedId: guess,
        advanceOnSelect: false,
        onSelect: (picked) =>
          setSceneState({
            patternLength,
            scaleIndex,
            guess: picked,
            beat: Math.max(beat, STORY_BEAT.EXPERIMENT),
          }),
        columns: 1,
      }}
      experimentHeading={null}
      experiment={
        <ExperimentBox
          goal="تماشا کن شانسِ ندیدن در مدل تصادفیِ یکنواخت چطور آب می‌رود"
          prompt="این محاسبه برای بلوک‌های مستقل غیرهم‌پوشان در مدل تصادفی یکنواخت ۰ تا ۹ انجام می‌شود."
          visual={visual}
          controls={controls}
          result={
            scaleIndex >= 3 ? (
              <span>
                در <span className="tabular-nums">{formatFaNumber(examinedDigits)}</span> رقم، شانسِ
                ندیدنِ این الگوی {formatFaNumber(patternLength)}رقمی به‌سرعت به سمت صفر رفت — اما در
                هر طولِ محدود هنوز بزرگ‌تر از صفر می‌ماند و فقط در مدلِ بی‌نهایت به احتمالِ ۱
                می‌رسد.
              </span>
            ) : (
              <span>
                طول دنباله را چند پله جلو ببر تا ببینی جایگاه‌های پنهان شدن برای الگو چطور از بین
                می‌روند.
              </span>
            )
          }
          resultTone={scaleIndex >= 3 ? 'discovery' : 'active'}
        />
      }
      result={null}
      discoveryTitle="ویژگیِ مدل تصادفیِ یکنواخت و مستقل"
      discoveryTone="discovery"
      discovery={
        <p>
          در یک دنبالهٔ بی‌نهایت که هر رقمش به‌طور مستقل و با شانس برابر از{' '}
          <span dir="ltr" className="font-mono text-[#F4F1EA]">0–9</span> انتخاب شود، هر الگوی محدودِ
          مشخص سرانجام با <strong className="text-[#F4F1EA]">احتمالِ ۱</strong> ظاهر می‌شود. یادت
          باشد این حرف دربارهٔ این مدل تصادفیِ یکنواخت است — نه هر دنبالهٔ بی‌نهایت دلخواه و هنوز
          نه دربارهٔ عدد <span dir="ltr" className="font-mono">π</span>.
        </p>
      }
      onContinue={() => {
        markCompleted();
        goNext();
      }}
      continueLabel={sceneMeta.continueLabel ?? 'یک پرسش ظریف درباره احتمال یک'}
      reducedMotion={reducedMotion}
      testId="scene-ch4-hidden-infinite-secret"
    />
  );
};

export default Ch4HiddenInfiniteSecretScene;
