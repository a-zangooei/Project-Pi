import React, { useMemo } from 'react';
import { RefreshCw } from 'lucide-react';
import type { SceneComponentProps } from '../../../experience/types';
import { STORY_BEAT } from '../../../experience/storyFlow';
import { DEFAULT_PI_QUERY } from '../../../experience/flowEngine';
import { usePiDigits } from '../../../data/usePiDigits';
import {
  comparePatternInRandomAndPi,
  PI_SEARCH_SCOPES,
} from '../../../lib/investigationLab';
import { formatFaNumber } from '../../../lib/persianFormat';
import {
  CenteredDigitRibbon,
  ExperimentBox,
  StoryScene,
  type ChoiceOption,
} from '../../stage';

type PiVsRandomGuess = 'similar-not-proof' | 'same-random-process' | 'pi-never-matches';

interface Ch5VsRandomState {
  guess: PiVsRandomGuess | null;
  pattern: string;
  scope: number;
  randomRun: number;
  beat: number;
}

const COMPARE_PATTERNS = ['123', '1234', '12345', '777', '777777'] as const;

const GUESS_OPTIONS: readonly ChoiceOption<PiVsRandomGuess>[] = [
  {
    id: 'similar-not-proof',
    label: 'در آزمایش کوتاه ممکن است رفتارشان شبیه به نظر برسد، اما دلیلِ ریاضیِ یکسانی ندارند',
  },
  {
    id: 'same-random-process',
    label: 'ارقام π عملاً همان دنبالهٔ تصادفی است و حکم فصل قبل خودکار برایش برقرار است',
  },
  {
    id: 'pi-never-matches',
    label: 'چون π ثابت است، الگوهایی مثل ۱۲۳۴ یا ۷۷۷ اصلاً در آن پیدا نمی‌شوند',
  },
];

