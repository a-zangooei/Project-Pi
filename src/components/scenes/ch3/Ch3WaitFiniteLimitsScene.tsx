import React, { useEffect, useMemo } from 'react';
import { Check, Hourglass, Plus, RefreshCw } from 'lucide-react';
import type { SceneComponentProps } from '../../../experience/types';
import { STORY_BEAT } from '../../../experience/storyFlow';
import {
  formatStreamNameWithRun,
  generateDeterministicDigitStreamPrefix,
  inspectStreamForPattern,
  MAX_DECIMAL_WAIT_SCAN_LENGTH,
  sanitizeStreamPattern,
} from '../../../lib/infinityLab';
import { formatFaNumber } from '../../../lib/persianFormat';
import {
  ExperimentBox,
  StoryScene,
  type ChoiceOption,
} from '../../stage';

type MissingGuess = 'impossible' | 'just-not-here' | 'pattern-broken';

interface Ch3FiniteLimitsState {
  pattern: string;
  customInput: string;
  guess: MissingGuess | null;
  windowLength: number;
  runCount: number;
  beat: number;
}

const TARGET_PRESETS = ['72519', '12345', '2026', '725'] as const;
const WINDOW_OPTIONS = [10_000, 25_000, 100_000, MAX_DECIMAL_WAIT_SCAN_LENGTH] as const;
const BASE_STREAM = 'ch3-wait-finite-limits-v1';

const GUESS_OPTIONS: readonly ChoiceOption<MissingGuess>[] = [
  { id: 'impossible', label: 'بله — یعنی چنین الگویی در این نوع دنباله نیست' },
  {
    id: 'just-not-here',
    label: 'نه — پیدا نشدن در یک بخش محدود دلیل بر غیرممکن بودن نیست',
  },
  { id: 'pattern-broken', label: 'حتماً آن الگوی عددی ایرادی داشته است' },
];

