import React, { useEffect, useMemo, useRef } from 'react';
import { Check, Hourglass, Pause, Play, RefreshCw } from 'lucide-react';
import type { SceneComponentProps } from '../../../experience/types';
import { STORY_BEAT } from '../../../experience/storyFlow';
import {
  comparePatternsOnStream,
  formatStreamNameWithRun,
  generateDeterministicDigitStreamPrefix,
  MAX_DECIMAL_WAIT_SCAN_LENGTH,
  sanitizeStreamPattern,
} from '../../../lib/infinityLab';
import { formatFaNumber } from '../../../lib/persianFormat';
import {
  ExperimentBox,
  StoryScene,
  type ChoiceOption,
} from '../../stage';

type LadderGuess = 'linear' | 'exponential' | 'same';

interface Ch3RareLadderState {
  guess: LadderGuess | null;
  customPattern: string;
  length: number;
  runNumber: number;
  isAutoPlaying: boolean;
  beat: number;
}

const BASE_LADDER = ['7', '72', '725', '7251', '72519'] as const;
const QUICK_STEPS = [500, 5_000, 25_000, 100_000, MAX_DECIMAL_WAIT_SCAN_LENGTH] as const;
const BASE_STREAM = 'ch3-wait-ladder-v1';

const GUESS_OPTIONS: readonly ChoiceOption<LadderGuess>[] = [
  { id: 'linear', label: 'هر رقم فقط کمی انتظار را اضافه می‌کند' },
  { id: 'exponential', label: 'هر رقمِ تازه انتظار را حدود ۱۰ برابر سخت‌تر می‌کند' },
  { id: 'same', label: 'طول الگو ربطی به زمان انتظار ندارد' },
];

