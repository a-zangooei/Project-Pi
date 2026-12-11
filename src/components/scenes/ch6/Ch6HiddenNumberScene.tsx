import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Check, ChevronLeft, ChevronRight, HelpCircle, RotateCcw, Search } from 'lucide-react';
import { usePiDigits } from '../../../data/usePiDigits';
import type { SceneComponentProps } from '../../../experience/types';
import {
  DEFAULT_PI_SEARCH_SCOPE,
  getPiMatchContextSlice,
  PI_SEARCH_SCOPES,
  searchPiWithinScope,
  suggestShorterPrefix,
} from '../../../lib/investigationLab';
import { getProbabilitySummary } from '../../../lib/probability';
import {
  formatFaNumber,
  formatPercentFa,
  formatScientificProbability,
} from '../../../lib/persianFormat';
import {
  CenteredDigitRibbon,
  DiscoveryHighlight,
  NarrativePrompt,
  OptionalDeepDive,
  ProgressiveReveal,
  SceneContinue,
  ScientificBoundaryNote,
} from '../../stage';

interface Ch6NumberState {
  query: string;
  scope: number;
  hasSearched: boolean;
  matchCursor: number;
}

const NUMBER_EXAMPLES: readonly { query: string; label: string; hint: string }[] = [
  { query: '800102', label: 'تاریخ نمونه (ازپیش‌تعیین‌شده)', hint: '۲ فروردین ۱۳۸۰' },
  { query: '0912', label: 'پیش‌شماره فرضی (ازپیش‌تعیین‌شده)', hint: 'چهار رقم آشنا' },
  { query: '1415', label: 'عدد آغازین (ازپیش‌تعیین‌شده)', hint: 'چهار رقم بعد از ممیز' },
  { query: '777777', label: 'عدد شش‌رقمی (آزمون کمیابی)', hint: 'آزمون کمیابی' },
];

