import React, { useEffect, useMemo, useRef } from 'react';
import { Pause, Play, Plus } from 'lucide-react';
import type { SceneComponentProps } from '../../../../experience/types';
import {
  DEFAULT_STREAM_TARGET_PATTERN,
  generateDeterministicDigitStreamPrefix,
  getStreamWindowSlice,
  inspectStreamForPattern,
  sanitizeStreamPattern,
} from '../../../../lib/infinityLab';
import { formatFaNumber } from '../../../../lib/persianFormat';
import {
  InstructionHint,
  NarrativeText,
  ScenePrompt,
  SceneTitle,
} from '../../../stage/NarrativeBlock';
import { ProgressiveReveal } from '../../../stage/ProgressiveReveal';
import { SceneContinue } from '../../../stage/InteractionPrimitives';

export const CH4_MAIN_STREAM_NAME = 'ch4-stream-main-v1';

const PRESET_PATTERNS = ['777', '123', '42', '2026', '00000'] as const;
const VISIBLE_WINDOW = 18;
const INITIAL_LENGTH = 18;
const MAX_INTRO_LENGTH = 600;

interface Ch4IntroState {
  length: number;
  isStreaming: boolean;
  hasInteracted: boolean;
}

const Ch4StreamIntroScene: React.FC<SceneComponentProps<Ch4IntroState>> = ({
  sceneMeta,
  experiment,
  experimentActions,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
  reducedMotion,
}) => {
  const length = Math.max(INITIAL_LENGTH, Math.min(MAX_INTRO_LENGTH, sceneState?.length ?? INITIAL_LENGTH));
  const isStreaming = sceneState?.isStreaming ?? false;
  const hasInteracted = sceneState?.hasInteracted ?? false;
  const rawPattern = experiment.streamTargetPattern ?? DEFAULT_STREAM_TARGET_PATTERN;
  const activePattern = rawPattern.length > 0 ? rawPattern : DEFAULT_STREAM_TARGET_PATTERN;

  const cacheRef = useRef<{ seed: string; digits: string }>({
    seed: experiment.seed,
    digits: '',
  });

  const digits = useMemo(() => {
    const existing = cacheRef.current.seed === experiment.seed ? cacheRef.current.digits : '';
    const next = generateDeterministicDigitStreamPrefix({
      seed: experiment.seed,
      streamName: CH4_MAIN_STREAM_NAME,
      length,
      existingPrefix: existing,
    });
    cacheRef.current = { seed: experiment.seed, digits: next };
    return next;
  }, [experiment.seed, length]);

  useEffect(() => {
    if (!isStreaming) return;
    const stepSize = reducedMotion ? 6 : 1;
    const intervalMs = reducedMotion ? 600 : 220;

    const timer = window.setInterval(() => {
      setSceneState((prev) => {
        const cur = prev?.length ?? INITIAL_LENGTH;
        if (cur >= MAX_INTRO_LENGTH) {
          return { length: MAX_INTRO_LENGTH, isStreaming: false, hasInteracted: true };
        }
        return {
          length: Math.min(MAX_INTRO_LENGTH, cur + stepSize),
          isStreaming: true,
          hasInteracted: true,
        };
      });
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [isStreaming, reducedMotion, setSceneState]);

  const windowData = useMemo(
    () => getStreamWindowSlice(digits, VISIBLE_WINDOW, null, activePattern.length),
    [digits, activePattern.length]
  );

  const inspection = useMemo(
    () => inspectStreamForPattern(digits, activePattern),
    [digits, activePattern]
  );

  const highlightedOffsets = useMemo(() => {
    const set = new Set<number>();
    for (const m of inspection.matchIndices) {
      for (let k = 0; k < activePattern.length; k++) {
        const abs = m + k;
        if (abs >= windowData.startIndex0Based && abs < windowData.endIndexExclusive) {
          set.add(abs - windowData.startIndex0Based);
        }
      }
    }
    return set;
  }, [inspection.matchIndices, activePattern.length, windowData]);

  const extendBy = (delta: number) => {
    markCompleted();
    setSceneState({
      length: Math.min(MAX_INTRO_LENGTH, length + delta),
      isStreaming: false,
      hasInteracted: true,
    });
  };

  const toggleStream = () => {
    markCompleted();
    setSceneState({
      length: length >= MAX_INTRO_LENGTH ? INITIAL_LENGTH : length,
      isStreaming: !isStreaming,
      hasInteracted: true,
    });
  };

  const pickPattern = (nextPattern: string) => {
    markCompleted();
    experimentActions.setStreamTargetPattern(nextPattern);
    setSceneState({
      length,
      isStreaming,
      hasInteracted: true,
    });
  };

  const fixedOddsDenom = Math.pow(10, activePattern.length);

  return (
    <article className="space-y-6">
      <header className="space-y-2.5">
        <SceneTitle eyebrow="آغازِ جریانِ ارقام">
          جریانی از رقم‌های تصادفی
        </SceneTitle>
        <NarrativeText>
          در این بخش به یک پرسش بزرگ جواب می‌دهیم: اگر دنباله‌ای از رقم‌های مستقل و هم‌شانسِ{' '}
          <span className="type-mono-num text-[#F4F1EA]">0–9</span> تا بی‌نهایت ادامه پیدا کند، آیا هر الگوی محدودی بالاخره ظاهر می‌شود؟
        </NarrativeText>
      </header>

      {/* Main visible moving digit window stage */}
      <section
        aria-label="پنجره جریان رقم‌های تصادفی"
        className="rounded-2xl stage-well p-4 sm:p-6 space-y-5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs sm:text-sm text-[#C7CDD8]">
          <div>
            رقم‌های تولیدشده تا این لحظه:{' '}
            <strong
              data-testid="ch4-intro-length"
              className="text-[#F4F1EA] font-bold tabular-nums"
            >
              {formatFaNumber(length)}
            </strong>
            <span className="mx-2 text-slate-600" aria-hidden="true">·</span>
            <span className="text-[#939CAD] tabular-nums">
              نمایش رقم {formatFaNumber(windowData.startIndex0Based + 1)} تا{' '}
              {formatFaNumber(windowData.endIndexExclusive)}
            </span>
          </div>
          {inspection.totalMatches > 0 && (
            <span className="text-amber-300 font-medium text-xs tabular-nums">
              الگوی <span className="type-mono-num">{activePattern}</span> همین‌جا {formatFaNumber(inspection.totalMatches)} بار دیده شد!
            </span>
          )}
        </div>

        {/* Bounded LTR digit tape — never a dense wall */}
        <div
          dir="ltr"
          data-testid="ch4-intro-window"
          className="rounded-xl border border-slate-800/90 bg-[#0A0E17] px-3 py-4 flex items-center justify-center gap-1 overflow-hidden"
          aria-label={`پنجره ${formatFaNumber(windowData.slice.length)} رقم آخر از جریان تصادفی`}
        >
          <span
            className={`font-mono text-xs text-slate-500 mr-1 shrink-0 ${
              windowData.hasBefore ? 'opacity-100' : 'opacity-20'
            }`}
            aria-hidden="true"
          >
            ...
          </span>
          <div className="flex flex-nowrap items-center justify-center gap-1 font-mono text-sm sm:text-base">
            {windowData.slice.split('').map((digit, offset) => {
              const absIndex = windowData.startIndex0Based + offset;
              const isMatch = highlightedOffsets.has(offset);
              const isNewest = offset === windowData.slice.length - 1 && length > INITIAL_LENGTH;
              const hideOnMobile = offset < windowData.slice.length - 9;
              const hideOnSm = offset < windowData.slice.length - 15;
              return (
                <span
                  key={absIndex}
                  className={`${
                    hideOnMobile ? (hideOnSm ? 'hidden md:inline-flex' : 'hidden sm:inline-flex') : 'inline-flex'
                  } h-8 w-6 sm:h-9 sm:w-7 md:h-10 md:w-8 items-center justify-center rounded-md sm:rounded-lg transition-colors select-none shrink-0 ${
                    isMatch
                      ? 'bg-amber-400 text-slate-950 font-bold ring-2 ring-amber-200/70'
                      : isNewest
                      ? 'bg-sky-500/20 border border-sky-400/60 text-sky-200 font-semibold'
                      : 'bg-[#111726] text-[#F4F1EA]'
                  }`}
                >
                  {digit}
                </span>
              );
            })}
          </div>
          <span className="font-mono text-xs text-sky-400/75 ml-1 shrink-0" aria-hidden="true">
            →
          </span>
        </div>

        {/* Stream extension triggers */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={length >= MAX_INTRO_LENGTH}
            onClick={() => extendBy(12)}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-400 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-300 transition-colors whitespace-nowrap min-h-[44px] disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>۱۲ رقم جدید اضافه کن</span>
          </button>

          <button
            type="button"
            disabled={length >= MAX_INTRO_LENGTH}
            onClick={() => extendBy(36)}
            className="inline-flex items-center justify-center rounded-xl border border-slate-700 bg-[#111726] px-3.5 py-2.5 text-sm font-medium text-[#F4F1EA] hover:border-slate-500 transition-colors whitespace-nowrap min-h-[44px] disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            +۳۶ رقم
          </button>

          <button
            type="button"
            onClick={toggleStream}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-[#111726] px-3.5 py-2.5 text-sm font-medium text-[#F4F1EA] hover:border-slate-500 transition-colors whitespace-nowrap min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            {isStreaming ? (
              <Pause className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
            ) : (
              <Play className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
            )}
            <span>{isStreaming ? 'توقف جریان' : 'جاری شدن آرام'}</span>
          </button>
        </div>

        {/* Target pattern chooser synced to shared experiment state */}
        <div className="border-t border-slate-800/70 pt-5 space-y-3">
          <div className="space-y-1">
            <ScenePrompt>حالا یک الگوی هدف انتخاب کن تا در صحنه بعد شکارش کنیم:</ScenePrompt>
            <InstructionHint>
              در یک جایگاهِ تکی و از پیش مشخص، شانسِ دیدن{' '}
              <span className="type-mono-num text-amber-300 font-semibold">{activePattern}</span>{' '}
              برابر <strong className="text-[#F4F1EA] font-medium tabular-nums">۱ در {formatFaNumber(fixedOddsDenom)}</strong> است.
            </InstructionHint>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {PRESET_PATTERNS.map((pat) => {
              const selected = activePattern === pat;
              return (
                <button
                  key={pat}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => pickPattern(pat)}
                  className={`type-mono-num rounded-xl px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                    selected
                      ? 'bg-amber-400 text-slate-950'
                      : 'border border-slate-800 bg-[#111726] text-[#C7CDD8] hover:border-slate-600 hover:text-[#F4F1EA]'
                  }`}
                >
                  {pat}
                </button>
              );
            })}

            <label className="inline-flex items-center gap-2 text-xs text-[#939CAD] sm:mr-2">
              <span>الگوی دلخواه:</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={rawPattern}
                onChange={(e) => {
                  const cleaned = sanitizeStreamPattern(e.target.value, 6);
                  markCompleted();
                  experimentActions.setStreamTargetPattern(cleaned);
                  setSceneState({ length, isStreaming, hasInteracted: true });
                }}
                placeholder="مثلاً 777"
                aria-label="وارد کردن الگوی عددی دلخواه بین ۱ تا ۶ رقم"
                dir="ltr"
                className="w-28 rounded-xl border border-slate-700 bg-[#0A0E17] px-3 py-2 text-center font-mono text-sm text-[#F4F1EA] placeholder:text-slate-600 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              />
            </label>
          </div>
        </div>
      </section>

      <ProgressiveReveal show={hasInteracted} reducedMotion={reducedMotion}>
        <p className="text-xs sm:text-sm text-[#939CAD] leading-relaxed">
          این جریان به بذر <span className="type-mono-num text-[#C7CDD8]">{experiment.seed}</span> قفل شده است؛ در صحنه بعد دقیقاً ادامهٔ همین رقم‌ها را دنبال می‌کنیم و هیچ رقم قبلی پاک یا عوض نمی‌شود.
        </p>
      </ProgressiveReveal>

      <SceneContinue
        label={sceneMeta.continueLabel ?? 'شروع جستجو در جریان ارقام'}
        variant={hasInteracted ? 'primary' : 'subtle'}
        promptText={
          <span>
            آماده‌ای ببینیم <span className="type-mono-num text-amber-300 font-bold">{activePattern}</span> دقیقاً در کدام جایگاه پیدا می‌شود؟
          </span>
        }
        onContinue={() => {
          setSceneState({ length, isStreaming: false, hasInteracted: true });
          markCompleted();
          goNext();
        }}
      />
    </article>
  );
};

export default Ch4StreamIntroScene;
