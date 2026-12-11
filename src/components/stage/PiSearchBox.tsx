import React, { useEffect, useId, useMemo, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Expand,
  RotateCcw,
  Scissors,
  Search,
} from 'lucide-react';
import { usePiDigits } from '../../data/usePiDigits';
import { usePrefersReducedMotion } from '../../experience/usePrefersReducedMotion';
import {
  DEFAULT_PI_SEARCH_SCOPE,
  describePiSearchOutcome,
  PI_SEARCH_SCOPES,
  searchPiWithinScope,
  suggestShorterPrefix,
  type PiScopedSearchResult,
} from '../../lib/investigationLab';
import { formatFaNumber } from '../../lib/persianFormat';
import { CenteredDigitRibbon } from './CenteredDigitRibbon';
import { DiscoveryHighlight } from './InteractionPrimitives';

export interface PiSearchBoxProps {
  /** Optional already-loaded Pi digits; when omitted, the 100k dataset loads lazily on demand */
  digits?: string;
  /** Initial pattern placed in the input (stays strictly in local component state, never URLs) */
  initialQuery?: string;
  /** Initial examined prefix size (default: 100,000 local digits) */
  initialScope?: number;
  /** Selectable finite scope presets */
  scopes?: readonly number[];
  /** Accessible visible label for the digit input */
  label?: string;
  /** Placeholder example text */
  placeholder?: string;
  /** Optional callback receiving every evaluated local search result */
  onResultChange?: (result: PiScopedSearchResult) => void;
  reducedMotion?: boolean;
  testId?: string;
}

/**
 * Reusable, scientifically honest local Pi digit search panel.
 * Guarantees:
 * - Lazy-loads the 100,000-digit file when `digits` is not supplied.
 * - Always displays the exact finite prefix checked.
 * - Never claims an absent pattern "does not exist" anywhere in Pi.
 * - Never writes learner queries into browser URLs or external storage.
 */
