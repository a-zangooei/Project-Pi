import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Expand,
  Info,
  RotateCcw,
  Scissors,
  Search,
  Shuffle,
} from 'lucide-react';
import type { SceneComponentProps } from '../../../experience/types';
import { STORY_BEAT } from '../../../experience/storyFlow';
import { DEFAULT_PI_QUERY } from '../../../experience/flowEngine';
import { usePiDigits } from '../../../data/usePiDigits';
import {
  CH5_PI_SEARCH_PRESETS,
  DEFAULT_PI_SEARCH_SCOPE,
  describePiSearchOutcome,
  generateSeededPiCandidate,
  PI_SEARCH_SCOPES,
  searchPiWithinScope,
  suggestShorterPrefix,
  type PiScopedSearchResult,
} from '../../../lib/investigationLab';
import { formatFaNumber } from '../../../lib/persianFormat';
import { PiDigitMapCanvas } from '../../PiDigitMapCanvas';
import {
  CenteredDigitRibbon,
  ExperimentBox,
  ScientificBoundaryNote,
  StoryScene,
} from '../../stage';

interface Ch5AllNumbersState {
  draftQuery: string;
  submittedQuery: string;
  randomRoll: number;
  activeMatchCursor: number;
}

const Ch5PiAllNumbersScene: React.FC<SceneComponentProps<Ch5AllNumbersState>> = ({
  sceneMeta,
  experiment,
  experimentActions,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
  reducedMotion,
}) => {
  const initialQuery =
    experiment.piSearchQuery &&
    experiment.piSearchQuery !== DEFAULT_PI_QUERY &&
    /^[0-9]+$/.test(experiment.piSearchQuery)
      ? experiment.piSearchQuery
      : '12345';

  const draftQuery = sceneState?.draftQuery ?? initialQuery;
  const submittedQuery = sceneState?.submittedQuery ?? initialQuery;
  const randomRoll = sceneState?.randomRoll ?? 0;
  const activeMatchCursor = sceneState?.activeMatchCursor ?? 0;
  const scope = experiment.piSearchScope ?? DEFAULT_PI_SEARCH_SCOPE;

  const [hasInteracted, setHasInteracted] = useState(false);

  const { digits, totalCount, isLoading, error, retry } = usePiDigits({ enabled: true });

  const patchState = (partial: Partial<Ch5AllNumbersState>) => {
    setSceneState((prev) => ({
      draftQuery: prev?.draftQuery ?? draftQuery,
      submittedQuery: prev?.submittedQuery ?? submittedQuery,
      randomRoll: prev?.randomRoll ?? randomRoll,
      activeMatchCursor: prev?.activeMatchCursor ?? activeMatchCursor,
      ...partial,
    }));
  };

  const result = useMemo<PiScopedSearchResult | null>(() => {
    if (!digits) return null;
    return searchPiWithinScope(digits, submittedQuery, scope, 18);
  }, [digits, submittedQuery, scope]);

  const outcome = useMemo(
    () => (result ? describePiSearchOutcome(result) : null),
    [result]
  );

  const shorterCandidate = useMemo(
    () => (result && result.isValid && !result.found ? suggestShorterPrefix(result.query) : null),
    [result]
  );

  const applySearch = (nextQuery: string, nextRandomRoll = randomRoll) => {
    setHasInteracted(true);
    markCompleted();
    patchState({
      draftQuery: nextQuery,
      submittedQuery: nextQuery,
      randomRoll: nextRandomRoll,
      activeMatchCursor: 0,
    });
    const probe = digits ? searchPiWithinScope(digits, nextQuery, scope) : null;
    if (probe?.isValid) {
      experimentActions.setPiSearchQuery(probe.query);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    applySearch(draftQuery);
  };

  const handleGenerateRandom = () => {
    const nextRoll = randomRoll + 1;
    const candidate = generateSeededPiCandidate(experiment.seed, nextRoll);
    applySearch(candidate, nextRoll);
  };

  const handleScopeChange = (nextScope: number) => {
    setHasInteracted(true);
    markCompleted();
    experimentActions.setPiSearchScope(nextScope);
    patchState({ activeMatchCursor: 0 });
  };

  const matchCount = result?.allMatchIndices.length ?? 0;
  const safeCursor = matchCount > 0 ? Math.min(activeMatchCursor, matchCount - 1) : 0;
  const currentMatchStart =
    result && result.found && matchCount > 0 ? result.allMatchIndices[safeCursor] : null;

  const isLeadingThreeCase = Boolean(result?.isValid && result.query.startsWith('31415'));

  const visual = (
    <div className="space-y-4">
      {isLoading && !digits && (
        <p role="status" className="text-sm text-[#C7CDD8] py-4 text-center">
          در حال بارگذاری {formatFaNumber(totalCount)} رقم واقعی عدد π…
        </p>
      )}

      {error && !digits && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-rose-400/35 bg-rose-500/10 p-4 text-sm text-[#F4F1EA]"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
            <span>{error}</span>
          </span>
          <button
            type="button"
            onClick={retry}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#111726] px-3.5 py-2 text-xs font-medium text-[#F4F1EA] hover:border-slate-500 min-h-[44px]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>دوباره امتحان کن</span>
          </button>
        </div>
      )}

      {digits && result && !result.isValid && (
        <div
          role="alert"
          data-testid="ch5-search-validation-error"
          className="flex items-start gap-2 rounded-xl border border-rose-400/45 bg-rose-500/10 px-4 py-3 text-sm text-rose-100"
        >
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-rose-300" aria-hidden="true" />
          <span>{result.validationError}</span>
        </div>
      )}

      {digits && result && result.isValid && (
        <div className="space-y-3">
          {result.found && currentMatchStart !== null ? (
            <>
              <CenteredDigitRibbon
                digits={digits.slice(0, result.scope)}
                highlightStart={currentMatchStart}
                highlightLength={result.query.length}
                highlightTone="discovery"
                showPiIntegerPrefix
                reducedMotion={reducedMotion}
                testId="ch5-all-numbers-ribbon"
              />

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#939CAD]">
                <span>
                  شروع این تطابق: جایگاه{' '}
                  <strong data-testid="ch5-all-numbers-pos" className="text-[#F4F1EA] tabular-nums">
                    {formatFaNumber(currentMatchStart + 1)}
                  </strong>{' '}
                  بعد از ممیز (<span dir="ltr" className="font-mono text-sky-300">3.</span> شامل نیست)
                </span>

                {matchCount > 1 && (
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label="تطابق قبلی"
                      onClick={() =>
                        patchState({ activeMatchCursor: (safeCursor - 1 + matchCount) % matchCount })
                      }
                      className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 bg-[#070A12] text-[#C7CDD8] hover:border-slate-600"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span className="px-1.5 text-xs text-[#C7CDD8] tabular-nums">
                      {formatFaNumber(safeCursor + 1)} از {formatFaNumber(matchCount)}
                    </span>
                    <button
                      type="button"
                      aria-label="تطابق بعدی"
                      onClick={() =>
                        patchState({ activeMatchCursor: (safeCursor + 1) % matchCount })
                      }
                      className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 bg-[#070A12] text-[#C7CDD8] hover:border-slate-600"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="space-y-3 rounded-xl border border-slate-800 bg-[#070A12] p-4">
              <CenteredDigitRibbon
                digits={digits.slice(0, result.scope)}
                highlightStart={null}
                cursorIndex={0}
                showPiIntegerPrefix
                reducedMotion={reducedMotion}
                testId="ch5-all-numbers-ribbon"
              />
              <p className="text-xs text-[#939CAD] text-center">
                جستجو فقط در {formatFaNumber(result.scope)} رقمِ اولِ بعد از ممیز انجام شد و{' '}
                <span dir="ltr" className="font-mono text-rose-300 font-semibold">
                  {result.query}
                </span>{' '}
                در این پیشوندِ محدود دیده نشد.
              </p>

              {isLeadingThreeCase && (
                <div className="flex items-start gap-2 rounded-xl border border-sky-400/35 bg-sky-500/8 px-3.5 py-2.5 text-xs text-[#C7CDD8] leading-relaxed">
                  <Info className="h-4 w-4 mt-0.5 shrink-0 text-sky-300" aria-hidden="true" />
                  <span>
                    نکتهٔ ظریف: ابتدای عدد پی{' '}
                    <span dir="ltr" className="font-mono text-sky-300">
                      3.14159…
                    </span>{' '}
                    است که رقم <span dir="ltr" className="font-mono">3</span> پیش از ممیز قرار دارد. در
                    جستجوی استانداردِ ما جایگاه ۱ از نخستین رقم <strong>بعد از ممیز</strong> (
                    <span dir="ltr" className="font-mono">14159…</span>) شروع می‌شود، و الگوی کاملِ{' '}
                    <span dir="ltr" className="font-mono">314159</span> در این {formatFaNumber(result.scope)}{' '}
                    رقمِ بعد از ممیز تکرار نشده است!
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );

  const controls = (
    <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
      {/* Suggested presets + random generator */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-[#939CAD]">الگوهای پیشنهادی:</span>
        {CH5_PI_SEARCH_PRESETS.map((preset) => {
          const active = result?.isValid && result.query === preset.query;
          return (
            <button
              key={preset.id}
              type="button"
              data-testid={`ch5-preset-${preset.query}`}
              aria-pressed={active}
              onClick={() => applySearch(preset.query)}
              className={`rounded-lg border px-3 py-2 text-xs sm:text-sm font-mono tabular-nums transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                active
                  ? 'border-amber-400 bg-amber-400/18 text-amber-200 font-bold'
                  : 'border-slate-700 bg-[#070A12] text-[#C7CDD8] hover:border-slate-500 hover:text-[#F4F1EA]'
              }`}
            >
              {preset.query}
            </button>
          );
        })}

        <button
          type="button"
          data-testid="ch5-random-pattern-btn"
          onClick={handleGenerateRandom}
          className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-sky-400/60 bg-sky-500/10 px-3.5 py-2 text-xs sm:text-sm font-medium text-sky-200 hover:bg-sky-500/20 transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>ساخت الگوی تصادفی</span>
        </button>
      </div>

      {/* Custom pattern form */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <input
          type="text"
          inputMode="numeric"
          dir="ltr"
          autoComplete="off"
          spellCheck={false}
          data-testid="ch5-all-numbers-input"
          value={draftQuery}
          onChange={(e) => patchState({ draftQuery: e.target.value })}
          placeholder="مثلاً 12345 یا 999999"
          aria-label="الگوی دلخواه عددی برای جستجو در رقم‌های بعد از ممیز پی (حداکثر ۲۴ رقم)"
          className="flex-1 min-h-[46px] rounded-xl border border-slate-700/90 bg-[#070A12] px-4 py-2.5 font-mono text-base text-[#F4F1EA] placeholder:text-slate-500 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        />
        <button
          type="submit"
          data-testid="ch5-all-numbers-submit"
          disabled={!digits}
          className="shrink-0 inline-flex items-center justify-center gap-2 rounded-xl bg-sky-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-300 transition-colors min-h-[46px] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
        >
          <Search className="h-4 w-4" aria-hidden="true" />
          <span>جستجو در π</span>
        </button>
      </div>

      {/* Scope controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div
          role="group"
          aria-label="محدوده جستجو از ارقام بعد از ممیز پی"
          className="flex flex-wrap items-center gap-1.5"
        >
          <span className="text-xs text-[#939CAD] ml-1">محدودهٔ بررسی محلی:</span>
          {PI_SEARCH_SCOPES.filter((s) => s <= totalCount).map((presetScope) => {
            const active = scope === presetScope;
            return (
              <button
                key={presetScope}
                type="button"
                aria-pressed={active}
                onClick={() => handleScopeChange(presetScope)}
                className={`rounded-lg border px-3 py-1.5 text-xs tabular-nums transition-colors min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  active
                    ? 'border-sky-400/80 bg-sky-500/15 text-[#F4F1EA] font-semibold'
                    : 'border-slate-800 bg-[#070A12] text-[#C7CDD8] hover:border-slate-600'
                }`}
              >
                {formatFaNumber(presetScope)} رقم
              </button>
            );
          })}
        </div>

        <span className="text-[11px] text-[#939CAD]">
          ارقام فارسی/انگلیسی تا ۲۴ رقم · بدون ذخیره در لینک
        </span>
      </div>

      {/* Quick recovery buttons when pattern isn't found */}
      {digits && result && result.isValid && !result.found && (result.nextLargerScope || shorterCandidate) && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {result.hasMoreLocalData && result.nextLargerScope !== null && (
            <button
              type="button"
              onClick={() => handleScopeChange(result.nextLargerScope as number)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/50 bg-sky-500/10 px-3.5 py-2 text-xs sm:text-sm font-medium text-[#F4F1EA] hover:border-sky-300 min-h-[42px]"
            >
              <Expand className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
              <span>گسترش به {formatFaNumber(result.nextLargerScope)} رقم</span>
            </button>
          )}
          {shorterCandidate && (
            <button
              type="button"
              onClick={() => applySearch(shorterCandidate)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#070A12] px-3.5 py-2 text-xs sm:text-sm text-[#C7CDD8] hover:border-amber-400/60 min-h-[42px]"
            >
              <Scissors className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              <span>
                امتحان کوتاه‌تر (<span dir="ltr" className="font-mono text-amber-300">{shorterCandidate}</span>)
              </span>
            </button>
          )}
        </div>
      )}
    </form>
  );

  return (
    <StoryScene
      eyebrow="فصل ۵ · آزمایش زندهٔ ارقام π"
      question="آیا همهٔ اعداد در π وجود دارند؟"
      lead="حالا خودت امتحان کن! اینجا در قالب مسیر آموزشی فصل پنجم، الگوهای پیشنهادی یا عدد دلخواهت را در ۱۰۰٬۰۰۰ رقم واقعیِ بعد از ممیز و نقشهٔ تصویری آن‌ها بیازما (در آزمایشگاه نهایی هم می‌توانی همین جستجوگر را آزادانه کنار سکه و تصادف مقایسه کنی)."
      beat={STORY_BEAT.DISCOVERY}
      experimentHeading={null}
      experiment={
        <div className="space-y-4">
          <ExperimentBox
            goal="جستجو در ۱۰۰٬۰۰۰ رقمِ اولِ بعد از ممیز عدد π"
            prompt="تمام شمارش‌ها از رقمِ اولِ بعد از ممیز (۱۴۱۵۹…) شروع می‌شود و حداکثر ۱۰۰٬۰۰۰ رقم محلیِ واقعی بررسی می‌شوند."
            visual={visual}
            controls={controls}
            result={
              outcome ? (
                <div data-testid="ch5-all-numbers-outcome" className="space-y-1">
                  <p className="font-semibold text-[#F4F1EA]">{outcome.headline}</p>
                  <p className="text-xs sm:text-sm text-[#C7CDD8]">{outcome.detail}</p>
                  <p className="text-xs text-[#939CAD]">{outcome.honestyNote}</p>
                </div>
              ) : (
                <span>در حال آماده کردن آزمایش جستجو…</span>
              )
            }
            resultTone={
              !result
                ? 'neutral'
                : !result.isValid
                ? 'caution'
                : result.found
                ? 'correct'
                : 'discovery'
            }
            onReset={
              hasInteracted || submittedQuery !== '12345' || scope !== 100_000
                ? () => {
                    experimentActions.setPiSearchScope(100_000);
                    applySearch('12345', 0);
                  }
                : undefined
            }
            resetLabel="بازگشت به ۱۲۳۴۵"
          />

          <ScientificBoundaryNote title="نتیجهٔ محدود چه می‌گوید؟">
            پیدا شدن یک عدد در ۱۰۰٬۰۰۰ رقم فقط ثابت می‌کند <strong>همان عدد همین‌جاست</strong>؛ و پیدا
            نشدنِ <span dir="ltr" className="font-mono text-[#F4F1EA]">777777</span> در این محدوده هرگز
            نشان نمی‌دهد که در ادامهٔ بی‌انتهای π وجود ندارد.
          </ScientificBoundaryNote>
        </div>
      }
      result={null}
      discoveryTitle="یک مرزِ مهم در آزمایش زنده"
      discoveryTone="discovery"
      discovery={
        <p>
          ما در دستگاه خودمان فقط به یک بخش متناهی (۱۰۰٬۰۰۰ رقم اول) دسترسی داریم. پس برای اینکه
          بپرسیم «آیا <strong>همهٔ</strong> رشته‌های محدود در کلِ π وجود دارند؟» باید قدم بعدی را
          ببینیم.
        </p>
      }
      deepDiveLabel="بیشتر بدانیم: نقشهٔ تصویری ۱۰۰٬۰۰۰ رقم و توضیح جستجو"
      deepDive={
        digits && result && result.isValid ? (
          <div className="space-y-3 pt-1">
            <p className="text-xs sm:text-sm text-[#C7CDD8] leading-relaxed">
              کل جستجو به‌صورت کاملاً محلی روی ۱۰۰٬۰۰۰ رقمِ اعشار بعد از{' '}
              <span dir="ltr" className="font-mono text-sky-300">3.</span> انجام می‌شود. برای مثال،
              الگوی <span dir="ltr" className="font-mono text-amber-300">12345</span> دقیقاً از رقم
              ۴۹٬۷۰۲ بعد از ممیز آغاز می‌شود، اما <span dir="ltr" className="font-mono">777777</span>{' '}
              و <span dir="ltr" className="font-mono">314159</span> در این صدهزار رقمِ اولِ بعد از
              ممیز نیامده‌اند.
            </p>
            <PiDigitMapCanvas
              query={result.query}
              matchIndices={[...result.allMatchIndices]}
            />
          </div>
        ) : undefined
      }
      onContinue={() => {
        markCompleted();
        goNext();
      }}
      continueLabel={sceneMeta.continueLabel ?? 'یک سؤال بزرگ‌تر دربارهٔ بی‌نهایتِ π'}
      reducedMotion={reducedMotion}
      testId="scene-ch5-pi-all-numbers"
    />
  );
};

export default Ch5PiAllNumbersScene;