const Ch6HiddenNumberScene: React.FC<SceneComponentProps<Ch6NumberState>> = ({
  sceneMeta,
  experiment,
  sceneState,
  setSceneState,
  isCompleted,
  markCompleted,
  goNext,
  goPrev,
  reducedMotion,
}) => {
  const { digits, totalCount, isLoading, error, retry } = usePiDigits({ enabled: true });

  const initialDefaultQuery =
    experiment.piSearchQuery && experiment.piSearchQuery.trim()
      ? experiment.piSearchQuery.trim()
      : '800102';

  const activeQuery = sceneState?.query ?? initialDefaultQuery;
  const activeScope = sceneState?.scope ?? experiment.piSearchScope ?? DEFAULT_PI_SEARCH_SCOPE;
  const hasSearched = sceneState?.hasSearched ?? false;
  const matchCursor = sceneState?.matchCursor ?? 0;

  const [draftInput, setDraftInput] = useState(activeQuery);

  useEffect(() => {
    setDraftInput(activeQuery);
  }, [activeQuery]);

  useEffect(() => {
    if (hasSearched && !isCompleted) {
      markCompleted();
    }
  }, [hasSearched, isCompleted, markCompleted]);

  const result = useMemo(() => {
    if (!digits) return null;
    return searchPiWithinScope(digits, activeQuery, activeScope, 18);
  }, [digits, activeQuery, activeScope]);

  const activeMatchIdx = useMemo(() => {
    if (!result || !result.found || result.allMatchIndices.length === 0) return null;
    const safeIdx = Math.max(0, Math.min(result.allMatchIndices.length - 1, matchCursor));
    return result.allMatchIndices[safeIdx];
  }, [matchCursor, result]);

  const contextSlice = useMemo(() => {
    if (!digits || !result || !result.found || activeMatchIdx === null) return null;
    return getPiMatchContextSlice(digits, activeMatchIdx, result.query.length, 16, result.scope);
  }, [activeMatchIdx, digits, result]);

  const applySearch = (nextQuery: string, nextScope = activeScope) => {
    setDraftInput(nextQuery);
    setSceneState({
      query: nextQuery,
      scope: nextScope,
      hasSearched: true,
      matchCursor: 0,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    applySearch(draftInput, activeScope);
  };

  const shorterCandidate = useMemo(() => {
    if (!result || !result.isValid || result.found) return null;
    return suggestShorterPrefix(result.query);
  }, [result]);

  const iidProbabilityModel = useMemo(() => {
    if (!result || !result.isValid) return null;
    return getProbabilitySummary(result.query, result.searchedDigitsCount);
  }, [result]);

  return (
    <div data-testid="scene-ch6-hidden-number" className="space-y-6">
      <NarrativePrompt
        eyebrow="فصل ۶ · پرسش اول"
        title="آیا شمارهٔ من در π هست؟"
        lead="تا اینجا فهمیدیم ارقام π بی‌پایان‌اند، اما هنوز نمی‌دانیم همه‌چیز در آن‌ها هست یا نه. قبل از حرف زدن دربارهٔ کلمه‌ها و کتاب‌ها، بگذار از یک چیزِ ساده شروع کنیم: یک عدد دلخواه."
      />

      {/* Search workbench */}
      <section
        aria-label="جستجوی عدد دلخواه در ارقام واقعی عدد پی"
        className="rounded-2xl stage-surface p-4 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs sm:text-sm font-medium text-[#C7CDD8]">
            یک تاریخ، شمارهٔ فرضی یا عدد دلخواه را انتخاب کن یا بنویس:
          </span>
          <span className="text-xs text-[#939CAD] tabular-nums">
            شمارش از رقم ۱ بعد از ممیز (۳٫…)
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {NUMBER_EXAMPLES.map((preset) => {
            const active = activeQuery === preset.query && hasSearched;
            return (
              <button
                key={preset.query}
                type="button"
                data-testid={`ch6-num-preset-${preset.query}`}
                aria-pressed={active}
                onClick={() => applySearch(preset.query)}
                className={`rounded-xl border px-3 py-2 text-right transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  active
                    ? 'border-sky-400 bg-sky-500/15 text-sky-100'
                    : 'border-slate-700 bg-[#0A0E17] text-[#C7CDD8] hover:border-slate-500'
                }`}
              >
                <span dir="ltr" className="block font-mono text-xs sm:text-sm font-bold text-[#F4F1EA]">
                  {preset.query}
                </span>
                <span className="block text-[11px] text-[#939CAD]">{preset.label}</span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            dir="ltr"
            inputMode="numeric"
            value={draftInput}
            onChange={(e) => setDraftInput(e.target.value)}
            placeholder="مثلاً 800102 یا 13720514"
            aria-label="عدد دلخواه برای جستجو در ارقام بعد از ممیز پی"
            className="flex-1 rounded-xl border border-slate-700 bg-[#070A12] px-4 py-2.5 font-mono text-base text-[#F4F1EA] placeholder:text-slate-500 focus:border-sky-400 focus:outline-none min-h-[46px]"
          />
          <button
            type="submit"
            data-testid="ch6-num-search-submit"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-300 transition-colors min-h-[46px] shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>جستجو در π</span>
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs text-[#939CAD]">محدودهٔ بررسی:</span>
          {PI_SEARCH_SCOPES.map((presetScope) => {
            const active = activeScope === presetScope;
            return (
              <button
                key={presetScope}
                type="button"
                onClick={() => applySearch(draftInput || activeQuery, presetScope)}
                aria-pressed={active}
                className={`rounded-lg border px-2.5 py-1.5 text-xs tabular-nums transition-colors min-h-[38px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  active
                    ? 'border-sky-400/80 bg-sky-500/15 text-sky-200 font-semibold'
                    : 'border-slate-800 bg-[#0A0E17] text-[#939CAD] hover:text-[#F4F1EA]'
                }`}
              >
                {formatFaNumber(presetScope)} رقم
              </button>
            );
          })}
        </div>

        {/* Result Area */}
        {isLoading && (
          <div className="rounded-xl stage-well p-4 text-xs text-[#939CAD]">
            در حال بارگذاری ارقام واقعی عدد π…
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose-400/40 bg-rose-500/10 p-4 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-200"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={retry}
              className="inline-flex items-center gap-1 rounded-lg bg-rose-400 px-3 py-1.5 font-semibold text-slate-950"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>تلاش دوباره</span>
            </button>
          </div>
        )}

        {hasSearched && result && !isLoading && (
          <div
            data-testid="ch6-num-search-result"
            className="rounded-xl stage-well p-4 sm:p-5 space-y-3"
          >
            {!result.isValid ? (
              <div className="flex items-start gap-2.5 text-xs sm:text-sm text-amber-200">
                <AlertCircle className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1">
                  <p className="font-semibold">این ورودی قابل جستجو نیست</p>
                  <p className="text-[#C7CDD8]">{result.validationError}</p>
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs sm:text-sm">
                  <div className="rounded-lg bg-[#0A0E17] border border-slate-800 px-3 py-2.5">
                    <span className="block text-[11px] text-[#939CAD]">عدد مورد جستجو</span>
                    <span dir="ltr" className="font-mono font-bold text-[#F4F1EA]">
                      {result.query}
                    </span>
                  </div>
                  <div className="rounded-lg bg-[#0A0E17] border border-slate-800 px-3 py-2.5">
                    <span className="block text-[11px] text-[#939CAD]">نتیجه</span>
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        result.found ? 'text-emerald-300' : 'text-amber-300'
                      }`}
                    >
                      {result.found ? (
                        <>
                          <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>
                            پیدا شد · جایگاه {formatFaNumber(result.firstPosition1Based ?? 0)}
                          </span>
                        </>
                      ) : (
                        <>
                          <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>پیدا نشد</span>
                        </>
                      )}
                    </span>
                  </div>
                  <div className="rounded-lg bg-[#0A0E17] border border-slate-800 px-3 py-2.5">
                    <span className="block text-[11px] text-[#939CAD]">ارقام بررسی‌شدهٔ π</span>
                    <span className="font-semibold text-[#F4F1EA] tabular-nums">
                      {formatFaNumber(result.searchedDigitsCount)} رقم
                    </span>
                  </div>
                </div>

                {result.found && digits && activeMatchIdx !== null && contextSlice ? (
                  <div className="space-y-2.5">
                    <CenteredDigitRibbon
                      digits={digits}
                      highlightStart={activeMatchIdx}
                      highlightLength={result.query.length}
                      showPiIntegerPrefix={activeMatchIdx === 0}
                      reducedMotion={reducedMotion}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#939CAD]">
                      <span className="tabular-nums">
                        تعداد وقوع در این محدوده: {formatFaNumber(result.totalOccurrences)} بار
                        {' · '}
                        بازدید از جایگاه {formatFaNumber(contextSlice.matchStartPosition1Based)} بعد از ممیز
                      </span>
                      {result.allMatchIndices.length > 1 && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setSceneState({
                                query: activeQuery,
                                scope: activeScope,
                                hasSearched: true,
                                matchCursor:
                                  (matchCursor - 1 + result.allMatchIndices.length) %
                                  result.allMatchIndices.length,
                              })
                            }
                            aria-label="وقوع قبلی"
                            className="rounded-lg border border-slate-700 bg-[#0A0E17] p-1.5 text-[#C7CDD8] hover:text-[#F4F1EA]"
                          >
                            <ChevronRight className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <span className="tabular-nums text-[11px]">
                            {formatFaNumber((matchCursor % result.allMatchIndices.length) + 1)} از{' '}
                            {formatFaNumber(result.allMatchIndices.length)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setSceneState({
                                query: activeQuery,
                                scope: activeScope,
                                hasSearched: true,
                                matchCursor: (matchCursor + 1) % result.allMatchIndices.length,
                              })
                            }
                            aria-label="وقوع بعدی"
                            className="rounded-lg border border-slate-700 bg-[#0A0E17] p-1.5 text-[#C7CDD8] hover:text-[#F4F1EA]"
                          >
                            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5 text-xs sm:text-sm text-[#C7CDD8]">
                    <p>
                      در <strong className="text-[#F4F1EA]">{formatFaNumber(result.searchedDigitsCount)}</strong>{' '}
                      رقمِ اولِ بعد از ممیز، این عدد پیدا نشد — اما نبودن در این پیشوندِ محدود دربارهٔ ادامهٔ بی‌پایان π چیزی را رد نمی‌کند.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {result.nextLargerScope !== null && (
                        <button
                          type="button"
                          onClick={() => applySearch(activeQuery, result.nextLargerScope as number)}
                          className="rounded-lg border border-sky-400/60 bg-sky-500/12 px-3 py-1.5 text-xs font-medium text-sky-200 hover:bg-sky-500/20 min-h-[38px]"
                        >
                          گسترش جستجو تا {formatFaNumber(result.nextLargerScope)} رقم
                        </button>
                      )}
                      {shorterCandidate && (
                        <button
                          type="button"
                          onClick={() => applySearch(shorterCandidate, activeScope)}
                          className="rounded-lg border border-slate-700 bg-[#0A0E17] px-3 py-1.5 text-xs text-[#C7CDD8] hover:border-slate-500 min-h-[38px]"
                        >
                          امتحان نسخه کوتاه‌تر ({shorterCandidate})
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </section>

      <ProgressiveReveal show={hasSearched} reducedMotion={reducedMotion} className="space-y-4">
        <DiscoveryHighlight tone="discovery" title="یک پرسش برای ادامهٔ مسیر">
          <p className="text-sm sm:text-base font-medium text-[#F4F1EA]">
            «اگر شماره‌ای را پیدا کنیم، آیا این اتفاق عجیب است؟»
          </p>
          <p className="text-xs sm:text-sm text-[#C7CDD8] mt-1">
            فعلاً برای قضاوت عجله نکنیم! در صفحه‌های بعدی سراغِ کلمه‌ها، جمله‌ها و کتاب‌ها می‌رویم تا سرنخِ کامل دستمان بیاید.
          </p>
        </DiscoveryHighlight>

        <ScientificBoundaryNote title="مرز جستجوی محلی">
          تمام جستجوها کاملاً روی دستگاه خودت و فقط روی {formatFaNumber(totalCount)} رقم محلی بعد از ممیز («۳٫») انجام می‌شوند و هیچ عدد شخصی به اینترنت ارسال نمی‌شود.
        </ScientificBoundaryNote>

        <OptionalDeepDive label="چرا یک عدد ۴ رقمی راحت‌تر از ۶ یا ۸ رقمی پیدا می‌شود؟ (مدل نظری)">
          <div className="space-y-2.5 text-xs sm:text-sm text-[#C7CDD8] leading-relaxed">
            {iidProbabilityModel && (
              <div className="rounded-xl stage-well p-3.5 space-y-1.5">
                <p className="font-semibold text-[#F4F1EA]">
                  مقایسهٔ الگوی <span dir="ltr" className="font-mono text-amber-300">{iidProbabilityModel.pattern}</span> در مدلِ تصادفیِ مستقل و یکنواخت (طول <span dir="ltr" className="font-mono">{formatFaNumber(iidProbabilityModel.sequenceLength)}</span> رقم):
                </p>
                <ul className="space-y-1 text-xs">
                  <li>
                    • شانسِ دقیقاً در <strong>یک جایگاه ثابت</strong> (<span dir="ltr" className="font-mono">10^-k</span>):{' '}
                    <strong className="text-sky-300">
                      {formatScientificProbability(iidProbabilityModel.singlePositionProbability)}
                    </strong>
                  </li>
                  <li>
                    • تعداد <strong>جایگاه‌های شروعِ ممکن</strong> (<span dir="ltr" className="font-mono">N − k + 1</span>):{' '}
                    <strong className="text-[#F4F1EA] tabular-nums">
                      {formatFaNumber(iidProbabilityModel.possibleStartPositions)} پنجره
                    </strong>{' '}
                    (پنجره‌های هم‌پوشان مستقل نیستند)
                  </li>
                  <li>
                    • شانسِ <strong>دست‌کم یک‌بار دیده شدن</strong> در کل این بازه (مدلِ تصادفیِ مستقل، با احتساب هم‌پوشانی):{' '}
                    <strong className="text-emerald-300 tabular-nums">
                      {formatPercentFa(iidProbabilityModel.exactSequenceProbability, 3)}
                    </strong>
                  </li>
                </ul>
              </div>
            )}
            <p>
              در مدلِ نظریِ یکنواخت و مستقل برای <strong>۱۰۰٬۰۰۰ رقم</strong>، شانسِ دیدن یک الگوی ۴ رقمی حدود{' '}
              <strong className="text-[#F4F1EA]">۹۹٫۹۹۵٪</strong>، الگوی ۵ رقمی حدود{' '}
              <strong className="text-[#F4F1EA]">۶۳٫۲٪</strong> و الگوی ۶ رقمی حدود{' '}
              <strong className="text-[#F4F1EA]">۹٫۵٪</strong> است (این‌ها برآوردهای مدلِ نظری هستند و به‌تنهایی اثباتی برای عدد π نیستند).
            </p>
          </div>
        </OptionalDeepDive>

        <SceneContinue
          label={sceneMeta.continueLabel ?? 'مرحلهٔ بعد: تبدیل حروف به عدد'}
          onContinue={() => goNext()}
        />
      </ProgressiveReveal>

      {goPrev && (
        <div>
          <button
            type="button"
            onClick={goPrev}
            className="text-xs sm:text-sm text-[#C7CDD8] hover:text-[#F4F1EA] min-h-[40px]"
          >
            ← بازگشت به فصل ۵
          </button>
        </div>
      )}
    </div>
  );
};

export default Ch6HiddenNumberScene;
