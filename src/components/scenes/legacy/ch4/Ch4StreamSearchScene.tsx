import React, { useEffect, useMemo, useRef } from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight, Pause, Play, RotateCcw, Search } from 'lucide-react';
import type { SceneComponentProps } from '../../../../experience/types';
import {
  DEFAULT_STREAM_TARGET_PATTERN,
  generateDeterministicDigitStreamPrefix,
  getStreamWindowSlice,
  inspectStreamForPattern,
} from '../../../../lib/infinityLab';
import { formatFaNumber } from '../../../../lib/persianFormat';
import {
  NarrativeText,
  SceneTitle,
} from '../../../stage/NarrativeBlock';
import { ProgressiveReveal } from '../../../stage/ProgressiveReveal';
import {
  DiscoveryHighlight,
  SceneContinue,
} from '../../../stage/InteractionPrimitives';
import { CH4_MAIN_STREAM_NAME } from './Ch4StreamIntroScene';

const QUICK_PATTERNS = ['777', '123', '42', '007', '2026'] as const;
const INITIAL_SEARCH_LENGTH = 36;
const MAX_SEARCH_LENGTH = 25_000;
const WINDOW_SIZE = 19;

interface Ch4SearchState {
  length: number;
  isRunning: boolean;
  stopOnFirstMatch: boolean;
  focusMatchOrdinal: number | null;
  hasSearched: boolean;
}

