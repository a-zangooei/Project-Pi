import React, { useMemo } from 'react';
import { AlertCircle, RefreshCw, RotateCcw } from 'lucide-react';
import type { SceneComponentProps } from '../../../experience/types';
import { STORY_BEAT } from '../../../experience/storyFlow';
import { usePiDigits } from '../../../data/usePiDigits';
import {
  formatStreamNameWithRun,
  generateDeterministicDigitStreamPrefix,
} from '../../../lib/infinityLab';
import {
  buildRepeatingDigitSequence,
  computeDigitFrequencySummary,
} from '../../../lib/investigationLab';
import { formatFaNumber, formatPercentFa } from '../../../lib/persianFormat';
import {
  ExperimentBox,
  StoryScene,
  type ChoiceOption,
} from '../../stage';

type VisualCompareGuess =
  | 'pi-looks-uniform-not-proof'
  | 'pi-looks-periodic'
  | 'balances-prove-normality';

interface Ch5VisualCompareState {
  guess: VisualCompareGuess | null;
  sampleLength: number;
  randomRun: number;
  beat: number;
}

const LENGTH_CHOICES = [1_000, 10_000, 50_000, 100_000] as const;

const GUESS_OPTIONS: readonly ChoiceOption<VisualCompareGuess>[] = [
  {
    id: 'pi-looks-uniform-not-proof',
    label: 'فراوانیِ ارقام π بسیار نزدیک به دنبالهٔ تصادفی یکنواخت است، اما این هنوز اثبات نیست',
  },
  {
    id: 'pi-looks-periodic',
    label: 'فراوانیِ ارقام π شبیه دنبالهٔ تکراری است و چند رقم کاملاً حذف می‌شوند',
  },
  {
    id: 'balances-prove-normality',
    label: 'اگر سهم هر رقم نزدیک به ۱۰٪ باشد، نرمال‌بودنِ π قطعی ثابت می‌شود',
  },
];