const Ch5PiVsRandomScene: React.FC<SceneComponentProps<Ch5VsRandomState>> = ({
  sceneMeta,
  experiment,
  experimentActions,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
  reducedMotion,
}) => {
  const defaultPattern =
    experiment.piSearchQuery &&
    experiment.piSearchQuery !== DEFAULT_PI_QUERY &&
    /^[0-9]{1,8}$/.test(experiment.piSearchQuery)
      ? experiment.piSearchQuery
      : '1234';

  const guess = sceneState?.guess ?? null;
  const pattern = sceneState?.pattern ?? defaultPattern;
  const scope = sceneState?.scope ?? 25_000;
  const randomRun = sceneState?.randomRun ?? 1;
  const beat = sceneState?.beat ?? STORY_BEAT.PREDICT;

  const { digits: piDigits, isLoading, error, retry } = usePiDigits({ enabled: true });

  const comparison = useMemo(() => {
    if (!piDigits) return null;
    return comparePatternInRandomAndPi({
      seed: experiment.seed,
      piDigits,
      rawQuery: pattern,
      scope,
      runNumber: randomRun,
    });
  }, [experiment.seed, piDigits, pattern, scope, randomRun]);

  const patternButtons = useMemo(() => {
    const list: string[] = [...COMPARE_PATTERNS];
    if (defaultPattern && !list.includes(defaultPattern)) {
      list.unshift(defaultPattern);
    }
    return list;
  }, [defaultPattern]);

  const updateState = (partial: Partial<Ch5VsRandomState>, markDone = false) => {
    if (markDone) markCompleted();
    setSceneState({
      guess: partial.guess !== undefined ? partial.guess : guess,
      pattern: partial.pattern ?? pattern,
      scope: partial.scope ?? scope,
      randomRun: partial.randomRun ?? randomRun,
      beat: partial.beat ?? beat,
    });
  };

  const visual = (
    <div className="space-y-4">
      {isLoading && !piDigits && (
        <p role="status" className="text-sm text-[#C7CDD8] py-4 text-center">
          در حال آماده کردن ارقام واقعی عدد π…
        </p>
      )}

      {error && !piDigits && (
        <div role="alert" className="rounded-xl border border-rose-400/40 bg-rose-500/10 p-4 text-sm flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={retry}
            className="rounded-lg border border-slate-700 bg-[#0A0E17] px-3 py-1.5 text-xs font-medium text-[#F4F1EA]"
          >
            تلاش دوباره
          </button>
        </div>
      )}

      {comparison && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Random sequence arm */}
          <div
            data-testid="ch5-vs-random-arm"
            className="rounded-xl border border-slate-800 bg-[#070A12] p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-semibold text-amber-300">
                ۱. دنبالهٔ تصادفیِ یکنواخت (اجرای {formatFaNumber(randomRun)})
              </h4>
              <span className="text-xs text-[#939CAD] tabular-nums">
                {formatFaNumber(comparison.randomArm.examinedDigits)} رقم
              </span>
            </div>

            <CenteredDigitRibbon
              digits={comparison.randomArm.digits}
              highlightStart={comparison.randomArm.firstIndex0Based}
              highlightLength={comparison.query.length}
              cursorIndex={
                !comparison.randomArm.found && comparison.randomArm.digits.length > 0
                  ? comparison.randomArm.digits.length - 1
                  : null
              }
              highlightTone="discovery"
              reducedMotion={reducedMotion}
            />

            <div className="text-xs sm:text-sm space-y-1 text-[#C7CDD8]">
              <p>
                وضعیت:{' '}
                <strong
                  className={
                    comparison.randomArm.found ? 'text-emerald-300' : 'text-rose-300'
                  }
                >
                  {comparison.randomArm.found && comparison.randomArm.firstPosition1Based !== null
                    ? `پیدا شد در جایگاه ${formatFaNumber(comparison.randomArm.firstPosition1Based)}`
                    : `در این ${formatFaNumber(comparison.scope)} رقم پیدا نشد`}
                </strong>
              </p>
              <p className="text-xs text-[#939CAD] tabular-nums">
                تعداد مشاهده در این بازه:{' '}
                <span className="text-[#F4F1EA]">
                  {formatFaNumber(comparison.randomArm.totalOccurrences)} بار
                </span>{' '}
                · با اجرای تازه عوض می‌شود
              </p>
            </div>
          </div>

          {/* Fixed Pi digits arm */}
          <div
            data-testid="ch5-vs-pi-arm"
            className="rounded-xl border border-sky-400/35 bg-[#070A12] p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-semibold text-sky-300">
                ۲. ارقام واقعیِ بعد از ممیز عدد π (همیشه ثابت)
              </h4>
              <span className="text-xs text-[#939CAD] tabular-nums">
                {formatFaNumber(comparison.piArm.examinedDigits)} رقم
              </span>
            </div>

            <CenteredDigitRibbon
              digits={comparison.piArm.digits}
              highlightStart={comparison.piArm.firstIndex0Based}
              highlightLength={comparison.query.length}
              cursorIndex={
                !comparison.piArm.found && comparison.piArm.digits.length > 0
                  ? 0
                  : null
              }
              highlightTone="active"
              showPiIntegerPrefix
              reducedMotion={reducedMotion}
            />

            <div className="text-xs sm:text-sm space-y-1 text-[#C7CDD8]">
              <p>
                وضعیت:{' '}
                <strong
                  className={
                    comparison.piArm.found ? 'text-emerald-300' : 'text-rose-300'
                  }
                >
                  {comparison.piArm.found && comparison.piArm.firstPosition1Based !== null
                    ? `پیدا شد در جایگاه ${formatFaNumber(comparison.piArm.firstPosition1Based)} بعد از ممیز`
                    : `در این ${formatFaNumber(comparison.scope)} رقم پیدا نشد`}
                </strong>
              </p>
              <p className="text-xs text-[#939CAD] tabular-nums">
                تعداد مشاهده در این بازه:{' '}
                <span className="text-[#F4F1EA]">
                  {formatFaNumber(comparison.piArm.totalOccurrences)} بار
                </span>{' '}
                · در هر اجرایی کاملاً ثابت است
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const controls = (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-[#939CAD]">الگوی مورد آزمایش:</span>
        {patternButtons.map((item) => {
          const active = pattern === item;
          return (
            <button
              key={item}
              type="button"
              aria-pressed={active}
              onClick={() => {
                experimentActions.setPiSearchQuery(item);
                updateState(
                  {
                    pattern: item,
                    guess: guess ?? 'similar-not-proof',
                    beat: Math.max(beat, STORY_BEAT.DISCOVERY),
                  },
                  true
                );
              }}
              className={`rounded-lg border px-3 py-1.5 font-mono text-xs sm:text-sm tabular-nums transition-colors min-h-[42px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                active
                  ? 'border-amber-400 bg-amber-400/18 text-amber-200 font-bold'
                  : 'border-slate-700 bg-[#070A12] text-[#C7CDD8] hover:border-slate-500'
              }`}
            >
              {item}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div
          role="group"
          aria-label="طول برابر برای هر دو دنباله"
          className="flex flex-wrap items-center gap-1.5"
        >
          <span className="text-xs text-[#939CAD] ml-1">طول بررسی در هر دو:</span>
          {PI_SEARCH_SCOPES.map((option) => {
            const active = scope === option;
            return (
              <button
                key={option}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  experimentActions.setPiSearchScope(option);
                  updateState(
                    {
                      scope: option,
                      guess: guess ?? 'similar-not-proof',
                      beat: Math.max(beat, STORY_BEAT.DISCOVERY),
                    },
                    true
                  );
                }}
                className={`rounded-lg border px-3 py-1.5 text-xs tabular-nums transition-colors min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  active
                    ? 'border-sky-400/80 bg-sky-500/15 text-[#F4F1EA] font-semibold'
                    : 'border-slate-800 bg-[#070A12] text-[#C7CDD8] hover:border-slate-600'
                }`}
              >
                {formatFaNumber(option)} رقم
              </button>
            );
          })}
        </div>

        <button
          type="button"
          data-testid="ch5-vs-new-random-btn"
          onClick={() =>
            updateState(
              {
                randomRun: randomRun + 1,
                guess: guess ?? 'similar-not-proof',
                beat: Math.max(beat, STORY_BEAT.DISCOVERY),
              },
              true
            )
          }
          className="inline-flex items-center gap-1.5 rounded-xl bg-sky-400 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-950 hover:bg-sky-300 transition-colors min-h-[42px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>ساخت دنبالهٔ تصادفیِ تازه</span>
        </button>
      </div>
    </div>
  );

  return (
    <StoryScene
      eyebrow="فصل ۵ · مقایسهٔ مستقیم"
      question="آیا π تصادفی است؟"
      lead="حالا هر دو را در طولِ دقیقاً برابر کنار هم می‌گذاریم: یک دنبالهٔ شبه‌تصادفیِ یکنواخت از ارقام ۰ تا ۹ و ارقام واقعیِ بعد از ممیز عدد π."
      beat={beat}
      onBeatChange={(nextBeat) =>
        setSceneState((prev) => ({
          guess: prev?.guess ?? null,
          pattern: prev?.pattern ?? defaultPattern,
          scope: prev?.scope ?? 25_000,
          randomRun: prev?.randomRun ?? 1,
          beat: nextBeat,
        }))
      }
      prediction={{
        heading: 'اگر هر دو را با هم آزمایش کنیم، چه تفاوت بنیادینی میانشان است؟',
        options: GUESS_OPTIONS.map((opt) => ({
          ...opt,
          state:
            guess === null
              ? 'neutral'
              : opt.id === 'similar-not-proof'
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
          goal="دکمهٔ «ساخت دنبالهٔ تصادفیِ تازه» را بزن و هر دو نتیجه را ببین"
          prompt="در دنبالهٔ تصادفی با هر اجرای تازه جایگاه الگو جابه‌جا می‌شود؛ اما ارقام عدد π همیشه یکسان می‌مانند."
          visual={visual}
          controls={controls}
          result={
            randomRun > 1 ? (
              <span>
                با اجرای تازه، نتیجهٔ دنبالهٔ تصادفی تغییر کرد — اما ارقامِ π دقیقاً در همان
                جایگاه‌های قبلی ماندند. <strong className="text-[#F4F1EA]">π تصادفی نیست؛</strong> یک
                دنبالهٔ قطعی و ثابت است.
              </span>
            ) : (
              <span>
                الگوهای کوتاه مثل <span dir="ltr" className="font-mono text-amber-300">{pattern}</span>{' '}
                ممکن است در هر دو دیده شوند؛ دکمهٔ «ساخت دنبالهٔ تصادفیِ تازه» را امتحان کن تا فرقِ
                منشأشان را ببینی.
              </span>
            )
          }
          resultTone={randomRun > 1 ? 'discovery' : 'active'}
        />
      }
      result={null}
      discoveryTitle="شباهت ظاهری به معنای یکسان بودنِ دلیل نیست"
      discoveryTone="discovery"
      discovery={
        <p>
          در فصل قبل دیدیم برای <em>دنبالهٔ تصادفیِ یکنواخت</em> می‌توانیم از روی مدلِ شانس
          بگوییم هر الگو با احتمالِ ۱ می‌آید. اما <strong>π با قرعه‌کشی ساخته نشده است</strong>؛
          بنابراین نتیجه‌های مدل تصادفی را نمی‌توانیم خودکار برای π قطعی بدانیم.
        </p>
      }
      deepDive={
        <p className="text-xs sm:text-sm text-[#C7CDD8] leading-relaxed">
          با اینکه ارقام شناخته‌شدهٔ π آزمون‌های آماریِ تصادفی‌بودن را خوب پشت سر می‌گذارند، خودِ
          دنباله کاملاً قطعی است: اگر الگوریتم محاسبهٔ π را یک میلیون بار دیگر اجرا کنیم، رقمِ
          ۴۹٬۷۰۲ام همیشه بدون تغییر باقی می‌ماند.
        </p>
      }
      onContinue={() => {
        markCompleted();
        goNext();
      }}
      continueLabel={sceneMeta.continueLabel ?? 'جستجوی آزاد در ارقام π'}
      reducedMotion={reducedMotion}
      testId="scene-ch5-pi-vs-random"
    />
  );
};

export default Ch5PiVsRandomScene;
