import React, { useEffect, useMemo, useRef } from 'react';
import { Pause, Play, RefreshCw } from 'lucide-react';
import type { SceneComponentProps } from '../../../experience/types';
import { STORY_BEAT } from '../../../experience/storyFlow';
import {
  formatStreamNameWithRun,
  generateDeterministicDigitStreamPrefix,
  inspectStreamForPattern,
} from '../../../lib/infinityLab';
import { formatFaNumber } from '../../../lib/persianFormat';
import {
  CenteredDigitRibbon,
  ExperimentBox,
  StoryScene,
  type ChoiceOption,
} from '../../stage';

type SingleWaitGuess = 'soon' | 'very-late' | 'try-and-see';

interface Ch3SingleDigitState {
  targetDigit: string;
  guess: SingleWaitGuess | null;
  length: number;
  runNumber: number;
  isAutoPlaying: boolean;
  beat: number;
}

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;
const MAX_SINGLE_LEN = 200;
const BASE_STREAM = 'ch3-wait-single-v1';

const GUESS_OPTIONS: readonly ChoiceOption<SingleWaitGuess>[] = [
  { id: 'soon', label: 'معمولاً خیلی زود — ظرف چند رقم اول' },
  { id: 'very-late', label: 'احتمالاً صدها رقم طول می‌کشد' },
  { id: 'try-and-see', label: 'بگذار رقم‌به‌رقم جلو برویم و ببینیم' },
];