const Ch3WaitRareLadderScene: React.FC<SceneComponentProps<Ch3RareLadderState>> = ({
  sceneMeta,
  experiment,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
  reducedMotion,
}) => {
  const guess = sceneState?.guess ?? null;
  const customPattern = sceneState?.customPattern ?? '';
  const length = Math.max(
    100,
    Math.min(MAX_DECIMAL_WAIT_SCAN_LENGTH, sceneState?.length ?? 500)
  );
  const runNumber = sceneState?.runNumber ?? 1;
  const isAutoPlaying = sceneState?.isAutoPlaying ?? false;
  const beat = sceneState?.beat ?? STORY_BEAT.PREDICT;

  const streamKey = formatStreamNameWithRun(BASE_STREAM, runNumber);
  const cacheRef = useRef<{ cacheKey: string; digits: string }>({
    cacheKey: `${experiment.seed}:${streamKey}`,
    digits: '',
  });

  const digits = useMemo(() => {
    const key = `${experiment.seed}:${streamKey}`;
    const existing = cacheRef.current.cacheKey === key ? cacheRef.current.digits : '';
    const next = generateDeterministicDigitStreamPrefix({
      seed: experiment.seed,
      streamName: streamKey,
      length,
      existingPrefix: existing,
    });
    cacheRef.current = { cacheKey: key, digits: next };
    return next;
  }, [experiment.seed, streamKey, length]);

  const ladderPatterns = useMemo(() => {
    const cleaned = sanitizeStreamPattern(customPattern, 6);
    if (cleaned && !(BASE_LADDER as readonly string[]).includes(cleaned)) {
      return [...BASE_LADDER, cleaned];
    }
    return [...BASE_LADDER];
  }, [customPattern]);

  const rows = useMemo(
    () => comparePatternsOnStream(digits, ladderPatterns),
    [digits, ladderPatterns]
  );

  const longestRow = rows[rows.length - 1];
  const allFound = rows.every((r) => r.found);

  useEffect(() => {
    if (!isAutoPlaying) return;
    const step = reducedMotion ? 15_000 : 8_000;
    const delayMs = reducedMotion ? 160 : 90;

    const timer = window.setInterval(() => {
      setSceneState((prev) => {
        const curLen = prev?.length ?? 500;
        const curRun = prev?.runNumber ?? 1;
        const curStreamKey = formatStreamNameWithRun(BASE_STREAM, curRun);
        const curKey = `${experiment.seed}:${curStreamKey}`;
        if (curLen >= MAX_DECIMAL_WAIT_SCAN_LENGTH) {
          return {
            guess: prev?.guess ?? 'exponential',
            customPattern: prev?.customPattern ?? '',
            length: MAX_DECIMAL_WAIT_SCAN_LENGTH,
            runNumber: curRun,
            isAutoPlaying: false,
            beat: Math.max(prev?.beat ?? STORY_BEAT.EXPERIMENT, STORY_BEAT.DISCOVERY),
          };
        }

        const nextLen = Math.min(MAX_DECIMAL_WAIT_SCAN_LENGTH, curLen + step);
        const nextDigits = generateDeterministicDigitStreamPrefix({
          seed: experiment.seed,
          streamName: curStreamKey,
          length: nextLen,
          existingPrefix: cacheRef.current.cacheKey === curKey ? cacheRef.current.digits : '',
        });
        cacheRef.current = { cacheKey: curKey, digits: nextDigits };

        const curCustom = sanitizeStreamPattern(prev?.customPattern ?? '', 6);
        const curList =
          curCustom && !(BASE_LADDER as readonly string[]).includes(curCustom)
            ? [...BASE_LADDER, curCustom]
            : [...BASE_LADDER];
        const prevPrefix = nextDigits.slice(0, curLen);
        const wasAllReady = curList.every((p) => prevPrefix.includes(p));
        const allReady = curList.every((p) => nextDigits.includes(p));
        const justFoundAll = allReady && !wasAllReady;

        return {
          guess: prev?.guess ?? 'exponential',
          customPattern: prev?.customPattern ?? '',
          length: nextLen,
          runNumber: curRun,
          isAutoPlaying: justFoundAll ? false : nextLen < MAX_DECIMAL_WAIT_SCAN_LENGTH,
          beat:
            nextLen >= 5_000 || allReady
              ? Math.max(prev?.beat ?? STORY_BEAT.EXPERIMENT, STORY_BEAT.DISCOVERY)
              : prev?.beat ?? STORY_BEAT.EXPERIMENT,
        };
      });
    }, delayMs);

    return () => window.clearInterval(timer);
  }, [isAutoPlaying, experiment.seed, reducedMotion, setSceneState]);

  useEffect(() => {
    if (length >= 5_000 || runNumber > 1) {
      markCompleted();
    }
  }, [length, runNumber, markCompleted]);

  const setScanLength = (nextLen: number) => {
    const safeLen = Math.max(100, Math.min(MAX_DECIMAL_WAIT_SCAN_LENGTH, nextLen));
    setSceneState({
      guess: guess ?? 'exponential',
      customPattern,
      length: safeLen,
      runNumber,
      isAutoPlaying: false,
      beat: safeLen >= 5_000 ? Math.max(beat, STORY_BEAT.DISCOVERY) : Math.max(beat, STORY_BEAT.RESULT),
    });
    if (safeLen >= 5_000) markCompleted();
  };

  const visual = (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#939CAD]">
        <span>
          اجرای شمارهٔ{' '}
          <strong className="tabular-nums text-[#F4F1EA]">{formatFaNumber(runNumber)}</strong>
        </span>
        <span>
          سقف بررسی‌شده در این اجرا:{' '}
          <strong data-testid="ch3-ladder-examined" className="tabular-nums text-[#F4F1EA]">
            {formatFaNumber(length)}
          </strong>{' '}
          از {formatFaNumber(MAX_DECIMAL_WAIT_SCAN_LENGTH)} رقم
        </span>
      </div>

      {/* Clear 4-column comparison table */}
      <div className="overflow-x-auto rounded-xl border border-slate-800/90 bg-[#070A12]">
        <table className="w-full text-right border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-slate-800/80 text-[#939CAD]">
              <th className="py-2.5 px-3 font-medium">الگو</th>
              <th className="py-2.5 px-3 font-medium whitespace-nowrap">طول الگو</th>
              <th className="py-2.5 px-3 font-medium whitespace-nowrap">تعداد ارقام بررسی‌شده</th>
              <th className="py-2.5 px-3 font-medium">محل اولین مشاهده</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {rows.map((row) => {
              const isCustom = !(BASE_LADDER as readonly string[]).includes(row.pattern);
              return (
                <tr
                  key={row.pattern}
                  data-testid={`ch3-ladder-row-${row.pattern}`}
                  className={row.found ? 'bg-emerald-500/5' : ''}
                >
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <span dir="ltr" className="font-mono font-bold text-amber-300">
                      {row.pattern}
                    </span>
                    {isCustom && (
                      <span className="mr-1.5 text-[11px] text-sky-300">(دلخواه)</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 tabular-nums text-[#C7CDD8] whitespace-nowrap">
                    {formatFaNumber(row.patternLength)} رقم
                  </td>
                  <td className="py-2.5 px-3 tabular-nums text-[#C7CDD8]">
                    <div>{formatFaNumber(row.examinedDigits)} رقم</div>
                    <div className="text-[11px] text-[#939CAD]">
                      {formatFaNumber(row.candidatePositions)} جایگاهِ کاندید
                    </div>
                  </td>
                  <td className="py-2.5 px-3">
                    {row.found && row.firstPosition1Based !== null ? (
                      <span className="inline-flex items-center gap-1.5 text-emerald-300 font-semibold tabular-nums">
                        <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>رقم {formatFaNumber(row.firstPosition1Based)}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-rose-300">
                        <Hourglass className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>در همین محدوده بررسی‌شده پیدا نشد</span>
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );

  const controls = (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() =>
            setSceneState({
              guess: guess ?? 'exponential',
              customPattern,
              length: length >= MAX_DECIMAL_WAIT_SCAN_LENGTH ? 500 : length,
              runNumber,
              isAutoPlaying: !isAutoPlaying,
              beat: Math.max(beat, STORY_BEAT.EXPERIMENT),
            })
          }
          disabled={allFound && length >= MAX_DECIMAL_WAIT_SCAN_LENGTH}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-400 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-300 transition-colors min-h-[44px] disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          {isAutoPlaying ? (
            <Pause className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Play className="h-4 w-4" aria-hidden="true" />
          )}
          <span>
            {isAutoPlaying
              ? 'توقف'
              : length >= MAX_DECIMAL_WAIT_SCAN_LENGTH
              ? 'سقف آزمایش پر شد'
              : 'پیش‌روی مرحله‌ای خودکار'}
          </span>
        </button>

        {QUICK_STEPS.map((targetLen) => {
          const active = length === targetLen;
          return (
            <button
              key={targetLen}
              type="button"
              disabled={isAutoPlaying}
              aria-pressed={active}
              onClick={() => setScanLength(targetLen)}
              className={`rounded-xl border px-3 py-2 text-xs sm:text-sm tabular-nums transition-colors min-h-[44px] disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                active
                  ? 'border-sky-400 bg-sky-500/18 text-[#F4F1EA] font-semibold'
                  : 'border-slate-700 bg-[#070A12] text-[#C7CDD8] hover:border-slate-500 hover:text-[#F4F1EA]'
              }`}
            >
              {formatFaNumber(targetLen)} رقم
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => {
            markCompleted();
            setSceneState({
              guess: guess ?? 'exponential',
              customPattern,
              length,
              runNumber: runNumber + 1,
              isAutoPlaying: false,
              beat: Math.max(beat, STORY_BEAT.DISCOVERY),
            });
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#070A12] px-3.5 py-2.5 text-xs sm:text-sm font-medium text-[#C7CDD8] hover:border-amber-400/60 hover:text-[#F4F1EA] transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          <RefreshCw className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
          <span>اجرای تازه</span>
        </button>
      </div>

      <label className="inline-flex flex-wrap items-center gap-2 text-xs text-[#939CAD]">
        <span>افزودن الگوی دلخواه به جدول (تا ۶ رقم):</span>
        <input
          type="text"
          inputMode="numeric"
          maxLength={6}
          dir="ltr"
          value={customPattern}
          onChange={(e) => {
            const cleaned = sanitizeStreamPattern(e.target.value, 6);
            setSceneState({
              guess: guess ?? 'exponential',
              customPattern: cleaned,
              length,
              runNumber,
              isAutoPlaying: false,
              beat: Math.max(beat, STORY_BEAT.EXPERIMENT),
            });
          }}
          placeholder="مثلاً 1380"
          aria-label="افزودن الگوی دلخواه به مقایسه طول"
          className="w-32 rounded-lg border border-slate-700 bg-[#070A12] px-3 py-2 text-center font-mono text-sm text-[#F4F1EA] min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        />
      </label>
    </div>
  );

  const foundCount = rows.filter((r) => r.found).length;

  return (
    <StoryScene
      eyebrow="فصل ۳ · نردبانِ کمیابی"
      question="الگوی کمیاب"
      lead="حالا پنج الگو را پشت هم بچینیم — از یک رقم تا پنج رقم: 7 ← 72 ← 725 ← 7251 ← 72519 — و هرکدام را در همین دنبالهٔ واقعی آزمایش کنیم."
      beat={beat}
      onBeatChange={(nextBeat) =>
        setSceneState((prev) => ({
          guess: prev?.guess ?? null,
          customPattern: prev?.customPattern ?? '',
          length: prev?.length ?? 500,
          runNumber: prev?.runNumber ?? 1,
          isAutoPlaying: false,
          beat: nextBeat,
        }))
      }
      prediction={{
        heading: 'وقتی به انتهای الگو فقط یک رقم اضافه می‌کنیم، چه تغییری رخ می‌دهد؟',
        options: GUESS_OPTIONS,
        selectedId: guess,
        advanceOnSelect: false,
        onSelect: (picked) =>
          setSceneState({
            guess: picked,
            customPattern,
            length,
            runNumber,
            isAutoPlaying: false,
            beat: Math.max(beat, STORY_BEAT.EXPERIMENT),
          }),
        columns: 3,
      }}
      experimentHeading={null}
      experiment={
        <ExperimentBox
          goal="مقایسهٔ طول الگو و زمانِ انتظار تا ۲۵۰٬۰۰۰ رقم"
          prompt="تمام ردیف‌ها روی یک جریانِ قطعیِ واقعی (بدون هیچ عدد از پیش ساخته‌شده) بررسی می‌شوند."
          visual={visual}
          controls={controls}
          result={
            allFound ? (
              <span>
                در <span className="tabular-nums">{formatFaNumber(length)}</span> رقم بررسی‌شده، همهٔ{' '}
                {formatFaNumber(rows.length)} الگو دیده شدند — طولانی‌ترین الگو (
                <span dir="ltr" className="font-mono text-amber-300">
                  {longestRow.pattern}
                </span>
                ) در جایگاه{' '}
                <strong className="text-emerald-300 tabular-nums">
                  {formatFaNumber(longestRow.firstPosition1Based!)}
                </strong>{' '}
                ظاهر شد.
              </span>
            ) : (
              <span>
                در <span className="tabular-nums">{formatFaNumber(length)}</span> رقم فعلی،{' '}
                <strong>{formatFaNumber(foundCount)}</strong> از{' '}
                <strong>{formatFaNumber(rows.length)}</strong> الگو پیدا شده‌اند؛ الگوهای بلندتر
                معمولاً نیاز به گسترش بیشتر دارند.
              </span>
            )
          }
          resultTone={allFound ? 'correct' : 'active'}
          onReset={
            length !== 500 || runNumber !== 1 || customPattern !== ''
              ? () =>
                  setSceneState({
                    guess,
                    customPattern: '',
                    length: 500,
                    runNumber: 1,
                    isAutoPlaying: false,
                    beat: Math.max(beat, STORY_BEAT.EXPERIMENT),
                  })
              : undefined
          }
          resetLabel="حالت اول"
          deepDiveLabel="بیشتر بدانیم"
          deepDive={
            <p>
              تفاوت «تعداد ارقام بررسی‌شده» (<span dir="ltr" className="font-mono">n</span>) با «تعداد
              جایگاه‌های کاندید» (<span dir="ltr" className="font-mono">n − k + 1</span>) برای
              الگوهای بلندتر از این روست که یک الگوی{' '}
              <span dir="ltr" className="font-mono">k</span>رقمی نمی‌تواند در آخرین خانه‌ها شروع شود.
              همچنین هر رقمِ تازه، شانس تکیِ جایگاه را ۱۰ برابر کوچک‌تر می‌کند: از ۱ در ۱۰ برای{' '}
              <span dir="ltr" className="font-mono">7</span> تا ۱ در ۱۰۰٬۰۰۰ برای{' '}
              <span dir="ltr" className="font-mono">72519</span>.
            </p>
          }
        />
      }
      result={null}
      discoveryTitle="الگوهای کوتاه فراوان‌اند، الگوهای بلند کمیاب"
      discoveryTone="discovery"
      discovery={
        <p>
          الگوی تک‌رقمی تقریباً همیشه در همان خط اول پیدا می‌شود، اما با بلندتر شدنِ الگو باید ده‌ها
          یا صدها هزار رقم را زیر و رو کنیم — و گاهی حتی تا سقفِ این پنجره هم پیدایش نمی‌شود.
        </p>
      }
      onContinue={() => {
        setSceneState({
          guess,
          customPattern,
          length,
          runNumber,
          isAutoPlaying: false,
          beat: Math.max(beat, STORY_BEAT.DISCOVERY),
        });
        markCompleted();
        goNext();
      }}
      continueLabel={sceneMeta.continueLabel ?? 'اگر پیدا نشد چه نتیجه‌ای بگیریم؟'}
      reducedMotion={reducedMotion}
      testId="scene-ch3-wait-rare-ladder"
    />
  );
};

export default Ch3WaitRareLadderScene;