const Ch5PiVisualCompareScene: React.FC<SceneComponentProps<Ch5VisualCompareState>> = ({
  sceneMeta,
  experiment,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
  reducedMotion,
}) => {
  const guess = sceneState?.guess ?? null;
  const sampleLength = sceneState?.sampleLength ?? 10_000;
  const randomRun = sceneState?.randomRun ?? 1;
  const beat = sceneState?.beat ?? STORY_BEAT.PREDICT;

  const { digits: loadedPiDigits, totalCount, isLoading, error, retry } = usePiDigits({
    enabled: true,
  });

  const comparison = useMemo(() => {
    if (!loadedPiDigits) return null;
    const effectiveLen = Math.min(sampleLength, loadedPiDigits.length);
    const repeatingDigits = buildRepeatingDigitSequence('142857', effectiveLen);
    const randomDigits = generateDeterministicDigitStreamPrefix({
      seed: experiment.seed,
      streamName: formatStreamNameWithRun('ch5-visual-compare-v1', randomRun),
      length: effectiveLen,
    });
    const piDigits = loadedPiDigits.slice(0, effectiveLen);

    return {
      effectiveLen,
      panels: [
        {
          id: 'repeating' as const,
          title: '۱. دنبالهٔ تکراری (۱۴۲۸۵۷…)',
          accentClass: 'text-rose-300',
          barClass: 'bg-rose-400/80',
          sample: repeatingDigits.slice(0, 30),
          summary: computeDigitFrequencySummary(repeatingDigits),
          caption: '۴ رقم (۰، ۳، ۶، ۹) سهمِ ۰٪ دارند',
        },
        {
          id: 'random' as const,
          title: `۲. دنبالهٔ شبه‌تصادفی یکنواخت (اجرای ${formatFaNumber(randomRun)})`,
          accentClass: 'text-amber-300',
          barClass: 'bg-amber-400/85',
          sample: randomDigits.slice(0, 30),
          summary: computeDigitFrequencySummary(randomDigits),
          caption: 'هر ۱۰ رقم نزدیک به خطِ ۱۰٪',
        },
        {
          id: 'pi' as const,
          title: '۳. ارقام واقعیِ بعد از ممیز عدد π',
          accentClass: 'text-sky-300',
          barClass: 'bg-sky-400/90',
          sample: `3.${piDigits.slice(0, 28)}`,
          summary: computeDigitFrequencySummary(piDigits),
          caption: 'در این بخش محدود نزدیک به ۱۰٪ (نشانهٔ کافی برای نرمال‌بودن نیست)',
        },
      ],
    };
  }, [experiment.seed, loadedPiDigits, randomRun, sampleLength]);

  const updateState = (partial: Partial<Ch5VisualCompareState>, markDone = false) => {
    if (markDone) markCompleted();
    setSceneState({
      guess: partial.guess !== undefined ? partial.guess : guess,
      sampleLength: partial.sampleLength ?? sampleLength,
      randomRun: partial.randomRun ?? randomRun,
      beat: partial.beat ?? beat,
    });
  };

  const visual = (
    <div className="space-y-4">
      {isLoading && !loadedPiDigits && (
        <div
          role="status"
          className="rounded-xl border border-slate-800 bg-[#070A12] p-6 text-center text-sm text-[#C7CDD8]"
        >
          در حال بارگذاری {formatFaNumber(totalCount)} رقم واقعی عدد π برای محاسبهٔ دقیق فراوانی…
        </div>
      )}

      {error && !loadedPiDigits && (
        <div
          role="alert"
          className="rounded-xl border border-rose-400/35 bg-rose-500/10 p-4 flex flex-wrap items-center justify-between gap-3 text-sm text-rose-100"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
            <span>{error}</span>
          </span>
          <button
            type="button"
            onClick={retry}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-400 px-3 py-1.5 text-xs font-semibold text-slate-950 min-h-[40px]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>تلاش دوباره</span>
          </button>
        </div>
      )}

      {comparison && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {comparison.panels.map((panel) => {
              const maxPct = Math.max(
                20,
                ...panel.summary.buckets.map((b) => Math.ceil(b.percentage + 2))
              );

              return (
                <div
                  key={panel.id}
                  data-testid={`ch5-visual-panel-${panel.id}`}
                  className="rounded-xl border border-slate-800 bg-[#070A12] p-4 space-y-3"
                >
                  <div className="space-y-1">
                    <h4 className={`text-sm font-semibold ${panel.accentClass}`}>{panel.title}</h4>
                    <p
                      dir="ltr"
                      className="font-mono text-xs text-[#C7CDD8] tracking-wider rounded-lg stage-well px-2.5 py-1.5 truncate"
                    >
                      {panel.sample}…
                    </p>
                  </div>

                  {/* 0..9 digit frequency distribution bars with 10% benchmark */}
                  <div
                    className="space-y-1.5"
                    aria-label={`نمودار فراوانی ارقام ۰ تا ۹ برای ${panel.title}`}
                  >
                    {panel.summary.buckets.map((bucket) => {
                      const widthPct = Math.min(100, (bucket.percentage / maxPct) * 100);
                      const tenPctMarker = (10 / maxPct) * 100;
                      return (
                        <div
                          key={bucket.digit}
                          className="flex items-center gap-2 text-[11px] tabular-nums"
                        >
                          <span dir="ltr" className="w-3 text-center font-mono text-[#F4F1EA]">
                            {bucket.digit}
                          </span>
                          <div className="relative flex-1 h-3 rounded-sm bg-slate-900 overflow-hidden">
                            <div
                              className={`h-full rounded-sm ${panel.barClass} ${
                                reducedMotion ? '' : 'transition-[width] duration-300'
                              }`}
                              style={{ width: `${widthPct}%` }}
                            />
                            <span
                              aria-hidden="true"
                              title="خط مرجع ۱۰٪"
                              className="absolute top-0 bottom-0 w-px bg-white/45"
                              style={{ left: `${tenPctMarker}%` }}
                            />
                          </div>
                          <span className="w-12 text-left font-mono text-[#939CAD]">
                            {formatPercentFa(bucket.percentage, 1)}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="border-t border-slate-800/75 pt-2 flex items-center justify-between gap-2 text-[11px] text-[#939CAD]">
                    <span>{panel.caption}</span>
                    <span className="tabular-nums">
                      {formatFaNumber(panel.summary.totalDigits)} رقم
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <p className="text-xs text-[#939CAD] text-center leading-relaxed">
            خط عمودی روشن روی میله‌ها نشانهٔ سهم برابرِ <strong className="text-[#F4F1EA]">۱۰٪</strong>{' '}
            است. تعادل تک‌رقمیِ حدود ۱۰٪ شرطِ لازم برای یکنواختی است، اما به‌تنهایی هیچ تضمینی دربارهٔ الگوهای چندرقمی یا نرمال‌بودن π نمی‌دهد (حتی دنبالهٔ تکراریِ{' '}
            <span dir="ltr" className="font-mono text-[#C7CDD8]">01234567890123…</span> هم دقیقاً ۱۰٪ سهم برای هر رقم دارد!).
          </p>
        </>
      )}
    </div>
  );

  const controls = (
    <div className="flex flex-wrap items-center justify-between gap-2.5">
      <div
        role="group"
        aria-label="تعداد ارقام برای مقایسه فراوانی"
        className="flex flex-wrap items-center gap-1.5"
      >
        <span className="text-xs text-[#939CAD] ml-1">تعداد ارقام بررسی‌شده:</span>
        {LENGTH_CHOICES.map((len) => {
          const active = sampleLength === len;
          return (
            <button
              key={len}
              type="button"
              data-testid={`ch5-visual-len-${len}`}
              aria-pressed={active}
              onClick={() =>
                updateState(
                  {
                    sampleLength: len,
                    guess: guess ?? 'pi-looks-uniform-not-proof',
                    beat: Math.max(beat, STORY_BEAT.DISCOVERY),
                  },
                  true
                )
              }
              className={`rounded-lg border px-3 py-1.5 text-xs tabular-nums transition-colors min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                active
                  ? 'border-sky-400/80 bg-sky-500/15 text-[#F4F1EA] font-semibold'
                  : 'border-slate-800 bg-[#070A12] text-[#C7CDD8] hover:border-slate-600'
              }`}
            >
              {formatFaNumber(len)} رقم
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() =>
          updateState(
            {
              randomRun: randomRun + 1,
              guess: guess ?? 'pi-looks-uniform-not-proof',
              beat: Math.max(beat, STORY_BEAT.DISCOVERY),
            },
            true
          )
        }
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#070A12] px-3.5 py-2 text-xs sm:text-sm text-[#F4F1EA] hover:border-amber-400/60 min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
      >
        <RefreshCw className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
        <span>نمونهٔ تصادفی تازه</span>
      </button>
    </div>
  );

  const piSummary = comparison?.panels[2].summary ?? null;

  return (
    <StoryScene
      eyebrow="فصل ۵ · نگاه آماری در برابر اثبات"
      question="آیا π می‌تواند شبیه دنبالهٔ تصادفی باشد؟"
      lead="حالا سه دنیا را کنار هم می‌گذاریم: یک دنبالهٔ تکراری، یک دنبالهٔ شبه‌تصادفیِ یکنواخت از ۰ تا ۹، و ارقام واقعیِ عدد π."
      beat={beat}
      onBeatChange={(nextBeat) =>
        setSceneState((prev) => ({
          guess: prev?.guess ?? null,
          sampleLength: prev?.sampleLength ?? 10_000,
          randomRun: prev?.randomRun ?? 1,
          beat: nextBeat,
        }))
      }
      prediction={{
        heading: 'وقتی سهم تک‌تک رقم‌های ۰ تا ۹ را می‌شماریم، کدام جمله دقیق‌تر است؟',
        options: GUESS_OPTIONS.map((opt) => ({
          ...opt,
          state:
            guess === null
              ? 'neutral'
              : opt.id === 'pi-looks-uniform-not-proof'
              ? 'correct'
              : guess === opt.id
              ? 'incorrect'
              : 'neutral',
        })),
        selectedId: guess,
        advanceOnSelect: false,
        onSelect: (picked) =>
          updateState({
            guess: picked,
            beat: Math.max(beat, STORY_BEAT.EXPERIMENT),
          }),
        columns: 1,
      }}
      experimentHeading={null}
      experiment={
        <ExperimentBox
          goal="مقایسهٔ ظاهر ارقام و نمودارِ فراوانی ۰ تا ۹ در هر سه دنباله"
          prompt="بازه را از ۱٬۰۰۰ تا ۱۰۰٬۰۰۰ رقم بالا ببر و ببین نمودارِ π چقدر به دنبالهٔ تصادفی نزدیک می‌شود — و با این حال چه چیزی هنوز ثابت نشده."
          visual={visual}
          controls={controls}
          result={
            piSummary ? (
              <span>
                در <strong className="text-[#F4F1EA] tabular-nums">{formatFaNumber(piSummary.totalDigits)}</strong>{' '}
                رقم اولِ π، کمترین تعدادِ تکرار یک رقم{' '}
                <strong className="text-sky-300 tabular-nums">{formatFaNumber(piSummary.minCount)}</strong> و
                بیشترین تعداد{' '}
                <strong className="text-sky-300 tabular-nums">{formatFaNumber(piSummary.maxCount)}</strong>{' '}
                است — یعنی از نظر توزیع تک‌رقمی شبیه دنبالهٔ تصادفی یکنواخت، و کاملاً متفاوت از دنبالهٔ تکراری ۱۴۲۸۵۷.
              </span>
            ) : (
              <span>
                در حال بارگذاری ارقام واقعی π برای محاسبهٔ توزیع…
              </span>
            )
          }
          resultTone={piSummary && sampleLength >= 50_000 ? 'discovery' : 'active'}
        />
      }
      result={null}
      discoveryTitle="شباهتِ آماری، اثباتِ ریاضی نیست"
      discoveryTone="discovery"
      discovery={
        <p>
          ارقامِ دیده‌شدهٔ π از نظر آماری بسیار شبیه یک دنبالهٔ تصادفیِ یکنواخت رفتار می‌کنند؛ اما{' '}
          <strong>مشاهدهٔ توزیعِ متوازنِ ~۱۰٪ در یک بازهٔ محدود هرگز ثابت نمی‌کند که π نرمال یا تصادفی است.</strong>{' '}
          چون بی‌نهایت رقمِ بعدی هنوز بررسی نشده‌اند و تعادل تک‌رقمی به‌تنهایی همهٔ الگوهای بلندتر را تضمین نمی‌کند.
        </p>
      }
      deepDive={
        <p className="text-xs sm:text-sm text-[#C7CDD8] leading-relaxed">
          حتی بررسی رکورد ۳۱۴ تریلیون رقم از عدد <span dir="ltr" className="font-mono">π</span> (گزارش StorageReview و Micron با <span dir="ltr" className="font-mono">y-cruncher</span>، ثبت گینس نوامبر ۲۰۲۵ / انتشار عمومی مارس ۲۰۲۶) نشان داده سهم تک‌رقمی‌ها و رشته‌های کوتاه با مدل یکنواخت سازگار است؛ با این حال، در ریاضیات فاصلهٔ بزرگی میان «سازگاری آماری در پیشوندِ متناهی» و «اثباتِ قضیه برای کل بی‌نهایت» وجود دارد.
        </p>
      }
      onContinue={() => {
        markCompleted();
        goNext();
      }}
      continueLabel={sceneMeta.continueLabel ?? 'جمع‌بندی: مرز دانسته‌های ما'}
      reducedMotion={reducedMotion}
      testId="scene-ch5-pi-visual-compare"
    />
  );
};

export default Ch5PiVisualCompareScene;
