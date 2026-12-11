import React, { useEffect, useMemo, useRef } from 'react';
import { Pause, Play, RefreshCw } from 'lucide-react';
import type { SceneComponentProps } from '../../../experience/types';
import { STORY_BEAT } from '../../../experience/storyFlow';
import {
  formatStreamNameWithRun,
  generateDeterministicDigitStreamPrefix,
  inspectStreamForPattern,
  sanitizeStreamPattern,
} from '../../../lib/infinityLab';
import { formatFaNumber } from '../../../lib/persianFormat';
import {
  CenteredDigitRibbon,
  ExperimentBox,
  StoryScene,
  VisualComparison,
  type ChoiceOption,
  type ComparisonRow,
} from '../../stage';

type MultiGuess = 'similar' | 'much-longer' | 'never';

interface Ch3MultiDigitState {
  pattern: string;
  customInput: string;
  guess: MultiGuess | null;
  length: number;
  runNumber: number;
  isAutoPlaying: boolean;
  beat: number;
}

const PRESETS = ['725', '123', '777', '007'] as const;
const MAX_MULTI_LEN = 25_000;
const BASE_STREAM = 'ch3-wait-multi-v1';

const GUESS_OPTIONS: readonly ChoiceOption<MultiGuess>[] = [
  { id: 'similar', label: 'کمی بیشتر — شاید چند ده رقم' },
  { id: 'much-longer', label: 'خیلی بیشتر — احتمالاً صدها یا هزاران رقم' },
  { id: 'never', label: 'اصلاً سه رقم خاص کنار هم نمی‌آید' },
];