export const PiSearchBox: React.FC<PiSearchBoxProps> = ({
  digits: providedDigits,
  initialQuery = '1234',
  initialScope = DEFAULT_PI_SEARCH_SCOPE,
  scopes = PI_SEARCH_SCOPES,
  label = 'چه عددی را داخل π بگردیم؟',
  placeholder = 'مثلاً 800102 یا 1234',
  onResultChange,
  reducedMotion: reducedMotionProp,
  testId,
}) => {
  const inputId = useId();
  const scopeHintId = useId();
  const errorId = useId();

  const systemReducedMotion = usePrefersReducedMotion();
  const reducedMotion = reducedMotionProp ?? systemReducedMotion;

  const lazy = usePiDigits({ enabled: providedDigits === undefined });
  const digits = providedDigits ?? lazy.digits;
  const totalCount = providedDigits ? providedDigits.length : lazy.totalCount;

  const [draftQuery, setDraftQuery] = useState(initialQuery);
  const [submittedQuery, setSubmittedQuery] = useState(initialQuery);
  const [hasSubmitted, setHasSubmitted] = useState(() => initialQuery.trim().length > 0);
  const [scope, setScope] = useState(initialScope);
  const [activeMatchIdx, setActiveMatchIdx] = useState(0);

  const result = useMemo<PiScopedSearchResult | null>(() => {
    if (!digits || !hasSubmitted) return null;
    return searchPiWithinScope(digits, submittedQuery, scope);
  }, [digits, hasSubmitted, submittedQuery, scope]);

  useEffect(() => {
    setActiveMatchIdx(0);
  }, [submittedQuery, scope]);

  useEffect(() => {
    if (result) {
      onResultChange?.(result);
    }
  }, [result, onResultChange]);

  const outcome = useMemo(
    () => (result ? describePiSearchOutcome(result) : null),
    [result]
  );

  const shorterCandidate = useMemo(
    () => (result && result.isValid && !result.found ? suggestShorterPrefix(result.query) : null),
    [result]
  );

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setHasSubmitted(true);
    setSubmittedQuery(draftQuery);
  };

  const applyQuery = (nextQuery: string) => {
    setDraftQuery(nextQuery);
    setHasSubmitted(true);
    setSubmittedQuery(nextQuery);
  };

  const matchCount = result?.allMatchIndices.length ?? 0;
  const safeMatchIdx = matchCount > 0 ? Math.min(activeMatchIdx, matchCount - 1) : 0;
  const currentMatchStart =
    result && result.found && matchCount > 0 ? result.allMatchIndices[safeMatchIdx] : null;
  const showValidationError = Boolean(result && !result.isValid);

  return (
    <div
      data-testid={testId}
      className="rounded-2xl border border-slate-800/85 bg-[#111726]/70 p-4 sm:p-6 space-y-5"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-3">
        <label
          htmlFor={inputId}
          className="block text-sm sm:text-base font-medium text-[#F4F1EA]"
        >
          {label}
        </label>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            id={inputId}
            type="text"
            inputMode="numeric"
            dir="ltr"
            autoComplete="off"
            spellCheck={false}
            value={draftQuery}
            onChange={(e) => setDraftQuery(e.target.value)}
            placeholder={placeholder}
            aria-invalid={showValidationError}
            aria-describedby={showValidationError ? `${errorId} ${scopeHintId}` : scopeHintId}
            className="flex-1 min-h-[46px] rounded-xl border border-slate-700/90 bg-[#070A12] px-4 py-2.5 font-mono text-base text-[#F4F1EA] placeholder:text-slate-500 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          />
          <button
            type="submit"
            disabled={!digits}
            className="shrink-0 inline-flex items-center justify-center gap-2 rounded-xl bg-sky-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-300 transition-colors min-h-[46px] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>بگرد</span>
          </button>
        </div>

        {/* Scope selector buttons */}
        <div
          role="group"
          aria-label="تعداد رقم‌های بررسی‌شده از π"
          className="flex flex-wrap items-center gap-2 pt-1"
        >
          <span className="text-xs text-[#939CAD] ml-1">تا چند رقم بگردیم؟</span>
          {scopes
            .filter((preset) => preset <= totalCount)
            .map((preset) => {
              const active = scope === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setScope(preset)}
                  className={`rounded-lg border px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                    active
                      ? 'border-sky-400/80 bg-sky-500/15 text-[#F4F1EA]'
                      : 'border-slate-800 bg-[#070A12]/60 text-[#C7CDD8] hover:border-slate-600 hover:text-[#F4F1EA]'
                  }`}
                >
                  {formatFaNumber(preset)} رقم
                </button>
              );
            })}
        </div>

        <p id={scopeHintId} className="text-xs text-[#939CAD] leading-relaxed">
          {outcome
            ? outcome.scopeCaption
            : `محدوده بررسی: ${formatFaNumber(Math.min(scope, totalCount))} رقمِ اول از ${formatFaNumber(totalCount)} رقم محلیِ عدد π`}
          {' · '}
          کاملاً خصوصی روی دستگاه خودت
        </p>
      </form>

      {/* Lazy dataset loading or error state */}
      {!digits && lazy.isLoading && (
        <p role="status" className="text-sm text-[#C7CDD8] py-4 text-center">
          در حال آماده کردن رقم‌های واقعی عدد π...
        </p>
      )}

      {!digits && lazy.error && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-rose-400/35 bg-rose-500/10 p-4 text-sm text-[#F4F1EA]"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
            <span>{lazy.error}</span>
          </span>
          <button
            type="button"
            onClick={lazy.retry}
            className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#111726] px-3.5 py-2 text-xs font-medium text-[#F4F1EA] hover:border-slate-500 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>دوباره امتحان کن</span>
          </button>
        </div>
      )}

      {/* Validation feedback */}
      {showValidationError && result && (
        <div
          id={errorId}
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-400/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-100"
        >
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-rose-300" aria-hidden="true" />
          <span>{result.validationError}</span>
        </div>
      )}

      {/* Valid match result */}
      {digits && result && result.isValid && outcome && (
        <div className="space-y-4">
          {result.found && currentMatchStart !== null && (
            <div className="space-y-2.5">
              <CenteredDigitRibbon
                digits={digits.slice(0, result.scope)}
                highlightStart={currentMatchStart}
                highlightLength={result.query.length}
                highlightTone="discovery"
                showPiIntegerPrefix
                reducedMotion={reducedMotion}
              />

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#939CAD]">
                <span>
                  شروع این تطابق: رقم{' '}
                  <strong className="font-semibold text-[#F4F1EA]">
                    {formatFaNumber(currentMatchStart + 1)}
                  </strong>{' '}
                  بعد از ممیز
                </span>

                {matchCount > 1 && (
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label="تطابق قبلی"
                      onClick={() =>
                        setActiveMatchIdx((i) => (i - 1 + matchCount) % matchCount)
                      }
                      className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-800 bg-[#070A12] text-[#C7CDD8] hover:border-slate-600 hover:text-[#F4F1EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span className="px-1.5 text-xs text-[#C7CDD8] tabular-nums">
                      {formatFaNumber(safeMatchIdx + 1)} از {formatFaNumber(matchCount)}
                    </span>
                    <button
                      type="button"
                      aria-label="تطابق بعدی"
                      onClick={() => setActiveMatchIdx((i) => (i + 1) % matchCount)}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-800 bg-[#070A12] text-[#C7CDD8] hover:border-slate-600 hover:text-[#F4F1EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          <DiscoveryHighlight tone={outcome.tone} title={outcome.headline}>
            <p>{outcome.detail}</p>
            <p className="mt-1.5 text-xs sm:text-sm text-[#939CAD]">
              {outcome.honestyNote}
            </p>
          </DiscoveryHighlight>

          {!result.found && (result.nextLargerScope !== null || shorterCandidate) && (
            <div className="flex flex-wrap items-center gap-2.5">
              {result.hasMoreLocalData && result.nextLargerScope !== null && (
                <button
                  type="button"
                  onClick={() => setScope(result.nextLargerScope as number)}
                  className="inline-flex items-center gap-2 rounded-xl border border-sky-400/60 bg-sky-500/12 px-4 py-2.5 text-xs sm:text-sm font-medium text-[#F4F1EA] hover:border-sky-300 transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                >
                  <Expand className="h-4 w-4 text-sky-300" aria-hidden="true" />
                  <span>بیشتر بگردیم (تا {formatFaNumber(result.nextLargerScope)} رقم)</span>
                </button>
              )}

              {shorterCandidate && (
                <button
                  type="button"
                  onClick={() => applyQuery(shorterCandidate)}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#070A12]/80 px-4 py-2.5 text-xs sm:text-sm font-medium text-[#C7CDD8] hover:border-slate-500 hover:text-[#F4F1EA] transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                >
                  <Scissors className="h-4 w-4 text-amber-300" aria-hidden="true" />
                  <span>
                    کوتاه‌ترش کن (<span dir="ltr" className="font-mono">{shorterCandidate}</span>)
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