const Ch3WaitFiniteLimitsScene: React.FC<SceneComponentProps<Ch3FiniteLimitsState>> = ({
  sceneMeta,
  experiment,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
  reducedMotion,
}) => {
  const pattern =
    sceneState?.pattern && sceneState.pattern.length > 0 ? sceneState.pattern : '72519';
  const customInput = sceneState?.customInput ?? pattern;
  const guess = sceneState?.guess ?? null;
  const windowLength = sceneState?.windowLength ?? 25_000;
  const runCount = Math.max(1, Math.min(6, sceneState?.runCount ?? 2));
  const beat = sceneState?.beat ?? STORY_BEAT.PREDICT;

  const runs = useMemo(() => {
    const items = [];
    for (let r = 1; r <= runCount; r++) {
      const streamKey = formatStreamNameWithRun(BASE_STREAM, r);
      const digits = generateDeterministicDigitStreamPrefix({
        seed: experiment.seed,
        streamName: streamKey,
        length: windowLength,
      });
      const inspection = inspectStreamForPattern(digits, pattern);
      items.push({
        runNumber: r,
        examinedDigits: inspection.examinedDigits,
        candidatePositions: inspection.candidatePositions,
        found: inspection.totalMatches > 0,
        firstPosition1Based: inspection.firstPosition1Based,
        totalMatches: inspection.totalMatches,
      });
    }
    return items;
  }, [experiment.seed, pattern, runCount, windowLength]);

  useEffect(() => {
    if (runCount >= 3 || windowLength >= 100_000) {
      markCompleted();
    }
  }, [runCount, windowLength, markCompleted]);

  const hitsCount = runs.filter((r) => r.found).length;
  const missesCount = runs.length - hitsCount;

  const visual = (
    <div className="space-y-3" data-testid="ch3-finite-runs-grid">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#939CAD]">
        <span>
          الگوی آزمایشی:{' '}
          <span dir="ltr" className="font-mono font-bold text-amber-300">
            {pattern}
          </span>{' '}
          ({formatFaNumber(pattern.length)} رقم)
        </span>
        <span>
          طول هر اجرای مستقل:{' '}
          <strong className="tabular-nums text-[#F4F1EA]">
            {formatFaNumber(windowLength)} رقم
          </strong>
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {runs.map((run) => (
          <div
            key={run.runNumber}
            data-testid={`ch3-finite-run-${run.runNumber}`}
            className={`rounded-xl border px-3.5 py-3 space-y-1.5 ${
              run.found
                ? 'border-emerald-400/40 bg-emerald-500/8'
                : 'border-slate-800 bg-[#070A12]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#F4F1EA]">
                آزمایش شمارهٔ {formatFaNumber(run.runNumber)}
              </span>
              <span className="text-[#939CAD] tabular-nums">
                {formatFaNumber(run.examinedDigits)} رقم
              </span>
            </div>

            {run.found && run.firstPosition1Based !== null ? (
              <p className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-emerald-300 font-semibold tabular-nums">
                <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  پیدا شد در جایگاه {formatFaNumber(run.firstPosition1Based)} (کل:{' '}
                  {formatFaNumber(run.totalMatches)} بار)
                </span>
              </p>
            ) : (
              <p className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-rose-300">
                <Hourglass className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>در همین محدوده بررسی‌شده پیدا نشد</span>
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );

  const controls = (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {TARGET_PRESETS.map((p) => {
          const active = pattern === p;
          return (
            <button
              key={p}
              type="button"
              dir="ltr"
              aria-pressed={active}
              onClick={() =>
                setSceneState({
                  pattern: p,
                  customInput: p,
                  guess,
                  windowLength,
                  runCount,
                  beat: Math.max(beat, STORY_BEAT.EXPERIMENT),
                })
              }
              className={`rounded-lg border px-3 py-2 font-mono text-sm tabular-nums transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                active
                  ? 'border-amber-400 bg-amber-400/18 text-amber-200 font-bold'
                  : 'border-slate-700/90 bg-[#070A12] text-[#C7CDD8] hover:border-slate-500 hover:text-[#F4F1EA]'
              }`}
            >
              {p}
            </button>
          );
        })}

        <label className="inline-flex items-center gap-2 text-xs text-[#939CAD]">
          <span>دلخواه:</span>
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            dir="ltr"
            value={customInput}
            onChange={(e) => {
              const cleaned = sanitizeStreamPattern(e.target.value, 6);
              setSceneState({
                pattern: cleaned.length > 0 ? cleaned : pattern,
                customInput: cleaned,
                guess,
                windowLength,
                runCount,
                beat: Math.max(beat, STORY_BEAT.EXPERIMENT),
              });
            }}
            placeholder="72519"
            aria-label="الگوی دلخواه تا ۶ رقم"
            className="w-28 rounded-lg border border-slate-700 bg-[#070A12] px-3 py-2 text-center font-mono text-sm text-[#F4F1EA] min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={runCount >= 6}
          onClick={() => {
            markCompleted();
            setSceneState({
              pattern,
              customInput,
              guess: guess ?? 'just-not-here',
              windowLength,
              runCount: Math.min(6, runCount + 1),
              beat: Math.max(beat, STORY_BEAT.DISCOVERY),
            });
          }}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-400 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-300 transition-colors min-h-[44px] disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{runCount >= 6 ? '۶ آزمایش نمایش داده شد' : 'اجرای یک آزمایش مستقل دیگر'}</span>
        </button>

        {WINDOW_OPTIONS.map((w) => {
          const active = windowLength === w;
          return (
            <button
              key={w}
              type="button"
              aria-pressed={active}
              onClick={() => {
                if (w >= 100_000) markCompleted();
                setSceneState({
                  pattern,
                  customInput,
                  guess: guess ?? 'just-not-here',
                  windowLength: w,
                  runCount,
                  beat:
                    w >= 100_000
                      ? Math.max(beat, STORY_BEAT.DISCOVERY)
                      : Math.max(beat, STORY_BEAT.RESULT),
                });
              }}
              className={`rounded-xl border px-3 py-2 text-xs sm:text-sm tabular-nums transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                active
                  ? 'border-sky-400 bg-sky-500/18 text-[#F4F1EA] font-semibold'
                  : 'border-slate-700 bg-[#070A12] text-[#C7CDD8] hover:border-slate-500'
              }`}
            >
              {formatFaNumber(w)} رقم
            </button>
          );
        })}

        {runCount > 2 && (
          <button
            type="button"
            onClick={() =>
              setSceneState({
                pattern,
                customInput,
                guess,
                windowLength: 25_000,
                runCount: 2,
                beat: Math.max(beat, STORY_BEAT.EXPERIMENT),
              })
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#070A12] px-3 py-2 text-xs text-[#939CAD] hover:text-[#F4F1EA] min-h-[44px]"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>برگشت به ۲ آزمایش</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <StoryScene
      eyebrow="فصل ۳ · پایان آزمایش‌های متناهی"
      question="اگر الگوی موردنظر را پیدا نکردیم، یعنی هیچ‌وقت پیدا نمی‌شود؟"
      lead="گاهی تا چند ده هزار رقم جلو می‌رویم و الگویی مثل 72519 اصلاً دیده نمی‌شود. ببینیم اگر همان آزمایش را با یک دنبالهٔ مستقلِ دیگر تکرار کنیم یا محدوده را بزرگ‌تر کنیم چه می‌شود."
      beat={beat}
      onBeatChange={(nextBeat) =>
        setSceneState((prev) => ({
          pattern: prev?.pattern ?? '72519',
          customInput: prev?.customInput ?? '72519',
          guess: prev?.guess ?? null,
          windowLength: prev?.windowLength ?? 25_000,
          runCount: prev?.runCount ?? 2,
          beat: nextBeat,
        }))
      }
      prediction={{
        heading: 'وقتی در ۲۵٬۰۰۰ رقمِ اول خبری از الگو نیست، چه نتیجه‌ای درست است؟',
        options: GUESS_OPTIONS,
        selectedId: guess,
        advanceOnSelect: false,
        onSelect: (picked) =>
          setSceneState({
            pattern,
            customInput,
            guess: picked,
            windowLength,
            runCount,
            beat: Math.max(beat, STORY_BEAT.EXPERIMENT),
          }),
        columns: 1,
      }}
      experimentHeading={null}
      experiment={
        <ExperimentBox
          goal="مقایسهٔ چند آزمایشِ مستقل و محدود روی یک الگوی ۵رقمی"
          prompt="هر آزمایش یک رشتهٔ تازه و مستقل از ارقام تصادفی با همان مدل یکنواخت ۰ تا ۹ است."
          visual={visual}
          controls={controls}
          result={
            hitsCount > 0 && missesCount > 0 ? (
              <span>
                در {formatFaNumber(runs.length)} آزمایش مستقلِ{' '}
                {formatFaNumber(windowLength)} رقمی، الگوی{' '}
                <span dir="ltr" className="font-mono font-bold text-amber-300">
                  {pattern}
                </span>{' '}
                در <strong>{formatFaNumber(hitsCount)}</strong> آزمایش پیدا شد و در{' '}
                <strong>{formatFaNumber(missesCount)}</strong> آزمایش پیدا نشد!
              </span>
            ) : hitsCount === runs.length ? (
              <span>
                در هر {formatFaNumber(runs.length)} آزمایشِ این بازه دیده شد — برای دیدنِ جا ماندنِ
                واقعی، طول را روی «۱۰٬۰۰۰ رقم» یا «۲۵٬۰۰۰ رقم» هم امتحان کن.
              </span>
            ) : (
              <span>
                هنوز در این {formatFaNumber(runs.length)} آزمایشِ {formatFaNumber(windowLength)}{' '}
                رقمی دیده نشد؛ چند آزمایشِ دیگر اضافه کن یا بازه را تا ۲۵۰٬۰۰۰ رقم گسترش بده.
              </span>
            )
          }
          resultTone={hitsCount > 0 ? 'correct' : 'caution'}
        />
      }
      result={null}
      discoveryTitle="نتیجهٔ کلیدی فصل سوم"
      discoveryTone="discovery"
      discovery={
        <div className="space-y-2">
          <p className="font-semibold text-[#F4F1EA]">
            «پیدا نشدن در یک محدوده محدود، دلیل بر غیرممکن بودن نیست.»
          </p>
          <p className="text-sm text-[#C7CDD8]">
            در دنیای متناهی همیشه با زمانِ محدود طرفیم. اما حالا وقتِ سؤال بزرگ‌تر فصل بعدی است:
            اگر دنبالهٔ تصادفی هیچ‌وقت متوقف نشود چه؟
          </p>
        </div>
      }
      onContinue={() => {
        markCompleted();
        goNext();
      }}
      continueLabel={sceneMeta.continueLabel ?? 'فصل ۴: در یک دنباله تصادفی چه چیزی پنهان است؟'}
      reducedMotion={reducedMotion}
      testId="scene-ch3-wait-finite-limits"
    />
  );
};

export default Ch3WaitFiniteLimitsScene;
