import React, { useEffect, useMemo, useRef } from 'react';
import { Pause, Play, RefreshCw } from 'lucide-react';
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
  CenteredDigitRibbon,
  ExperimentBox,
  StoryScene,
  type ChoiceOption,
} from '../../stage';

type MessageGuess = 'eventually-yes' | 'too-ordered' | 'never-in-finite';

interface Ch4HiddenMessageState {
  pattern: string;
  customInput: string;
  guess: MessageGuess | null;
  length: number;
  runNumber: number;
  isAutoPlaying: boolean;
  beat: number;
}

const PRESETS = [
  { pattern: '12345', note: '۵ رقم' },
  { pattern: '2026', note: '۴ رقم' },
  { pattern: '777', note: '۳ رقم' },
  { pattern: '007', note: '۳ رقم' },
] as const;

const BASE_STREAM = 'ch4-hidden-message-v1';

const GUESS_OPTIONS: readonly ChoiceOption<MessageGuess>[] = [
  { id: 'eventually-yes', label: 'بله — اگر به اندازهٔ کافی فرصت بدهیم ممکن است بیاید' },
  { id: 'too-ordered', label: 'نه — چون زیادی مرتب و شبیه یک پیام است' },
  { id: 'never-in-finite', label: 'فقط یک دنبالهٔ خاص چنین الگویی می‌سازد' },
];