const Ch3WaitSingleDigitScene: React.FC<SceneComponentProps<Ch3SingleDigitState>> = ({
  sceneMeta,
  experiment,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
  reducedMotion,
}) => {
  const targetDigit = sceneState?.targetDigit ?? '7';
  const guess = sceneState?.guess ?? null;
  const length = Math.max(0, Math.min(MAX_SINGLE_LEN, sceneState?.length ?? 5));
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

  const inspection = useMemo(
    () => inspectStreamForPattern(digits, targetDigit),
    [digits, targetDigit]
  );

  const found = inspection.totalMatches > 0;
  const hitCeilingUnfound = !found && length >= MAX_SINGLE_LEN;

  useEffect(() => {
    if (!isAutoPlaying) return;
    const intervalMs = reducedMotion ? 180 : 140;
    const timer = window.setInterval(() => {
      setSceneState((prev) => {
        const curLen = prev?.length ?? 5;
        const curDigit = prev?.targetDigit ?? '7';
        const curRun = prev?.runNumber ?? 1;
        const curKey = `${experiment.seed}:${formatStreamNameWithRun(BASE_STREAM, curRun)}`;
        if (curLen >= MAX_SINGLE_LEN) {
          return {
            targetDigit: curDigit,
            guess: prev?.guess ?? 'try-and-see',
            length: MAX_SINGLE_LEN,
            runNumber: curRun,
            isAutoPlaying: false,
            beat: Math.max(prev?.beat ?? STORY_BEAT.EXPERIMENT, STORY_BEAT.DISCOVERY),
          };
        }
        const nextLen = curLen + 1;
        const nextDigits = generateDeterministicDigitStreamPrefix({
          seed: experiment.seed,
          streamName: formatStreamNameWithRun(BASE_STREAM, curRun),
          length: nextLen,
          existingPrefix: cacheRef.current.cacheKey === curKey ? cacheRef.current.digits : '',
        });
        cacheRef.current = { cacheKey: curKey, digits: nextDigits };

        const hitIdx = nextDigits.indexOf(curDigit);
        const prevHadHit = hitIdx !== -1 && hitIdx < curLen;
        const justFound = hitIdx !== -1 && !prevHadHit;

        return {
          targetDigit: curDigit,
          guess: prev?.guess ?? 'try-and-see',
          length: nextLen,
          runNumber: curRun,
          isAutoPlaying: justFound ? false : nextLen < MAX_SINGLE_LEN,
          beat: justFound
            ? Math.max(prev?.beat ?? STORY_BEAT.EXPERIMENT, STORY_BEAT.DISCOVERY)
            : prev?.beat ?? STORY_BEAT.EXPERIMENT,
        };
      });
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [isAutoPlaying, experiment.seed, reducedMotion, setSceneState]);

  useEffect(() => {
    if (found || length >= 15) {
      markCompleted();
    }
  }, [found, length, markCompleted]);

  const extendBy = (delta: number) => {
    const nextLen = Math.min(MAX_SINGLE_LEN, length + delta);
    const nextDigits = generateDeterministicDigitStreamPrefix({
      seed: experiment.seed,
      streamName: streamKey,
      length: nextLen,
      existingPrefix: digits,
    });
    const nowFound = nextDigits.includes(targetDigit);
    setSceneState({
      targetDigit,
      guess: guess ?? 'try-and-see',
      length: nextLen,
      runNumber,
      isAutoPlaying: false,
      beat:
        nowFound || nextLen >= 15
          ? Math.max(beat, STORY_BEAT.DISCOVERY)
          : Math.max(beat, STORY_BEAT.RESULT),
    });
    if (nowFound || nextLen >= 15) markCompleted();
  };

  const selectDigit = (d: string) => {
    setSceneState({
      targetDigit: d,
      guess,
      length: 5,
      runNumber,
      isAutoPlaying: false,
      beat: Math.max(beat, STORY_BEAT.EXPERIMENT),
    });
  };

  const startNewRun = () => {
    const nextRun = runNumber + 1;
    setSceneState({
      targetDigit,
      guess: guess ?? 'try-and-see',
      length: 5,
      runNumber: nextRun,
      isAutoPlaying: false,
      beat: Math.max(beat, STORY_BEAT.RESULT),
    });
  };

  const visual = (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#939CAD]">
        <span>
          اجرای شمارهٔ{' '}
          <strong className="tabular-nums text-[#F4F1EA]">{formatFaNumber(runNumber)}</strong>
        </span>
        <span>
          رقم هدف:{' '}
          <span dir="ltr" className="font-mono font-bold text-amber-300">
            {targetDigit}
          </span>{' '}
          · ارقام بررسی‌شده:{' '}
          <strong data-testid="ch3-single-examined" className="tabular-nums text-[#F4F1EA]">
            {formatFaNumber(length)}
          </strong>
        </span>
      </div>

      {length <= 70 ? (
        <div
          dir="ltr"
          data-testid="ch3-single-stream"
          aria-label={`دنباله تصادفی دهدهی به طول ${length}`}
          className="max-h-52 overflow-y-auto rounded-xl border border-slate-800/90 bg-[#070A12] p-3 font-mono text-sm sm:text-base tabular-nums select-none flex flex-wrap gap-1.5"
        >
          {digits.split('').map((d, idx) => {
            const isTarget = d === targetDigit;
            const isFirstMatch = idx === inspection.firstMatchIndex;
            return (
              <span
                key={idx}
                className={`inline-flex h-8 w-7 sm:h-9 sm:w-8 items-center justify-center rounded-md transition-colors ${
                  isFirstMatch
                    ? 'bg-amber-400 text-slate-950 font-bold ring-2 ring-[#F4F1EA]/80'
                    : isTarget
                    ? 'bg-amber-400/25 text-amber-200 border border-amber-400/60 font-semibold'
                    : 'bg-slate-900/80 text-[#C7CDD8]'
                }`}
              >
                {d}
              </span>
            );
          })}
          {!found && length < MAX_SINGLE_LEN && (
            <span className="inline-flex h-8 sm:h-9 items-center px-2 text-slate-600 text-xs">
              …
            </span>
          )}
        </div>
      ) : (
        <CenteredDigitRibbon
          digits={digits}
          highlightStart={inspection.firstMatchIndex >= 0 ? inspection.firstMatchIndex : null}
          highlightLength={1}
          cursorIndex={!found && digits.length > 0 ? digits.length - 1 : null}
          reducedMotion={reducedMotion}
          testId="ch3-single-stream"
        />
      )}
    </div>
  );

  const controls = (
    <div className="space-y-4">
      <div className="space-y-2">
        <p className="text-xs text-[#939CAD]">رقم موردنظرت را انتخاب کن (۰ تا ۹):</p>
        <div role="group" aria-label="انتخاب رقم هدف بین ۰ تا ۹" className="flex flex-wrap gap-1.5">
          {DIGITS.map((d) => {
            const active = targetDigit === d;
            return (
              <button
                key={d}
                type="button"
                dir="ltr"
                aria-pressed={active}
                onClick={() => selectDigit(d)}
                className={`h-11 w-10 rounded-lg border font-mono text-sm font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  active
                    ? 'border-amber-400 bg-amber-400 text-slate-950'
                    : 'border-slate-700/90 bg-[#070A12] text-[#C7CDD8] hover:border-slate-500 hover:text-[#F4F1EA]'
                }`}
              >
                {d}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() =>
            setSceneState({
              targetDigit,
              guess: guess ?? 'try-and-see',
              length: found && length >= MAX_SINGLE_LEN ? 5 : length,
              runNumber,
              isAutoPlaying: !isAutoPlaying,
              beat: Math.max(beat, STORY_BEAT.EXPERIMENT),
            })
          }
          disabled={length >= MAX_SINGLE_LEN && !isAutoPlaying}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-400 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-300 transition-colors min-h-[44px] disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          {isAutoPlaying ? (
            <Pause className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Play className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{isAutoPlaying ? 'توقف' : found ? 'ادامه دنباله' : 'پخش خودکار تا پیدا شدن'}</span>
        </button>

        <button
          type="button"
          disabled={isAutoPlaying || length >= MAX_SINGLE_LEN}
          onClick={() => extendBy(1)}
          className="rounded-xl border border-slate-700 bg-[#070A12] px-3.5 py-2.5 text-sm font-medium text-[#F4F1EA] hover:border-slate-500 transition-colors min-h-[44px] tabular-nums disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          +۱ رقم
        </button>

        <button
          type="button"
          disabled={isAutoPlaying || length >= MAX_SINGLE_LEN}
          onClick={() => extendBy(5)}
          className="rounded-xl border border-slate-700 bg-[#070A12] px-3.5 py-2.5 text-sm font-medium text-[#F4F1EA] hover:border-slate-500 transition-colors min-h-[44px] tabular-nums disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          +۵ رقم
        </button>

        <button
          type="button"
          disabled={isAutoPlaying || length >= MAX_SINGLE_LEN}
          onClick={() => extendBy(20)}
          className="rounded-xl border border-slate-700 bg-[#070A12] px-3.5 py-2.5 text-sm font-medium text-[#F4F1EA] hover:border-slate-500 transition-colors min-h-[44px] tabular-nums disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          +۲۰ رقم
        </button>

        <button
          type="button"
          onClick={startNewRun}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#070A12] px-3.5 py-2.5 text-xs sm:text-sm font-medium text-[#C7CDD8] hover:border-amber-400/60 hover:text-[#F4F1EA] transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          <RefreshCw className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
          <span>دنبالهٔ تازه</span>
        </button>
      </div>
    </div>
  );

  const readout = found ? (
    <span>
      پیدا شد! رقم <span dir="ltr" className="font-mono font-bold text-amber-300">{targetDigit}</span>{' '}
      برای اولین بار در جایگاه{' '}
      <strong data-testid="ch3-single-first-pos" className="text-emerald-300 tabular-nums">
        {formatFaNumber(inspection.firstPosition1Based!)}
      </strong>{' '}
      دیده شد (کل مشاهده‌ها تا اینجا: {formatFaNumber(inspection.totalMatches)} بار).
    </span>
  ) : hitCeilingUnfound ? (
    <span>
      در همین محدوده بررسی‌شده ({formatFaNumber(length)} رقم) پیدا نشد — با «دنبالهٔ تازه» آزمایش
      جدید بساز.
    </span>
  ) : (
    <span>
      در <span className="tabular-nums">{formatFaNumber(length)}</span> رقم اول هنوز{' '}
      <span dir="ltr" className="font-mono font-bold text-rose-300">
        {targetDigit}
      </span>{' '}
      نیامده — دنباله را کمی جلوتر ببر تا ببینی کجا ظاهر می‌شود.
    </span>
  );

  return (
    <StoryScene
      eyebrow="فصل ۳ · چقدر باید منتظر بمانیم؟"
      question="فکر می‌کنی برای پیدا کردن این رقم چقدر باید صبر کنیم؟"
      lead="اینجا ارقام ۰ تا ۹ یکی‌یکی و با شانس برابر از راه می‌رسند. یک رقم را نشان کن و ببین چند گام تا دیدنش طول می‌کشد."
      beat={beat}
      onBeatChange={(nextBeat) =>
        setSceneState((prev) => ({
          targetDigit: prev?.targetDigit ?? '7',
          guess: prev?.guess ?? null,
          length: prev?.length ?? 5,
          runNumber: prev?.runNumber ?? 1,
          isAutoPlaying: false,
          beat: nextBeat,
        }))
      }
      prediction={{
        heading: 'حدس تو برای یک رقمِ تکی (مثلاً 7) چیست؟',
        options: GUESS_OPTIONS,
        selectedId: guess,
        advanceOnSelect: false,
        onSelect: (picked) => {
          setSceneState({
            targetDigit,
            guess: picked,
            length,
            runNumber,
            isAutoPlaying: false,
            beat: Math.max(beat, STORY_BEAT.EXPERIMENT),
          });
        },
        columns: 3,
      }}
      experimentHeading={null}
      experiment={
        <ExperimentBox
          goal="انتظار برای پیدا شدن یک رقم (۰ تا ۹)"
          prompt="مدل شبیه‌سازی: در هر گام یکی از ۱۰ رقم ۰ تا ۹ به طور مستقل و با شانس برابر ۱ از ۱۰ تولید می‌شود."
          visual={visual}
          controls={controls}
          result={readout}
          resultTone={found ? 'correct' : 'active'}
          onReset={
            length !== 5 || runNumber !== 1
              ? () =>
                  setSceneState({
                    targetDigit,
                    guess,
                    length: 5,
                    runNumber: 1,
                    isAutoPlaying: false,
                    beat: Math.max(beat, STORY_BEAT.EXPERIMENT),
                  })
              : undefined
          }
          resetLabel="بازگشت به ۵ رقم"
          deepDiveLabel="بیشتر بدانیم"
          deepDive={
            <p>
              چون در هر خانه ۱۰ رقم ممکن (<span dir="ltr" className="font-mono">0–9</span>) وجود
              دارد و هر رقم به طور مستقل و هم‌شانس انتخاب می‌شود، به‌طور میانگین هر ۱۰ رقم یک بار
              رقمِ دلخواه ظاهر می‌شود — ولی در تک‌اجراها ممکن است همان رقم ۱ یا برعکس ۲۰ رقم بعد سر و
              کله‌اش پیدا شود.
            </p>
          }
        />
      }
      result={null}
      discoveryTitle="یک رقم معمولاً خیلی معطل نمی‌کند"
      discoveryTone="discovery"
      discovery={
        <p>
          وقتی دنبال فقط <strong>یک</strong> رقم مثل{' '}
          <span dir="ltr" className="font-mono text-[#F4F1EA]">
            {targetDigit}
          </span>{' '}
          می‌گردی، تقریباً همیشه زود پیدایش می‌شود — البته نه همیشه در یک جای ثابت؛ برای همین{' '}
          <button
            type="button"
            onClick={startNewRun}
            className="underline decoration-amber-400/60 underline-offset-4 text-amber-300 hover:text-amber-200"
          >
            دنبالهٔ تازه
          </button>{' '}
          جای دیگری پیدایش می‌کند.
        </p>
      }
      onContinue={() => {
        setSceneState({
          targetDigit,
          guess,
          length,
          runNumber,
          isAutoPlaying: false,
          beat: Math.max(beat, STORY_BEAT.DISCOVERY),
        });
        markCompleted();
        goNext();
      }}
      continueLabel={sceneMeta.continueLabel ?? 'حالا یک عدد چندرقمی پیدا کن'}
      reducedMotion={reducedMotion}
      testId="scene-ch3-wait-single-digit"
    />
  );
};

export default Ch3WaitSingleDigitScene;
