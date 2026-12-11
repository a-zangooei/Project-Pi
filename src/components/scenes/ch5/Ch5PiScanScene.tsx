import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FastForward, Pause, Play, RotateCcw, Search } from 'lucide-react';
import type { SceneComponentProps } from '../../../experience/types';
import { PI_DECIMAL_DIGITS, PI_DIGITS_COUNT } from '../../../data/piDigits';
import {
  DEFAULT_PI_SEARCH_SCOPE,
  PI_SEARCH_SCOPES,
  searchPiWithinScope,
} from '../../../lib/investigationLab';
import { formatFaNumber } from '../../../lib/persianFormat';
import { NarrativePrompt } from '../../stage/NarrativeBlock';
import { DiscoveryHighlight, SceneContinue } from '../../stage/InteractionPrimitives';
import { ProgressiveReveal } from '../../stage/ProgressiveReveal';
import { CenteredDigitRibbon } from '../../stage/CenteredDigitRibbon';

interface Ch5ScanState {
  completedForKey: string | null;
}

const TOTAL_ANIMATION_STEPS = 44;
const TICK_INTERVAL_MS = 38;

const Ch5PiScanScene: React.FC<SceneComponentProps<Ch5ScanState>> = ({
  experiment,
  experimentActions,
  sceneState,
  setSceneState,
  markCompleted,
  goToScene,
  reducedMotion,
}) => {
  const scope = experiment.piSearchScope ?? DEFAULT_PI_SEARCH_SCOPE;
  const result = useMemo(
    () => searchPiWithinScope(PI_DECIMAL_DIGITS, experiment.piSearchQuery, scope, 16),
    [experiment.piSearchQuery, scope]
  );

  const scanKey = `${result.query}@${result.scope}`;
  const targetDigitsChecked = result.isValid
    ? result.found && result.firstPosition1Based !== null
      ? result.firstPosition1Based
      : result.scope
    : 0;

  const alreadyFinished =
    !result.isValid ||
    reducedMotion ||
    targetDigitsChecked <= 1 ||
    sceneState?.completedForKey === scanKey;

  const [inspectedCount, setInspectedCount] = useState<number>(() =>
    alreadyFinished ? targetDigitsChecked : Math.min(targetDigitsChecked, 1)
  );
  const [isRunning, setIsRunning] = useState<boolean>(() => !alreadyFinished);
  const [runNonce, setRunNonce] = useState(0);
  const stepRef = useRef<number>(0);

  // Reset scan smoothly whenever query, scope, or explicit replay changes
  useEffect(() => {
    if (!result.isValid) {
      setInspectedCount(0);
      setIsRunning(false);
      return;
    }

    const immediate =
      reducedMotion ||
      targetDigitsChecked <= 1 ||
      (runNonce === 0 && sceneState?.completedForKey === scanKey);

    if (immediate) {
      setInspectedCount(targetDigitsChecked);
      setIsRunning(false);
      markCompleted();
      if (sceneState?.completedForKey !== scanKey) {
        setSceneState({ completedForKey: scanKey });
      }
      return;
    }

    stepRef.current = 0;
    setInspectedCount(1);
    setIsRunning(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanKey, reducedMotion, runNonce, result.isValid, targetDigitsChecked]);

  // Animated sweep timer (strictly cleaned up on pause or unmount)
  useEffect(() => {
    if (!isRunning || !result.isValid) return;

    const timer = window.setInterval(() => {
      stepRef.current += 1;
      const ratio = Math.min(1, stepRef.current / TOTAL_ANIMATION_STEPS);
      // Slight ease-out so opening digits feel legible before accelerating across tens of thousands
      const eased = 1 - Math.pow(1 - ratio, 2.2);
      const nextCount = Math.max(
        1,
        Math.min(targetDigitsChecked, Math.round(eased * targetDigitsChecked))
      );

      setInspectedCount(nextCount);

      if (ratio >= 1 || nextCount >= targetDigitsChecked) {
        window.clearInterval(timer);
        setInspectedCount(targetDigitsChecked);
        setIsRunning(false);
        setSceneState({ completedForKey: scanKey });
        markCompleted();
      }
    }, TICK_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [isRunning, markCompleted, result.isValid, scanKey, setSceneState, targetDigitsChecked]);

  if (!result.isValid) {
    return (
      <div className="space-y-6">
        <NarrativePrompt
          eyebrow="بررسی زنده"
          title="ابتدا یک الگوی معتبر انتخاب کن"
          lead="برای جستجو در رقم‌های عدد π نیاز به حداقل یک رقم (۰ تا ۹) داریم."
        />
        <button
          type="button"
          onClick={() => goToScene('ch5-pi-choose')}
          className="inline-flex items-center gap-2 rounded-xl bg-sky-400 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-sky-300 min-h-[46px]"
        >
          <Search className="h-4 w-4" aria-hidden="true" />
          <span>انتخاب الگو</span>
        </button>
      </div>
    );
  }

  const isDone = !isRunning && inspectedCount >= targetDigitsChecked;
  const hitVisible = isDone && result.found && result.firstIndex0Based !== null;
  const activeCursorIdx = Math.max(
    0,
    Math.min(result.scope - 1, inspectedCount - 1)
  );
  const inspectedPctOfLocal =
    result.scope > 0 ? Math.min(100, (inspectedCount / result.scope) * 100) : 0;
  const matchMarkerPct =
    result.found && result.firstIndex0Based !== null && result.scope > 0
      ? Math.min(100, Math.max(0.5, ((result.firstIndex0Based + 1) / result.scope) * 100))
      : null;

  const handleSkip = () => {
    setIsRunning(false);
    setInspectedCount(targetDigitsChecked);
    setSceneState({ completedForKey: scanKey });
    markCompleted();
  };

  const handleReplay = () => {
    setRunNonce((n) => n + 1);
  };

  const handleScopeChange = (nextScope: number) => {
    if (nextScope === result.scope) return;
    setSceneState({ completedForKey: null });
    experimentActions.setPiSearchScope(nextScope);
    setRunNonce((n) => n + 1);
  };

  return (
    <div className="space-y-6">
      <NarrativePrompt
        eyebrow="بررسی زنده"
        title={
          <>
            در حال بررسی{' '}
            <span className="type-mono-num text-amber-300 tracking-wider">
              {result.query}
            </span>{' '}
            در رقم‌های واقعی π
          </>
        }
        lead="موتور جستجو فقط روی بخشِ متناهی و واقعی از ارقامِ اعشار π حرکت می‌کند که همین‌جا در دسترس داریم."
      />

      {/* Finite local scope chooser */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs sm:text-sm text-[#939CAD]">
          بازه بررسی محلی (حداکثر {formatFaNumber(PI_DIGITS_COUNT)} رقم):
        </span>
        <div
          role="group"
          aria-label="انتخاب تعداد ارقام محلی پی برای جستجو"
          className="inline-flex flex-wrap gap-1.5"
        >
          {PI_SEARCH_SCOPES.map((option) => {
            const active = result.scope === option;
            return (
              <button
                key={option}
                type="button"
                aria-pressed={active}
                onClick={() => handleScopeChange(option)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors min-h-[38px] tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  active
                    ? 'border-sky-400/80 bg-sky-500/15 text-[#F4F1EA]'
                    : 'border-slate-800 bg-[#111726]/70 text-[#939CAD] hover:border-slate-600 hover:text-[#F4F1EA]'
                }`}
              >
                {formatFaNumber(option)} رقم
              </button>
            );
          })}
        </div>
      </div>

      {/* Main scanning stage */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs sm:text-sm">
          <span className="text-[#C7CDD8]">
            ارقامِ بررسی‌شده تا این لحظه:{' '}
            <strong
              data-testid="ch5-scan-count"
              className="text-base sm:text-lg text-[#F4F1EA] tabular-nums"
            >
              {formatFaNumber(inspectedCount)}
            </strong>{' '}
            <span className="text-[#939CAD]">
              از {formatFaNumber(result.scope)} رقمِ این بخش
            </span>
          </span>
          <span className="text-xs text-[#939CAD]">
            {hitVisible
              ? 'اولین تطابق پیدا شد'
              : isDone
              ? 'پایانِ این بخش متناهی'
              : isRunning
              ? 'در حال پیمایش…'
              : 'متوقف شده'}
          </span>
        </div>

        <CenteredDigitRibbon
          digits={PI_DECIMAL_DIGITS.slice(0, result.scope)}
          highlightStart={hitVisible ? result.firstIndex0Based : null}
          highlightLength={result.query.length}
          cursorIndex={hitVisible ? null : activeCursorIdx}
          showPiIntegerPrefix
          reducedMotion={reducedMotion}
          testId="ch5-scan-ribbon"
        />

        {/* Honest finite-slice track with faint open-ended continuation toward infinity */}
        <div className="space-y-1.5">
          <div dir="ltr" className="flex items-center gap-2">
            <div className="relative h-2.5 flex-1 rounded-full bg-[#070A12] border border-slate-800 overflow-hidden">
              <div
                className={`h-full transition-[width] duration-75 ${
                  hitVisible ? 'bg-amber-400' : 'bg-sky-400'
                }`}
                style={{ width: `${inspectedPctOfLocal}%` }}
              />
              {hitVisible && matchMarkerPct !== null && (
                <span
                  aria-hidden="true"
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-3.5 w-1.5 rounded-full bg-amber-200 shadow-[0_0_8px_rgba(251,191,36,0.9)]"
                  style={{ left: `${matchMarkerPct}%` }}
                />
              )}
            </div>
            <div
              className="w-12 sm:w-20 shrink-0 border-t-2 border-dashed border-slate-700/80 flex items-center justify-end"
              aria-hidden="true"
            >
              <span className="text-xs font-mono text-slate-500 pl-1 -mt-5">∞</span>
            </div>
          </div>
          <div
            dir="ltr"
            className="flex items-center justify-between gap-2 text-[11px] sm:text-xs text-[#939CAD]"
          >
            <span dir="rtl">رقم ۱ (بعد از ممیز)</span>
            <span dir="rtl" className="text-center">
              فقط همین بخش متناهی بررسی می‌شود
            </span>
            <span dir="rtl">
              رقم {formatFaNumber(result.scope)} · ادامه تا ∞
            </span>
          </div>
        </div>

        {/* Transport buttons */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {!isDone ? (
            <>
              <button
                type="button"
                onClick={() => setIsRunning((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#111726] px-4 py-2 text-xs sm:text-sm font-medium text-[#F4F1EA] hover:border-slate-500 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                {isRunning ? (
                  <>
                    <Pause className="h-4 w-4 text-sky-400" aria-hidden="true" />
                    <span>توقف موقت</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 text-sky-400" aria-hidden="true" />
                    <span>ادامه اسکن</span>
                  </>
                )}
              </button>
              <button
                type="button"
                data-testid="ch5-skip-scan-btn"
                onClick={handleSkip}
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/45 bg-sky-500/10 px-4 py-2 text-xs sm:text-sm font-medium text-sky-200 hover:bg-sky-500/20 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                <FastForward className="h-4 w-4" aria-hidden="true" />
                <span>نمایش فوری نتیجه</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleReplay}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-[#111726] px-3.5 py-2 text-xs sm:text-sm font-medium text-[#C7CDD8] hover:border-slate-600 hover:text-[#F4F1EA] min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <RotateCcw className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
              <span>تکرار اسکن</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => goToScene('ch5-pi-choose')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-transparent px-3.5 py-2 text-xs sm:text-sm text-[#939CAD] hover:border-slate-600 hover:text-[#F4F1EA] min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <span>تغییر الگو</span>
          </button>
        </div>
      </div>

      {/* Genuine outcome reveal */}
      <ProgressiveReveal show={isDone} reducedMotion={reducedMotion} className="space-y-5">
        {result.found && result.firstPosition1Based !== null ? (
          <>
            <DiscoveryHighlight
              tone="discovery"
              title={`در جایگاه ${formatFaNumber(result.firstPosition1Based)} پیدا شد`}
              testId="ch5-scan-result-found"
            >
              الگوی{' '}
              <span className="type-mono-num text-amber-300 font-semibold">
                {result.query}
              </span>{' '}
              از رقمِ اعشارِ{' '}
              <strong>{formatFaNumber(result.firstPosition1Based)}</strong> بعد از ممیز (
              <span className="type-mono-num">3.14…</span>) ظاهر می‌شود
              {result.totalOccurrences > 1
                ? ` (در مجموع ${formatFaNumber(result.totalOccurrences)} بار در این ${formatFaNumber(result.scope)} رقم).`
                : ` (در این ${formatFaNumber(result.scope)} رقم، دقیقاً ۱ بار).`}
            </DiscoveryHighlight>
            <SceneContinue
              label="مشاهده نزدیک‌تر و معنای این نتیجه"
              onContinue={() => goToScene('ch5-pi-result')}
            />
          </>
        ) : (
          <>
            <DiscoveryHighlight
              tone="active"
              title={`در ${formatFaNumber(result.scope)} رقمِ بررسی‌شده پیدا نشد`}
              testId="ch5-scan-result-missing"
            >
              تمام{' '}
              <strong>{formatFaNumber(result.scope)}</strong> رقمِ نخستِ این بخش را گشتیم و الگوی{' '}
              <span className="type-mono-num text-sky-300 font-semibold">
                {result.query}
              </span>{' '}
              در آن دیده نشد. این هنوز به معنای نبودنش در ادامه عدد π نیست.
            </DiscoveryHighlight>
            <SceneContinue
              label="مشاهده نزدیک‌تر و معنای این نتیجه"
              onContinue={() => goToScene('ch5-pi-result')}
            />
          </>
        )}
      </ProgressiveReveal>
    </div>
  );
};

export default Ch5PiScanScene;