const Ch4HiddenMessageScene: React.FC<SceneComponentProps<Ch4HiddenMessageState>> = ({
  sceneMeta,
  experiment,
  experimentActions,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
  reducedMotion,
}) => {
  const pattern =
    sceneState?.pattern && sceneState.pattern.length > 0 ? sceneState.pattern : '12345';
  const customInput = sceneState?.customInput ?? pattern;
  const guess = sceneState?.guess ?? null;
  const length = Math.max(0, Math.min(MAX_DECIMAL_WAIT_SCAN_LENGTH, sceneState?.length ?? 500));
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
    () => inspectStreamForPattern(digits, pattern),
    [digits, pattern]
  );

  const found = inspection.totalMatches > 0;
  const hitCeilingUnfound = !found && length >= MAX_DECIMAL_WAIT_SCAN_LENGTH;

  useEffect(() => {
    if (!isAutoPlaying) return;
    const step = reducedMotion ? 16_000 : 8_000;
    const intervalMs = reducedMotion ? 170 : 95;

    const timer = window.setInterval(() => {
      setSceneState((prev) => {
        const curPattern = prev?.pattern && prev.pattern.length > 0 ? prev.pattern : '12345';
        const curLen = prev?.length ?? 500;
        const curRun = prev?.runNumber ?? 1;
        const curStreamKey = formatStreamNameWithRun(BASE_STREAM, curRun);
        const curKey = `${experiment.seed}:${curStreamKey}`;

        if (curLen >= MAX_DECIMAL_WAIT_SCAN_LENGTH) {
          return {
            pattern: curPattern,
            customInput: prev?.customInput ?? curPattern,
            guess: prev?.guess ?? 'eventually-yes',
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

        const hitIdx = nextDigits.indexOf(curPattern);
        if (hitIdx !== -1 && curLen < hitIdx + curPattern.length) {
          const revealLen = Math.min(nextLen, Math.max(curLen, hitIdx + curPattern.length + 6));
          return {
            pattern: curPattern,
            customInput: prev?.customInput ?? curPattern,
            guess: prev?.guess ?? 'eventually-yes',
            length: revealLen,
            runNumber: curRun,
            isAutoPlaying: false,
            beat: Math.max(prev?.beat ?? STORY_BEAT.EXPERIMENT, STORY_BEAT.DISCOVERY),
          };
        }

        return {
          pattern: curPattern,
          customInput: prev?.customInput ?? curPattern,
          guess: prev?.guess ?? 'eventually-yes',
          length: nextLen,
          runNumber: curRun,
          isAutoPlaying: nextLen < MAX_DECIMAL_WAIT_SCAN_LENGTH,
          beat:
            nextLen >= 10_000
              ? Math.max(prev?.beat ?? STORY_BEAT.EXPERIMENT, STORY_BEAT.DISCOVERY)
              : Math.max(prev?.beat ?? STORY_BEAT.EXPERIMENT, STORY_BEAT.RESULT),
        };
      });
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [isAutoPlaying, experiment.seed, reducedMotion, setSceneState]);

  useEffect(() => {
    if (found || length >= 10_000 || runNumber > 1) {
      markCompleted();
    }
  }, [found, length, runNumber, markCompleted]);

  const extendBy = (delta: number) => {
    const nextLen = Math.min(MAX_DECIMAL_WAIT_SCAN_LENGTH, length + delta);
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
      guess: guess ?? 'eventually-yes',
      length: nextLen,
      runNumber,
      isAutoPlaying: false,
      beat:
        nowFound || nextLen >= 10_000
          ? Math.max(beat, STORY_BEAT.DISCOVERY)
          : Math.max(beat, STORY_BEAT.RESULT),
    });
    if (nowFound || nextLen >= 10_000) markCompleted();
  };

  const applyPattern = (nextPattern: string, nextInput = nextPattern) => {
    experimentActions.setStreamTargetPattern(nextPattern);
    setSceneState({
      pattern: nextPattern,
      customInput: nextInput,
      guess,
      length: 500,
      runNumber,
      isAutoPlaying: false,
      beat: Math.max(beat, STORY_BEAT.EXPERIMENT),
    });
  };

  const visual = (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#939CAD]">
        <span>
          اجرای شمارهٔ{' '}
          <strong className="tabular-nums text-[#F4F1EA]">{formatFaNumber(runNumber)}</strong>
        </span>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
          <span>
            ارقام بررسی‌شده:{' '}
            <strong data-testid="ch4-msg-examined" className="text-[#F4F1EA]">
              {formatFaNumber(length)}
            </strong>{' '}
            / {formatFaNumber(MAX_DECIMAL_WAIT_SCAN_LENGTH)}
          </span>
          <span>
            جایگاه‌های کاندید:{' '}
            <strong className="text-[#C7CDD8]">
              {formatFaNumber(inspection.candidatePositions)}
            </strong>
          </span>
        </div>
      </div>

      <CenteredDigitRibbon
        digits={digits}
        highlightStart={inspection.firstMatchIndex >= 0 ? inspection.firstMatchIndex : null}
        highlightLength={pattern.length}
        cursorIndex={!found && digits.length > 0 ? digits.length - 1 : null}
        reducedMotion={reducedMotion}
        testId="ch4-msg-ribbon"
      />
    </div>
  );

  const controls = (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {PRESETS.map((item) => {
          const active = pattern === item.pattern;
          return (
            <button
              key={item.pattern}
              type="button"
              aria-pressed={active}
              onClick={() => applyPattern(item.pattern)}
              className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs sm:text-sm transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                active
                  ? 'border-amber-400 bg-amber-400/18 text-amber-200 font-bold'
                  : 'border-slate-700/90 bg-[#070A12] text-[#C7CDD8] hover:border-slate-500 hover:text-[#F4F1EA]'
              }`}
            >
              <span dir="ltr" className="font-mono">
                {item.pattern}
              </span>
              <span className="text-[11px] text-[#939CAD]">{item.note}</span>
            </button>
          );
        })}

        <label className="inline-flex items-center gap-2 text-xs text-[#939CAD]">
          <span>الگوی کوتاه خودت:</span>
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            dir="ltr"
            value={customInput}
            onChange={(e) => {
              const cleaned = sanitizeStreamPattern(e.target.value, 6);
              if (cleaned.length > 0) {
                experimentActions.setStreamTargetPattern(cleaned);
              }
              setSceneState({
                pattern: cleaned.length > 0 ? cleaned : pattern,
                customInput: cleaned,
                guess,
                length: 500,
                runNumber,
                isAutoPlaying: false,
                beat: Math.max(beat, STORY_BEAT.EXPERIMENT),
              });
            }}
            placeholder="12345"
            aria-label="الگوی دلخواه تا ۶ رقم"
            className="w-28 rounded-lg border border-slate-700 bg-[#070A12] px-3 py-2 text-center font-mono text-sm text-[#F4F1EA] min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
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
              guess: guess ?? 'eventually-yes',
              length: length >= MAX_DECIMAL_WAIT_SCAN_LENGTH ? 500 : length,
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
              : found
              ? 'ادامه جستجو تا ۲۵۰٬۰۰۰'
              : 'گسترش خودکار دنباله'}
          </span>
        </button>

        <button
          type="button"
          disabled={isAutoPlaying || length >= MAX_DECIMAL_WAIT_SCAN_LENGTH}
          onClick={() => extendBy(1000)}
          className="rounded-xl border border-slate-700 bg-[#070A12] px-3.5 py-2.5 text-sm font-medium text-[#F4F1EA] hover:border-slate-500 transition-colors min-h-[44px] tabular-nums disabled:opacity-45"
        >
          +۱٬۰۰۰
        </button>

        <button
          type="button"
          disabled={isAutoPlaying || length >= MAX_DECIMAL_WAIT_SCAN_LENGTH}
          onClick={() => extendBy(10_000)}
          className="rounded-xl border border-slate-700 bg-[#070A12] px-3.5 py-2.5 text-sm font-medium text-[#F4F1EA] hover:border-slate-500 transition-colors min-h-[44px] tabular-nums disabled:opacity-45"
        >
          +۱۰٬۰۰۰
        </button>

        <button
          type="button"
          disabled={isAutoPlaying || length >= MAX_DECIMAL_WAIT_SCAN_LENGTH}
          onClick={() => extendBy(50_000)}
          className="rounded-xl border border-slate-700 bg-[#070A12] px-3.5 py-2.5 text-sm font-medium text-[#F4F1EA] hover:border-slate-500 transition-colors min-h-[44px] tabular-nums disabled:opacity-45"
        >
          +۵۰٬۰۰۰
        </button>

        <button
          type="button"
          onClick={() =>
            setSceneState({
              pattern,
              customInput,
              guess: guess ?? 'eventually-yes',
              length: 500,
              runNumber: runNumber + 1,
              isAutoPlaying: false,
              beat: Math.max(beat, STORY_BEAT.RESULT),
            })
          }
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#070A12] px-3.5 py-2.5 text-xs sm:text-sm font-medium text-[#C7CDD8] hover:border-amber-400/60 hover:text-[#F4F1EA] transition-colors min-h-[44px]"
        >
          <RefreshCw className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
          <span>اجرای تازه</span>
        </button>
      </div>
    </div>
  );

  const readout = found ? (
    <span>
      پیدا شد! الگوی{' '}
      <span dir="ltr" className="font-mono font-bold text-amber-300">
        {pattern}
      </span>{' '}
      برای اولین بار در جایگاه{' '}
      <strong data-testid="ch4-msg-first-pos" className="text-emerald-300 tabular-nums">
        {formatFaNumber(inspection.firstPosition1Based!)}
      </strong>{' '}
      از دنباله ظاهر شد (کل مشاهده‌ها: {formatFaNumber(inspection.totalMatches)} بار).
    </span>
  ) : hitCeilingUnfound ? (
    <span>
      الگوی <span dir="ltr" className="font-mono font-bold text-amber-300">{pattern}</span> تا سقف{' '}
      <span className="tabular-nums">{formatFaNumber(length)}</span> رقم در همین محدوده بررسی‌شده
      پیدا نشد — یک «اجرای تازه» امتحان کن تا فرصت‌های جدید ببینی.
    </span>
  ) : (
    <span>
      در <span className="tabular-nums">{formatFaNumber(length)}</span> رقم فعلی، الگوی{' '}
      <span dir="ltr" className="font-mono font-bold text-rose-300">
        {pattern}
      </span>{' '}
      در همین محدوده بررسی‌شده پیدا نشد — طول دنباله را بزرگ‌تر کن.
    </span>
  );

  return (
    <StoryScene
      eyebrow="فصل ۴ · در یک دنباله تصادفی چه چیزی پنهان است؟"
      question="یک پیام کوتاه بساز"
      lead="یک الگوی محدود مثل «12345» یا کد کوتاه خودت را بساز و ببین در یک دنباله تصادفیِ روبه‌رشد چه زمانی ممکن است سر و کله‌اش پیدا شود."
      beat={beat}
      onBeatChange={(nextBeat) =>
        setSceneState((prev) => ({
          pattern: prev?.pattern ?? '12345',
          customInput: prev?.customInput ?? '12345',
          guess: prev?.guess ?? null,
          length: prev?.length ?? 500,
          runNumber: prev?.runNumber ?? 1,
          isAutoPlaying: false,
          beat: nextBeat,
        }))
      }
      prediction={{
        heading: 'آیا ممکن است این الگو بالاخره در دنباله ظاهر شود؟',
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
          goal="جستجوی یک الگوی دلخواه با بزرگ‌تر کردن فرصت‌ها تا ۲۵۰٬۰۰۰ رقم"
          prompt="مدل: ارقام مستقل و هم‌شانس ۰ تا ۹؛ گسترش دنباله، فرصت‌های تازه‌ای برای رخ دادن الگو می‌سازد."
          visual={visual}
          controls={controls}
          result={readout}
          resultTone={found ? 'correct' : 'active'}
          onReset={
            length !== 500 || runNumber !== 1
              ? () =>
                  setSceneState({
                    pattern,
                    customInput,
                    guess,
                    length: 500,
                    runNumber: 1,
                    isAutoPlaying: false,
                    beat: Math.max(beat, STORY_BEAT.EXPERIMENT),
                  })
              : undefined
          }
          resetLabel="حالت اول"
        />
      }
      result={null}
      discoveryTitle="بزرگ‌تر شدن دنباله یعنی فرصت‌های بیشتر"
      discoveryTone="discovery"
      discovery={
        <p>
          الگوهایی مثل <span dir="ltr" className="font-mono text-[#F4F1EA]">{pattern}</span> برای
          ذهنِ ما «شبیه یک پیام» به نظر می‌رسند؛ اما برای قرعه‌کشی تصادفی فقط یک ترکیب عددیِ
          محدودند که با بیشتر شدنِ ارقام، شانسِ دیده شدنشان بالا می‌رود.
        </p>
      }
      onContinue={() => {
        experimentActions.setStreamTargetPattern(pattern);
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
      continueLabel={sceneMeta.continueLabel ?? 'همه الگوها چطور؟'}
      reducedMotion={reducedMotion}
      testId="scene-ch4-hidden-message"
    />
  );
};

export default Ch4HiddenMessageScene;