const Ch3WaitMultiDigitScene: React.FC<SceneComponentProps<Ch3MultiDigitState>> = ({
  sceneMeta,
  experiment,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
  reducedMotion,
}) => {
  const pattern =
    sceneState?.pattern && sceneState.pattern.length > 0 ? sceneState.pattern : '725';
  const customInput = sceneState?.customInput ?? pattern;
  const guess = sceneState?.guess ?? null;
  const length = Math.max(0, Math.min(MAX_MULTI_LEN, sceneState?.length ?? 60));
  const runNumber = sceneState?.runNumber ?? 1;
  const isAutoPlaying = sceneState?.isAutoPlaying ?? false;
  const beat = sceneState?.beat ?? STORY_BEAT.PREDICT;

  const anchorSingleDigit = pattern[0] ?? '7';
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

  const singleInspection = useMemo(
    () => inspectStreamForPattern(digits, anchorSingleDigit),
    [digits, anchorSingleDigit]
  );
  const multiInspection = useMemo(
    () => inspectStreamForPattern(digits, pattern),
    [digits, pattern]
  );

  const foundMulti = multiInspection.totalMatches > 0;
  const hitCeilingUnfound = !foundMulti && length >= MAX_MULTI_LEN;

  useEffect(() => {
    if (!isAutoPlaying) return;
    const step = reducedMotion ? 1200 : 400;
    const intervalMs = reducedMotion ? 150 : 85;

    const timer = window.setInterval(() => {
      setSceneState((prev) => {
        const curPattern = prev?.pattern && prev.pattern.length > 0 ? prev.pattern : '725';
        const curLen = prev?.length ?? 60;
        const curRun = prev?.runNumber ?? 1;
        const curStreamKey = formatStreamNameWithRun(BASE_STREAM, curRun);
        const curKey = `${experiment.seed}:${curStreamKey}`;

        if (curLen >= MAX_MULTI_LEN) {
          return {
            pattern: curPattern,
            customInput: prev?.customInput ?? curPattern,
            guess: prev?.guess ?? 'much-longer',
            length: MAX_MULTI_LEN,
            runNumber: curRun,
            isAutoPlaying: false,
            beat: Math.max(prev?.beat ?? STORY_BEAT.EXPERIMENT, STORY_BEAT.DISCOVERY),
          };
        }

        const nextLen = Math.min(MAX_MULTI_LEN, curLen + step);
        const nextDigits = generateDeterministicDigitStreamPrefix({
          seed: experiment.seed,
          streamName: curStreamKey,
          length: nextLen,
          existingPrefix: cacheRef.current.cacheKey === curKey ? cacheRef.current.digits : '',
        });
        cacheRef.current = { cacheKey: curKey, digits: nextDigits };

        const hitIdx = nextDigits.indexOf(curPattern);
        if (hitIdx !== -1 && curLen < hitIdx + curPattern.length) {
          const revealLen = Math.min(nextLen, Math.max(curLen, hitIdx + curPattern.length + 6));
          return {
            pattern: curPattern,
            customInput: prev?.customInput ?? curPattern,
            guess: prev?.guess ?? 'much-longer',
            length: revealLen,
            runNumber: curRun,
            isAutoPlaying: false,
            beat: Math.max(prev?.beat ?? STORY_BEAT.EXPERIMENT, STORY_BEAT.DISCOVERY),
          };
        }

        return {
          pattern: curPattern,
          customInput: prev?.customInput ?? curPattern,
          guess: prev?.guess ?? 'much-longer',
          length: nextLen,
          runNumber: curRun,
          isAutoPlaying: nextLen < MAX_MULTI_LEN,
          beat:
            nextLen >= 1000
              ? Math.max(prev?.beat ?? STORY_BEAT.EXPERIMENT, STORY_BEAT.DISCOVERY)
              : Math.max(prev?.beat ?? STORY_BEAT.EXPERIMENT, STORY_BEAT.RESULT),
        };
      });
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [isAutoPlaying, experiment.seed, reducedMotion, setSceneState]);

  useEffect(() => {
    if (foundMulti || length >= 1000) {
      markCompleted();
    }
  }, [foundMulti, length, markCompleted]);

  const extendBy = (delta: number) => {
    const nextLen = Math.min(MAX_MULTI_LEN, length + delta);
    const nextDigits = generateDeterministicDigitStreamPrefix({
      seed: experiment.seed,
      streamName: streamKey,
      length: nextLen,
      existingPrefix: digits,
    });
    const nowFound = nextDigits.includes(pattern);
    setSceneState({
      pattern,
      customInput,
      guess: guess ?? 'much-longer',
      length: nextLen,
      runNumber,
      isAutoPlaying: false,
      beat:
        nowFound || nextLen >= 1000
          ? Math.max(beat, STORY_BEAT.DISCOVERY)
          : Math.max(beat, STORY_BEAT.RESULT),
    });
    if (nowFound || nextLen >= 1000) markCompleted();
  };

  const singlePos = singleInspection.firstPosition1Based;
  const multiPos = multiInspection.firstPosition1Based;
  const maxBarPos = Math.max(10, length, multiPos ?? length);

  const comparisonRows: ComparisonRow[] = [
    {
      id: 'single',
      label: `۱ رقم («${anchorSingleDigit}»)`,
      valueLabel:
        singlePos !== null ? `جایگاه ${formatFaNumber(singlePos)}` : 'در این محدوده پیدا نشد',
      percent: singlePos !== null ? Math.max(3, (singlePos / maxBarPos) * 100) : 100,
      tone: singlePos !== null ? 'correct' : 'muted',
    },
    {
      id: 'multi',
      label: `${formatFaNumber(pattern.length)} رقم («${pattern}»)`,
      valueLabel:
        multiPos !== null
          ? `جایگاه ${formatFaNumber(multiPos)}`
          : `تا ${formatFaNumber(length)} رقم پیدا نشد`,
      percent: multiPos !== null ? Math.max(4, (multiPos / maxBarPos) * 100) : 100,
      tone: multiPos !== null ? 'discovery' : 'muted',
    },
  ];

  const visual = (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#939CAD]">
        <span>
          اجرای شمارهٔ{' '}
          <strong className="tabular-nums text-[#F4F1EA]">{formatFaNumber(runNumber)}</strong>
        </span>
        <span>
          ارقام بررسی‌شده:{' '}
          <strong data-testid="ch3-multi-examined" className="tabular-nums text-[#F4F1EA]">
            {formatFaNumber(length)}
          </strong>{' '}
          / {formatFaNumber(MAX_MULTI_LEN)}
        </span>
      </div>

      <CenteredDigitRibbon
        digits={digits}
        highlightStart={multiInspection.firstMatchIndex >= 0 ? multiInspection.firstMatchIndex : null}
        highlightLength={pattern.length}
        cursorIndex={!foundMulti && digits.length > 0 ? digits.length - 1 : null}
        reducedMotion={reducedMotion}
        testId="ch3-multi-ribbon"
      />

      <div className="rounded-xl border border-slate-800/80 bg-[#070A12] p-3.5 sm:p-4">
        <VisualComparison
          title="مقایسهٔ محل اولین مشاهده در همین دنباله (میلهٔ کوتاه‌تر یعنی انتظار کمتر):"
          rows={comparisonRows}
        />
      </div>
    </div>
  );

  const controls = (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {PRESETS.map((p) => {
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
                  length: 60,
                  runNumber,
                  isAutoPlaying: false,
                  beat: Math.max(beat, STORY_BEAT.EXPERIMENT),
                })
              }
              className={`rounded-lg border px-3.5 py-2 font-mono text-sm tabular-nums transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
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
            maxLength={4}
            dir="ltr"
            value={customInput}
            onChange={(e) => {
              const cleaned = sanitizeStreamPattern(e.target.value, 4);
              setSceneState({
                pattern: cleaned.length > 0 ? cleaned : pattern,
                customInput: cleaned,
                guess,
                length: 60,
                runNumber,
                isAutoPlaying: false,
                beat: Math.max(beat, STORY_BEAT.EXPERIMENT),
              });
            }}
            placeholder="725"
            aria-label="الگوی چندرقمی دلخواه تا ۴ رقم"
            className="w-24 rounded-lg border border-slate-700 bg-[#070A12] px-3 py-2 text-center font-mono text-sm text-[#F4F1EA] min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() =>
            setSceneState({
              pattern,
              customInput,
              guess: guess ?? 'much-longer',
              length: length >= MAX_MULTI_LEN ? 60 : length,
              runNumber,
              isAutoPlaying: !isAutoPlaying,
              beat: Math.max(beat, STORY_BEAT.EXPERIMENT),
            })
          }
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-400 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-300 transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          {isAutoPlaying ? (
            <Pause className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Play className="h-4 w-4" aria-hidden="true" />
          )}
          <span>
            {isAutoPlaying
              ? 'توقف'
              : foundMulti
              ? 'جستجوی جلوتر'
              : 'پخش خودکار تا پیدا شدن'}
          </span>
        </button>

        <button
          type="button"
          disabled={isAutoPlaying || length >= MAX_MULTI_LEN}
          onClick={() => extendBy(100)}
          className="rounded-xl border border-slate-700 bg-[#070A12] px-3.5 py-2.5 text-sm font-medium text-[#F4F1EA] hover:border-slate-500 transition-colors min-h-[44px] tabular-nums disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          +۱۰۰
        </button>

        <button
          type="button"
          disabled={isAutoPlaying || length >= MAX_MULTI_LEN}
          onClick={() => extendBy(500)}
          className="rounded-xl border border-slate-700 bg-[#070A12] px-3.5 py-2.5 text-sm font-medium text-[#F4F1EA] hover:border-slate-500 transition-colors min-h-[44px] tabular-nums disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          +۵۰۰
        </button>

        <button
          type="button"
          disabled={isAutoPlaying || length >= MAX_MULTI_LEN}
          onClick={() => extendBy(2500)}
          className="rounded-xl border border-slate-700 bg-[#070A12] px-3.5 py-2.5 text-sm font-medium text-[#F4F1EA] hover:border-slate-500 transition-colors min-h-[44px] tabular-nums disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          +۲٬۵۰۰
        </button>

        <button
          type="button"
          onClick={() =>
            setSceneState({
              pattern,
              customInput,
              guess: guess ?? 'much-longer',
              length: 60,
              runNumber: runNumber + 1,
              isAutoPlaying: false,
              beat: Math.max(beat, STORY_BEAT.RESULT),
            })
          }
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#070A12] px-3.5 py-2.5 text-xs sm:text-sm font-medium text-[#C7CDD8] hover:border-amber-400/60 hover:text-[#F4F1EA] transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          <RefreshCw className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
          <span>اجرای تازه</span>
        </button>
      </div>
    </div>
  );

  const readout = foundMulti ? (
    <span>
      پیدا شد! الگوی{' '}
      <span dir="ltr" className="font-mono font-bold text-amber-300">
        {pattern}
      </span>{' '}
      در جایگاه{' '}
      <strong data-testid="ch3-multi-first-pos" className="text-emerald-300 tabular-nums">
        {formatFaNumber(multiPos!)}
      </strong>{' '}
      ظاهر شد — در حالی که رقمِ تکیِ{' '}
      <span dir="ltr" className="font-mono text-emerald-300">
        {anchorSingleDigit}
      </span>{' '}
      در جایگاه{' '}
      <strong className="tabular-nums text-[#F4F1EA]">
        {singlePos !== null ? formatFaNumber(singlePos) : '—'}
      </strong>{' '}
      آمده بود.
    </span>
  ) : hitCeilingUnfound ? (
    <span>
      الگوی <span dir="ltr" className="font-mono font-bold text-amber-300">{pattern}</span> در همین
      محدوده بررسی‌شده ({formatFaNumber(length)} رقم) پیدا نشد — یک «اجرای تازه» امتحان کن.
    </span>
  ) : (
    <span>
      تا رقم <span className="tabular-nums">{formatFaNumber(length)}</span>، رقمِ{' '}
      <span dir="ltr" className="font-mono text-emerald-300">
        {anchorSingleDigit}
      </span>{' '}
      {singlePos !== null ? `در جایگاه ${formatFaNumber(singlePos)} پیدا شده،` : 'هنوز نیامده،'} اما{' '}
      <span dir="ltr" className="font-mono font-bold text-rose-300">
        {pattern}
      </span>{' '}
      در همین محدوده بررسی‌شده پیدا نشد.
    </span>
  );

  return (
    <StoryScene
      eyebrow="فصل ۳ · انتظار برای چند رقم کنار هم"
      question="حالا یک عدد چندرقمی پیدا کن!"
      lead="یک رقمِ تکی سریع دیده می‌شود. اما اگر بخواهیم سه رقمِ مشخص دقیقاً پشت‌سرهم کنار هم قرار بگیرند — مثل 725 — چقدر باید صبر کنیم؟"
      beat={beat}
      onBeatChange={(nextBeat) =>
        setSceneState((prev) => ({
          pattern: prev?.pattern ?? '725',
          customInput: prev?.customInput ?? '725',
          guess: prev?.guess ?? null,
          length: prev?.length ?? 60,
          runNumber: prev?.runNumber ?? 1,
          isAutoPlaying: false,
          beat: nextBeat,
        }))
      }
      prediction={{
        heading: 'برای دیدن «725» در برابر «7»، به نظرت چقدر زمان لازم است؟',
        options: GUESS_OPTIONS,
        selectedId: guess,
        advanceOnSelect: false,
        onSelect: (picked) =>
          setSceneState({
            pattern,
            customInput,
            guess: picked,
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
          goal="مقایسهٔ انتظار یک رقم با یک عدد چندرقمی در همان دنباله"
          prompt="هر دو الگو در یک جریان واحدِ ارقام ۰ تا ۹ جستجو می‌شوند تا مقایسه منصفانه باشد."
          visual={visual}
          controls={controls}
          result={readout}
          resultTone={foundMulti ? 'correct' : 'active'}
          onReset={
            length !== 60 || runNumber !== 1
              ? () =>
                  setSceneState({
                    pattern,
                    customInput,
                    guess,
                    length: 60,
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
              برای پیدا شدن یک رقم مثل <span dir="ltr" className="font-mono">7</span>، در هر خانه ۱
              حالت از ۱۰ حالت موافق است؛ اما برای سه‌رقمی شدن مثل{' '}
              <span dir="ltr" className="font-mono">725</span>، در یک جایگاه ثابت فقط ۱ ترکیب از{' '}
              <span className="tabular-nums">۱٬۰۰۰</span> ترکیبِ سه‌رقمی ممکن (<span dir="ltr" className="font-mono">10 × 10 × 10</span>) جواب می‌دهد.
            </p>
          }
        />
      }
      result={null}
      discoveryTitle="هر رقمِ اضافه، انتظار را جهشی بزرگ می‌کند"
      discoveryTone="discovery"
      discovery={
        <p>
          برای <span dir="ltr" className="font-mono text-[#F4F1EA]">{anchorSingleDigit}</span> فقط یک
          خانه کافی است؛ اما برای{' '}
          <span dir="ltr" className="font-mono text-[#F4F1EA]">{pattern}</span> باید چند رقم
          پشت‌سرهم درست دربیایند. پس در یک دنباله تصادفی، الگوهای چندرقمی خیلی دیرتر از الگوهای تکی
          سر و کله‌شان پیدا می‌شود.
        </p>
      }
      onContinue={() => {
        setSceneState({
          pattern,
          customInput,
          guess,
          length,
          runNumber,
          isAutoPlaying: false,
          beat: Math.max(beat, STORY_BEAT.DISCOVERY),
        });
        markCompleted();
        goNext();
      }}
      continueLabel={sceneMeta.continueLabel ?? 'سراغ الگوی کمیاب‌تر برویم'}
      reducedMotion={reducedMotion}
      testId="scene-ch3-wait-multi-digit"
    />
  );
};

export default Ch3WaitMultiDigitScene;