const Ch4StreamSearchScene: React.FC<SceneComponentProps<Ch4SearchState>> = ({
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
    experiment.streamTargetPattern && experiment.streamTargetPattern.length > 0
      ? experiment.streamTargetPattern
      : DEFAULT_STREAM_TARGET_PATTERN;

  const length = Math.max(
    INITIAL_SEARCH_LENGTH,
    Math.min(MAX_SEARCH_LENGTH, sceneState?.length ?? INITIAL_SEARCH_LENGTH)
  );
  const isRunning = sceneState?.isRunning ?? false;
  const stopOnFirstMatch = sceneState?.stopOnFirstMatch ?? true;
  const focusMatchOrdinal = sceneState?.focusMatchOrdinal ?? null;
  const hasSearched = sceneState?.hasSearched ?? false;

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

  const inspection = useMemo(
    () => inspectStreamForPattern(digits, pattern),
    [digits, pattern]
  );

  // Stop auto-run cleanly the moment the first match appears when targeting first hit
  useEffect(() => {
    if (isRunning && stopOnFirstMatch && inspection.totalMatches > 0) {
      markCompleted();
      setSceneState((prev) => ({
        length: prev?.length ?? length,
        isRunning: false,
        stopOnFirstMatch: false,
        focusMatchOrdinal: 0,
        hasSearched: true,
      }));
    }
  }, [isRunning, stopOnFirstMatch, inspection.totalMatches, length, markCompleted, setSceneState]);

  useEffect(() => {
    if (!isRunning) return;
    const baseStep =
      pattern.length <= 2 ? 15 : pattern.length === 3 ? 65 : pattern.length === 4 ? 320 : 1000;
    const step = reducedMotion ? baseStep * 3 : baseStep;
    const delayMs = reducedMotion ? 220 : 90;

    const timer = window.setInterval(() => {
      setSceneState((prev) => {
        const cur = prev?.length ?? INITIAL_SEARCH_LENGTH;
        if (cur >= MAX_SEARCH_LENGTH) {
          return {
            length: MAX_SEARCH_LENGTH,
            isRunning: false,
            stopOnFirstMatch: prev?.stopOnFirstMatch ?? true,
            focusMatchOrdinal: prev?.focusMatchOrdinal ?? null,
            hasSearched: true,
          };
        }
        const nextLen = Math.min(MAX_SEARCH_LENGTH, cur + step);
        const currentSeed = cacheRef.current.seed;
        const nextDigits = generateDeterministicDigitStreamPrefix({
          seed: currentSeed,
          streamName: CH4_MAIN_STREAM_NAME,
          length: nextLen,
          existingPrefix: cacheRef.current.digits,
        });
        cacheRef.current = { seed: currentSeed, digits: nextDigits };

        const wantStop = prev?.stopOnFirstMatch ?? true;
        const foundIdx = wantStop ? nextDigits.indexOf(pattern) : -1;
        if (wantStop && foundIdx !== -1) {
          // Trim stop point cleanly just past the match so the discovery feels immediate
          const revealLen = Math.min(nextLen, Math.max(cur, foundIdx + pattern.length + 6));
          return {
            length: revealLen,
            isRunning: false,
            stopOnFirstMatch: false,
            focusMatchOrdinal: 0,
            hasSearched: true,
          };
        }

        return {
          length: nextLen,
          isRunning: nextLen < MAX_SEARCH_LENGTH,
          stopOnFirstMatch: wantStop,
          focusMatchOrdinal: prev?.focusMatchOrdinal ?? null,
          hasSearched: true,
        };
      });
    }, delayMs);

    return () => window.clearInterval(timer);
  }, [isRunning, pattern, experiment.seed, reducedMotion, setSceneState]);

  const safeMatchOrdinal =
    inspection.totalMatches > 0
      ? focusMatchOrdinal !== null
        ? Math.min(inspection.totalMatches - 1, Math.max(0, focusMatchOrdinal))
        : 0
      : null;

  const anchoredMatchIndex =
    safeMatchOrdinal !== null ? inspection.matchIndices[safeMatchOrdinal] : null;

  const windowData = useMemo(
    () =>
      getStreamWindowSlice(
        digits,
        WINDOW_SIZE,
        focusMatchOrdinal === -1 ? null : anchoredMatchIndex,
        pattern.length
      ),
    [digits, focusMatchOrdinal, anchoredMatchIndex, pattern.length]
  );

  const highlightedOffsets = useMemo(() => {
    const primary = new Set<number>();
    const secondary = new Set<number>();
    for (let i = 0; i < inspection.matchIndices.length; i++) {
      const m = inspection.matchIndices[i];
      const isFocused = m === anchoredMatchIndex && focusMatchOrdinal !== -1;
      for (let k = 0; k < pattern.length; k++) {
        const abs = m + k;
        if (abs >= windowData.startIndex0Based && abs < windowData.endIndexExclusive) {
          const offset = abs - windowData.startIndex0Based;
          if (isFocused) primary.add(offset);
          else secondary.add(offset);
        }
      }
    }
    return { primary, secondary };
  }, [inspection.matchIndices, anchoredMatchIndex, focusMatchOrdinal, pattern.length, windowData]);

  const extendManual = (delta: number) => {
    markCompleted();
    const nextLen = Math.min(MAX_SEARCH_LENGTH, length + delta);
    const nextDigits = generateDeterministicDigitStreamPrefix({
      seed: experiment.seed,
      streamName: CH4_MAIN_STREAM_NAME,
      length: nextLen,
      existingPrefix: cacheRef.current.seed === experiment.seed ? cacheRef.current.digits : '',
    });
    cacheRef.current = { seed: experiment.seed, digits: nextDigits };
    const hadNone = inspection.totalMatches === 0;
    const nowFound = nextDigits.indexOf(pattern) !== -1;
    setSceneState({
      length: nextLen,
      isRunning: false,
      stopOnFirstMatch: !nowFound,
      focusMatchOrdinal: hadNone && nowFound ? 0 : focusMatchOrdinal,
      hasSearched: true,
    });
  };

  const toggleAutoSearch = () => {
    markCompleted();
    if (isRunning) {
      setSceneState({
        length,
        isRunning: false,
        stopOnFirstMatch,
        focusMatchOrdinal,
        hasSearched: true,
      });
      return;
    }
    const startFresh = length >= MAX_SEARCH_LENGTH;
    const baseLen = startFresh ? INITIAL_SEARCH_LENGTH : length;
    setSceneState({
      length: baseLen,
      isRunning: true,
      stopOnFirstMatch: startFresh || inspection.totalMatches === 0,
      focusMatchOrdinal: startFresh ? null : -1,
      hasSearched: true,
    });
  };

  const handleRestartFromStart = () => {
    setSceneState({
      length: INITIAL_SEARCH_LENGTH,
      isRunning: false,
      stopOnFirstMatch: true,
      focusMatchOrdinal: null,
      hasSearched,
    });
  };

  const handleSwitchPattern = (nextPat: string) => {
    experimentActions.setStreamTargetPattern(nextPat);
    setSceneState({
      length: INITIAL_SEARCH_LENGTH,
      isRunning: false,
      stopOnFirstMatch: true,
      focusMatchOrdinal: null,
      hasSearched: true,
    });
  };

  const visibleMarkers = inspection.matchIndices.slice(0, 48);
  const found = inspection.totalMatches > 0;
  const fixedChanceDenom = Math.pow(10, pattern.length);

  return (
    <article className="space-y-6">
      <header className="space-y-2.5">
        <SceneTitle eyebrow="شکارِ زندهٔ الگو">
          شکارِ الگوی <span className="type-mono-num text-amber-300">{pattern}</span> در میان ارقام
        </SceneTitle>
        <NarrativeText>
          جریان را قدم‌به‌قدم یا به‌صورتِ خودکار جلو ببر. هر رقمِ تازه‌ای که اضافه می‌شود، یک جایگاهِ شروعِ جدید برای ظاهر شدنِ{' '}
          <span className="type-mono-num text-amber-300 font-semibold">{pattern}</span> می‌سازد — بی‌آنکه رقم‌های قبلی عوض شوند.
        </NarrativeText>
      </header>

      {/* Main interactive search stage */}
      <section
        aria-label="جستجوی زنده الگو در دنباله تصادفی"
        className="rounded-2xl stage-well p-4 sm:p-6 space-y-5"
      >
        {/* Top quick pattern inline row */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/70 pb-3.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-[#939CAD] ml-1">الگوی هدف:</span>
            {QUICK_PATTERNS.map((pat) => {
              const active = pat === pattern;
              return (
                <button
                  key={pat}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSwitchPattern(pat)}
                  className={`type-mono-num rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap min-h-[38px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                    active
                      ? 'bg-amber-400 text-slate-950'
                      : 'border border-slate-800 bg-[#111726] text-[#C7CDD8] hover:border-slate-600 hover:text-[#F4F1EA]'
                  }`}
                >
                  {pat}
                </button>
              );
            })}
            {!QUICK_PATTERNS.includes(pattern as (typeof QUICK_PATTERNS)[number]) && (
              <span className="type-mono-num text-xs font-bold text-amber-300 px-1.5">
                {pattern}
              </span>
            )}
          </div>
          <span className="text-xs text-[#939CAD] tabular-nums">
            شانسِ هر جایگاه: ۱ در {formatFaNumber(fixedChanceDenom)}
          </span>
        </div>

        {/* Status headline line (dual-coded icon + clear metrics separated by dots) */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <div
            data-testid="ch4-search-status"
            className={`inline-flex items-center gap-2 font-semibold ${
              found ? 'text-emerald-300' : 'text-sky-300'
            }`}
          >
            {found ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>
              {found
                ? `پیدا شد! اولین بار در جایگاه رقم ${formatFaNumber(inspection.firstPosition1Based!)}`
                : isRunning
                ? 'در حال گسترش دنباله و بررسی جایگاه‌ها...'
                : `در ${formatFaNumber(length)} رقم اول هنوز دیده نشده`}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#C7CDD8] tabular-nums">
            <span>
              طول: <strong className="text-[#F4F1EA]">{formatFaNumber(length)}</strong>
            </span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span>
              جایگاه‌های بررسی‌شده:{' '}
              <strong className="text-[#F4F1EA]">
                {formatFaNumber(inspection.candidatePositions)}
              </strong>
            </span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span>
              تعداد رخداد:{' '}
              <strong data-testid="ch4-search-matches" className={found ? 'text-amber-300' : 'text-[#F4F1EA]'}>
                {formatFaNumber(inspection.totalMatches)}
              </strong>
            </span>
          </div>
        </div>

        {/* Bounded LTR visible digit window */}
        <div className="space-y-2">
          <div
            dir="ltr"
            data-testid="ch4-search-window"
            className="rounded-xl border border-slate-800/90 bg-[#0A0E17] px-3 py-4 flex items-center justify-center gap-1 overflow-hidden"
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
                const abs = windowData.startIndex0Based + offset;
                const isPrimary = highlightedOffsets.primary.has(offset);
                const isSecondary = !isPrimary && highlightedOffsets.secondary.has(offset);
                const center = Math.floor(windowData.slice.length / 2);
                const dist = Math.abs(offset - center);
                const visClass =
                  dist > 7
                    ? 'hidden md:inline-flex'
                    : dist > 4
                    ? 'hidden sm:inline-flex'
                    : 'inline-flex';
                return (
                  <span
                    key={abs}
                    data-match={isPrimary ? 'primary' : isSecondary ? 'secondary' : undefined}
                    className={`${visClass} h-8 w-6 sm:h-9 sm:w-7 md:h-10 md:w-8 items-center justify-center rounded-md transition-colors select-none shrink-0 ${
                      isPrimary
                        ? `bg-amber-400 text-slate-950 font-bold ring-2 ring-[#F4F1EA] ${
                            reducedMotion ? '' : 'animate-digit-pop'
                          }`
                        : isSecondary
                        ? 'bg-amber-400/35 text-amber-200 font-semibold border border-amber-400/60'
                        : 'bg-[#111726] text-[#C7CDD8]'
                    }`}
                  >
                    {digit}
                  </span>
                );
              })}
            </div>
            <span
              className={`font-mono text-xs text-slate-500 ml-1 shrink-0 ${
                windowData.hasAfter ? 'opacity-100' : 'opacity-20'
              }`}
              aria-hidden="true"
            >
              ...
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#939CAD]">
            <span className="tabular-nums">
              پنجره فعلی: رقم {formatFaNumber(windowData.startIndex0Based + 1)} تا{' '}
              {formatFaNumber(windowData.endIndexExclusive)}
            </span>
            {found && (
              <div className="flex items-center gap-1.5">
                {inspection.totalMatches > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setSceneState({
                          length,
                          isRunning: false,
                          stopOnFirstMatch: false,
                          focusMatchOrdinal:
                            safeMatchOrdinal === null
                              ? 0
                              : (safeMatchOrdinal - 1 + inspection.totalMatches) % inspection.totalMatches,
                          hasSearched: true,
                        })
                      }
                      aria-label="رخداد قبلی"
                      className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded-md border border-slate-800 bg-[#111726] p-1 text-[#C7CDD8] hover:text-[#F4F1EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                    <span className="tabular-nums text-amber-300 px-1">
                      رخداد {formatFaNumber((safeMatchOrdinal ?? 0) + 1)} از{' '}
                      {formatFaNumber(inspection.totalMatches)} (رقم{' '}
                      {formatFaNumber((anchoredMatchIndex ?? 0) + 1)})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setSceneState({
                          length,
                          isRunning: false,
                          stopOnFirstMatch: false,
                          focusMatchOrdinal:
                            safeMatchOrdinal === null
                              ? 0
                              : (safeMatchOrdinal + 1) % inspection.totalMatches,
                          hasSearched: true,
                        })
                      }
                      aria-label="رخداد بعدی"
                      className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded-md border border-slate-800 bg-[#111726] p-1 text-[#C7CDD8] hover:text-[#F4F1EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() =>
                    setSceneState({
                      length,
                      isRunning: false,
                      stopOnFirstMatch: false,
                      focusMatchOrdinal: focusMatchOrdinal === -1 ? 0 : -1,
                      hasSearched: true,
                    })
                  }
                  className="rounded text-sky-300 hover:text-sky-200 underline underline-offset-4 mr-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                >
                  {focusMatchOrdinal === -1 ? 'پرش روی رخداد' : 'دیدن انتهای دنباله'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Slim timeline ribbon showing where matches landed across [1..length] */}
        <div className="space-y-1">
          <div
            dir="ltr"
            className="relative h-2.5 w-full rounded-full bg-[#0A0E17] border border-slate-800/80 overflow-hidden"
            aria-hidden="true"
          >
            {visibleMarkers.map((idx) => (
              <span
                key={idx}
                className={`absolute top-0 bottom-0 w-1 rounded-full ${
                  idx === anchoredMatchIndex ? 'bg-[#F4F1EA] z-10' : 'bg-amber-400/85'
                }`}
                style={{ left: `${Math.min(99, (idx / Math.max(1, length)) * 100)}%` }}
              />
            ))}
          </div>
          <div dir="ltr" className="flex items-center justify-between text-[11px] text-[#939CAD] tabular-nums">
            <span dir="rtl">رقم ۱</span>
            <span dir="rtl">جایگاهِ رخدادها روی کل طول دنباله (چپ به راست)</span>
            <span dir="rtl">رقم {formatFaNumber(length)}</span>
          </div>
        </div>

        {/* Action controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleAutoSearch}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-400 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-300 transition-colors whitespace-nowrap min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            {isRunning ? (
              <Pause className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Play className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {isRunning
                ? 'توقف'
                : found
                ? 'ادامه برای رخدادهای بیشتر'
                : 'بگرد تا پیدایش کنی'}
            </span>
          </button>

          <button
            type="button"
            disabled={isRunning || length >= MAX_SEARCH_LENGTH}
            onClick={() => extendManual(100)}
            className="rounded-xl border border-slate-700 bg-[#111726] px-3.5 py-2.5 text-sm font-medium text-[#F4F1EA] hover:border-slate-500 transition-colors whitespace-nowrap min-h-[44px] disabled:opacity-45 tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            +۱۰۰ رقم
          </button>

          <button
            type="button"
            disabled={isRunning || length >= MAX_SEARCH_LENGTH}
            onClick={() => extendManual(500)}
            className="rounded-xl border border-slate-700 bg-[#111726] px-3.5 py-2.5 text-sm font-medium text-[#F4F1EA] hover:border-slate-500 transition-colors whitespace-nowrap min-h-[44px] disabled:opacity-45 tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            +۵۰۰ رقم
          </button>

          <button
            type="button"
            disabled={isRunning || length >= MAX_SEARCH_LENGTH}
            onClick={() => extendManual(2000)}
            className="rounded-xl border border-slate-700 bg-[#111726] px-3.5 py-2.5 text-sm font-medium text-[#F4F1EA] hover:border-slate-500 transition-colors whitespace-nowrap min-h-[44px] disabled:opacity-45 tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            +۲٬۰۰۰ رقم
          </button>

          {length > INITIAL_SEARCH_LENGTH && (
            <button
              type="button"
              onClick={handleRestartFromStart}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0A0E17] px-3 py-2 text-xs font-medium text-[#939CAD] hover:border-slate-600 hover:text-[#F4F1EA] transition-colors whitespace-nowrap min-h-[44px] sm:mr-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>بازگشت به شروع</span>
            </button>
          )}
        </div>
      </section>

      <ProgressiveReveal show={found || length >= 1000} reducedMotion={reducedMotion}>
        <DiscoveryHighlight
          tone={found ? 'correct' : 'active'}
          title={
            found
              ? `هرچه دنباله بلندتر شد، فرصت‌های شروع بیشتری ساخته شد`
              : `تا رقم ${formatFaNumber(length)} هنوز نرسیده — و این برای الگوهای بلند طبیعی است`
          }
        >
          {found ? (
            <p>
              شانسِ ظاهر شدن <span className="type-mono-num text-amber-300 font-semibold">{pattern}</span> در یک جایگاهِ <em>تکی</em> هنوز فقط ۱ در{' '}
              <span className="tabular-nums">{formatFaNumber(fixedChanceDenom)}</span> بود؛ اما چون ما{' '}
              <strong className="tabular-nums">{formatFaNumber(inspection.candidatePositions)}</strong> جایگاهِ شروعِ متوالی را نگاه کردیم، بالاخره جایی نشست. (توجه: اگر «بازگشت به شروع» را بزنی، با همین بذر دقیقاً در جایگاه رقم{' '}
              <span className="tabular-nums">{formatFaNumber(inspection.firstPosition1Based!)}</span> برمی‌گردد.)
            </p>
          ) : (
            <p>
              وقتی الگو بلندتر باشد (شانسِ تک‌جایگاه ۱ در{' '}
              <span className="tabular-nums">{formatFaNumber(fixedChanceDenom)}</span>)، ممکن است تا ده‌ها هزار رقم هم نبینیمش. در صحنه بعد دقیقاً سراغ همین الگوهای کمیاب‌تر می‌رویم.
            </p>
          )}
        </DiscoveryHighlight>
      </ProgressiveReveal>

      <SceneContinue
        label={sceneMeta.continueLabel ?? 'حالا سراغ یک الگوی نادرتر برویم'}
        variant={found || hasSearched ? 'primary' : 'subtle'}
        promptText={
          <span>
            اگر به‌جای یک الگوی کوتاه، دنبال یک سال یا عددِ شش‌رقمی بگردیم، انتظار چطور عوض می‌شود؟
          </span>
        }
        onContinue={() => {
          setSceneState({
            length,
            isRunning: false,
            stopOnFirstMatch,
            focusMatchOrdinal,
            hasSearched: true,
          });
          markCompleted();
          goNext();
        }}
      />
    </article>
  );
};

export default Ch4StreamSearchScene;
