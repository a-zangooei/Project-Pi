import React, { useMemo } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Expand,
  Eye,
  RotateCcw,
  Scissors,
  Search,
} from 'lucide-react';
import type { SceneComponentProps } from '../../../experience/types';
import { usePiDigits } from '../../../data/usePiDigits';
import {
  DEFAULT_PI_SEARCH_SCOPE,
  getPiMatchContextSlice,
  searchPiWithinScope,
  suggestShorterPrefix,
} from '../../../lib/investigationLab';
import { getBirthdayOddsSummary } from '../../../lib/piChallenge';
import { formatFaNumber, formatPercentFa } from '../../../lib/persianFormat';
import {
  NarrativePrompt,
  OptionalDeepDive,
  ScenePrompt,
} from '../../stage/NarrativeBlock';
import {
  ChoiceGroup,
  DiscoveryHighlight,
  SceneContinue,
  type ChoiceOption,
} from '../../stage/InteractionPrimitives';
import { ProgressiveReveal } from '../../stage/ProgressiveReveal';
import { PiDigitMapCanvas } from '../../PiDigitMapCanvas';
import { CenteredDigitRibbon } from '../../stage/CenteredDigitRibbon';

type ExpectationChoice = 'expected' | 'surprised' | 'unsure';
type ContextPaddingMode = 12 | 36 | 100;

interface Ch5ResultState {
  expectation: ExpectationChoice | null;
  matchCursor: number;
  contextPadding: ContextPaddingMode;
  overrideQuery: string | null;
  overrideScope: number | null;
  showTailEdge: boolean;
  lastActionNote: string | null;
}

const EXPECTATION_OPTIONS: readonly ChoiceOption<ExpectationChoice>[] = [
  { id: 'expected', label: 'بله، حدس می‌زدم پیدایش کنم' },
  { id: 'surprised', label: 'نه، راستش کمی غافلگیر شدم' },
  { id: 'unsure', label: 'مطمئن نبودم چه می‌شود' },
];

const CONTEXT_MODES: readonly { value: ContextPaddingMode; label: string }[] = [
  { value: 12, label: 'نمای نزدیک' },
  { value: 36, label: 'بافت بیشتر (±۳۶)' },
  { value: 100, label: 'بافت گسترده (±۱۰۰)' },
];

const EXPECTATION_REPLIES: Record<ExpectationChoice, string> = {
  expected:
    'شهودت درباره این بخشِ مشخص درست از آب درآمد — وقتی ده‌ها هزار پنجره داریم، خیلی از الگوهای کوتاه یا میانی زودتر از انتظار سر و کله‌شان پیدا می‌شود.',
  surprised:
    'حس کاملاً طبیعی است! دیدنِ یک عددِ آشنا وسط هزاران رقمِ پی همیشه لحظهٔ جالبی است، چون مغز ما فقط همین یک پنجرهٔ روشن را می‌بیند و ده‌ها هزار پنجرهٔ قبلی را فراموش می‌کند.',
  unsure:
    'همین تردید نقطهٔ شروع خوبی برای نگاه علمی است: تا قبل از بررسیِ واقعیِ ارقام، فقط می‌توانستیم حدس بزنیم و حالا یک مشاهدهٔ عینی داریم.',
};

const Ch5PiResultScene: React.FC<SceneComponentProps<Ch5ResultState>> = ({
  sceneMeta,
  experiment,
  experimentActions,
  sceneState,
  setSceneState,
  markCompleted,
  goToScene,
  goNext,
  reducedMotion,
}) => {
  const { digits, totalCount, isLoading, error, retry } = usePiDigits({ enabled: true });

  const sharedScope = experiment.piSearchScope ?? DEFAULT_PI_SEARCH_SCOPE;
  const activeQuery = sceneState?.overrideQuery ?? experiment.piSearchQuery ?? '800102';
  const activeScope = sceneState?.overrideScope ?? sharedScope;

  const expectation = sceneState?.expectation ?? null;
  const matchCursor = sceneState?.matchCursor ?? 0;
  const contextPadding = sceneState?.contextPadding ?? 12;
  const showTailEdge = sceneState?.showTailEdge ?? false;
  const lastActionNote = sceneState?.lastActionNote ?? null;

  const patchState = (partial: Partial<Ch5ResultState>, complete = false) => {
    setSceneState((prev) => ({
      expectation: prev?.expectation ?? expectation,
      matchCursor: prev?.matchCursor ?? matchCursor,
      contextPadding: prev?.contextPadding ?? contextPadding,
      overrideQuery:
        partial.overrideQuery !== undefined
          ? partial.overrideQuery
          : (prev?.overrideQuery ?? null),
      overrideScope:
        partial.overrideScope !== undefined
          ? partial.overrideScope
          : (prev?.overrideScope ?? null),
      showTailEdge: prev?.showTailEdge ?? showTailEdge,
      lastActionNote:
        partial.lastActionNote !== undefined
          ? partial.lastActionNote
          : (prev?.lastActionNote ?? null),
      ...partial,
    }));
    if (complete) {
      markCompleted();
    }
  };

  const result = useMemo(() => {
    if (!digits) return null;
    return searchPiWithinScope(digits, activeQuery, activeScope, 18);
  }, [digits, activeQuery, activeScope]);

  if (isLoading && !digits) {
    return (
      <div data-testid="scene-ch5-pi-result" className="space-y-4">
        <NarrativePrompt
          eyebrow="نتیجهٔ بررسی محلی"
          title="در حال بارگذاری ارقام واقعی عدد π…"
          lead={`برای بررسی دقیق الگوی ${activeQuery} نیاز به بارگذاری ${formatFaNumber(totalCount)} رقم واقعی بعد از ممیز داریم.`}
        />
        <div role="status" className="rounded-xl stage-surface p-5 text-sm text-[#C7CDD8] text-center">
          در حال خواندن بستهٔ محلی ارقام عدد π…
        </div>
      </div>
    );
  }

  if (error || !digits || !result) {
    return (
      <div data-testid="scene-ch5-pi-result" className="space-y-5">
        <NarrativePrompt
          eyebrow="خطا در بارگذاری داده"
          title="ارقام عدد π هنوز بارگذاری نشده‌اند"
          lead="برای جلوگیری از نمایش دادهٔ ناقص یا ساختگی، بدون بارگذاری کامل ارقام واقعی نتیجه‌ای نمایش داده نمی‌شود."
        />
        <div
          role="alert"
          className="rounded-xl border border-rose-400/35 bg-rose-500/10 p-4 flex flex-wrap items-center justify-between gap-3 text-sm text-rose-100"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-rose-300 shrink-0" aria-hidden="true" />
            <span>{error ?? 'خطای ناشناخته در بارگذاری مجموعه رقم‌های π.'}</span>
          </span>
          <button
            type="button"
            onClick={retry}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-400 px-3.5 py-2 text-xs font-semibold text-slate-950 min-h-[42px]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>تلاش دوباره</span>
          </button>
        </div>
      </div>
    );
  }

  if (!result.isValid) {
    return (
      <div data-testid="scene-ch5-pi-result" className="space-y-6">
        <NarrativePrompt
          eyebrow="نتیجهٔ مشاهده"
          title="ابتدا یک الگوی معتبر انتخاب کن"
          lead="برای نمایش نتیجهٔ واقعی در ارقام π، باید یک رشتهٔ معتبر از رقم‌های ۰ تا ۹ انتخاب شده باشد."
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

  // BRANCH A: PATTERN FOUND
  if (result.found && result.allMatchIndices.length > 0) {
    const safeCursor = Math.min(matchCursor, result.allMatchIndices.length - 1);
    const activeMatchIndex = result.allMatchIndices[safeCursor];
    const activePos1 = activeMatchIndex + 1;
    const expandedSlice = getPiMatchContextSlice(
      digits,
      activeMatchIndex,
      result.query.length,
      contextPadding,
      result.scope
    );

    const benchmarkOdds =
      result.query.length === 6 || result.query.length === 8
        ? getBirthdayOddsSummary(result.scope)
        : null;

    const handleChooseExpectation = (choice: ExpectationChoice) => {
      patchState({ expectation: choice }, true);
    };

    return (
      <div data-testid="scene-ch5-pi-result" className="space-y-6">
        <NarrativePrompt
          eyebrow="مشاهدهٔ واقعی · پیدا شد"
          title={
            <>
              الگوی{' '}
              <span className="type-mono-num text-amber-300 tracking-wider">
                {result.query}
              </span>{' '}
              در جایگاه {formatFaNumber(activePos1)} پیدا شد!
            </>
          }
          lead={
            <>
              این رشته دقیقاً از خانهٔ اعشارِ{' '}
              <strong className="text-[#F4F1EA]">{formatFaNumber(activePos1)}</strong>{' '}
              بعد از ممیز (<span className="type-mono-num">3.14…</span>) شروع می‌شود. در میان{' '}
              {formatFaNumber(result.scope)} رقمِ بررسی‌شده، در مجموع{' '}
              <strong className="text-[#F4F1EA]">
                {formatFaNumber(result.totalOccurrences)} بار
              </strong>{' '}
              دیده شده است.
            </>
          }
        />

        {/* Focal highlighted match + expandable neighborhood */}
        <div className="space-y-3">
          {contextPadding === 12 ? (
            <CenteredDigitRibbon
              digits={digits.slice(0, result.scope)}
              highlightStart={activeMatchIndex}
              highlightLength={result.query.length}
              showPiIntegerPrefix
              reducedMotion={reducedMotion}
              testId="ch5-found-ribbon"
            />
          ) : (
            <div
              dir="ltr"
              data-testid="ch5-found-expanded"
              className="rounded-xl stage-well p-4 font-mono text-xs sm:text-sm leading-7 tracking-wider text-[#C7CDD8] break-all"
            >
              {expandedSlice.prefixEllipsis ? (
                <span className="text-slate-500 mr-1.5 select-none">
                  …[{expandedSlice.startPosition1Based}]
                </span>
              ) : (
                <span className="text-sky-300 font-bold mr-1">3.</span>
              )}
              <span>{expandedSlice.before}</span>
              <mark className="rounded bg-amber-400 px-1 py-0.5 font-bold text-slate-950">
                {expandedSlice.match}
              </mark>
              <span>{expandedSlice.after}</span>
              {expandedSlice.suffixEllipsis && (
                <span className="text-slate-500 ml-1.5 select-none">
                  [{expandedSlice.endPosition1Based}]…
                </span>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div
              role="group"
              aria-label="اندازه بافت اطراف الگو"
              className="inline-flex flex-wrap gap-1.5"
            >
              {CONTEXT_MODES.map((mode) => {
                const active = contextPadding === mode.value;
                return (
                  <button
                    key={mode.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => patchState({ contextPadding: mode.value })}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs transition-colors min-h-[38px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                      active
                        ? 'border-sky-400/75 bg-sky-500/15 text-[#F4F1EA]'
                        : 'border-slate-800 bg-[#111726]/70 text-[#939CAD] hover:border-slate-600 hover:text-[#F4F1EA]'
                    }`}
                  >
                    {mode.label}
                  </button>
                );
              })}
            </div>

            {result.totalOccurrences > 1 && (
              <div className="inline-flex items-center gap-1.5 text-xs text-[#C7CDD8]">
                <span>
                  تطابق <strong>{formatFaNumber(safeCursor + 1)}</strong> از{' '}
                  {formatFaNumber(result.totalOccurrences)}
                </span>
                <button
                  type="button"
                  aria-label="تطابق قبلی"
                  disabled={safeCursor <= 0}
                  onClick={() => patchState({ matchCursor: Math.max(0, safeCursor - 1) })}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-[#111726] text-[#F4F1EA] hover:border-slate-500 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="تطابق بعدی"
                  disabled={safeCursor >= result.allMatchIndices.length - 1}
                  onClick={() =>
                    patchState({
                      matchCursor: Math.min(result.allMatchIndices.length - 1, safeCursor + 1),
                    })
                  }
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-[#111726] text-[#F4F1EA] hover:border-slate-500 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Short reflection prompt */}
        <div className="space-y-3 pt-1">
          <ScenePrompt>انتظار داشتی این الگو را پیدا کنی؟</ScenePrompt>
          <ChoiceGroup
            label="انتظار داشتی این الگو را پیدا کنی؟"
            options={EXPECTATION_OPTIONS}
            selectedId={expectation}
            onSelect={handleChooseExpectation}
            columns={3}
          />
        </div>

        <ProgressiveReveal
          show={expectation !== null}
          reducedMotion={reducedMotion}
          className="space-y-4"
        >
          {expectation && (
            <DiscoveryHighlight
              tone="discovery"
              title="پیدا شدن، «مشاهده» است — نه «اثبات»"
              testId="ch5-found-takeaway"
            >
              <p>{EXPECTATION_REPLIES[expectation]}</p>
              <p className="mt-2 text-[#C7CDD8]">
                نکتهٔ کلیدی اینجاست: پیدا شدن{' '}
                <span className="type-mono-num text-amber-300 font-semibold">
                  {result.query}
                </span>{' '}
                ثابت می‌کند <em>همین یک الگو</em> در {formatFaNumber(result.scope)} رقم اول π هست؛ اما به‌تنهایی ثابت نمی‌کند که <em>هر</em> الگوی محدودِ دیگری هم حتماً در عدد π وجود دارد.
              </p>
              {benchmarkOdds && (
                <p className="mt-2 text-xs text-[#939CAD]">
                  صرفاً برای مقایسه با یک مدلِ تصادفیِ یکنواخت (نه اثبات برای π): در رشته‌ای به طول{' '}
                  {formatFaNumber(result.scope)} رقم، شانس تقریبیِ دیدنِ یک الگوی{' '}
                  {result.query.length === 6 ? '۶' : '۸'} رقمیِ مشخص از پیش حدود{' '}
                  <strong className="text-[#F4F1EA]">
                    {formatPercentFa(
                      result.query.length === 6
                        ? benchmarkOdds.prob6DigitIn100k
                        : benchmarkOdds.prob8DigitIn100k,
                      result.query.length === 6 ? 1 : 2
                    )}
                  </strong>{' '}
                  برآورد می‌شود.
                </p>
              )}
            </DiscoveryHighlight>
          )}

          {lastActionNote && (
            <DiscoveryHighlight tone="discovery" title="دیدی؟ محدودهٔ قبلی کوتاه‌تر بود">
              {lastActionNote}
            </DiscoveryHighlight>
          )}

          <OptionalDeepDive label="نمایش جایگاه روی نقشه تصویری ۱۰۰٬۰۰۰ رقم π">
            <div className="pt-2">
              <PiDigitMapCanvas
                query={result.query}
                matchIndices={[...result.allMatchIndices]}
              />
            </div>
          </OptionalDeepDive>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => goToScene('ch5-pi-choose')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#111726] px-4 py-2.5 text-xs sm:text-sm font-medium text-[#C7CDD8] hover:border-slate-500 hover:text-[#F4F1EA] min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <Search className="h-4 w-4 text-sky-400" aria-hidden="true" />
              <span>جستجوی الگوی دیگر</span>
            </button>
            <button
              type="button"
              data-testid="ch5-switch-to-missing-case"
              onClick={() =>
                patchState({
                  overrideQuery: '777777',
                  overrideScope: totalCount,
                  lastActionNote: null,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-[#0D1322] px-4 py-2.5 text-xs sm:text-sm text-[#C7CDD8] hover:border-sky-400/60 hover:text-[#F4F1EA] min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <span>اگر الگویی مثل ۷۷۷۷۷۷ پیدا نشود چه؟</span>
            </button>
          </div>

          <SceneContinue
            label={sceneMeta.continueLabel ?? 'مرزِ بررسی ما کجاست؟'}
            onContinue={() => {
              markCompleted();
              goNext();
            }}
          />
        </ProgressiveReveal>
      </div>
    );
  }

  // BRANCH B: PATTERN NOT FOUND IN EXAMINED FINITE SCOPE
  const shorterCandidate = suggestShorterPrefix(result.query);
  const tailStartIdx = Math.max(0, result.scope - 18);
  const tailSlice = digits.slice(tailStartIdx, result.scope);
  const examinedVisualWidthPct = Math.round(
    10 + (result.scope / totalCount) * 26
  );

  const handleExpandScope = () => {
    if (!result.nextLargerScope) return;
    const next = result.nextLargerScope;
    const expanded = searchPiWithinScope(digits, result.query, next, 12);
    experimentActions.setPiSearchScope(next);
    patchState(
      {
        overrideQuery: result.query,
        overrideScope: next,
        lastActionNote:
          expanded.found && expanded.firstPosition1Based !== null
            ? `با گسترش بازه از ${formatFaNumber(result.scope)} به ${formatFaNumber(next)} رقم، الگوی \u2066${result.query}\u2069 دقیقاً در جایگاه ${formatFaNumber(expanded.firstPosition1Based)} پیدا شد!`
            : `بازه بررسی تا ${formatFaNumber(next)} رقم بازتر شد و \u2066${result.query}\u2069 هنوز در این بخش دیده نشد.`,
      },
      true
    );
  };

  const handleTryShorter = () => {
    if (!shorterCandidate) return;
    const check = searchPiWithinScope(digits, shorterCandidate, result.scope, 12);
    patchState(
      {
        overrideQuery: shorterCandidate,
        overrideScope: result.scope,
        lastActionNote:
          check.found && check.firstPosition1Based !== null
            ? `با حذفِ یک رقم از انتها، الگوی کوتاه‌تر \u2066${shorterCandidate}\u2069 در جایگاه ${formatFaNumber(check.firstPosition1Based)} پیدا شد.`
            : `حتی الگوی کوتاه‌تر \u2066${shorterCandidate}\u2069 هم در ${formatFaNumber(result.scope)} رقم اول دیده نشد — می‌توانی یک رقم دیگر هم کم کنی.`,
      },
      true
    );
  };

  return (
    <div data-testid="scene-ch5-pi-result" className="space-y-6">
      <NarrativePrompt
        eyebrow="مشاهدهٔ واقعی · پیدا نشد"
        title="پیدا نشدن در این بخش، به معنای «نبودن» نیست"
        lead={
          <>
            الگوی{' '}
            <span className="type-mono-num text-sky-300 font-semibold">{result.query}</span>{' '}
            در{' '}
            <strong className="text-[#F4F1EA]">{formatFaNumber(result.scope)} رقمِ بررسی‌شده</strong>{' '}
            دیده نشد — اما نتیجه فقط دربارهٔ همین بخش متناهی حرف می‌زند، نه دربارهٔ بی‌نهایت رقمِ باقی‌ماندهٔ عدد π.
          </>
        }
      />

      {/* Quick switch cases (including a genuine 25k -> 100k expansion demo) */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-[#939CAD]">نمونه بررسی:</span>
        {sceneState?.overrideQuery && (
          <button
            type="button"
            onClick={() =>
              patchState({
                overrideQuery: null,
                overrideScope: null,
                lastActionNote: null,
              })
            }
            className="rounded-lg border border-amber-400/50 bg-amber-400/10 px-3 py-1.5 text-xs text-amber-200 hover:bg-amber-400/20 min-h-[38px]"
          >
            بازگشت به الگوی خودم ({experiment.piSearchQuery})
          </button>
        )}
        <button
          type="button"
          onClick={() =>
            patchState({
              overrideQuery: '777777',
              overrideScope: totalCount,
              lastActionNote: null,
            })
          }
          aria-pressed={result.query === '777777' && result.scope === totalCount}
          className={`rounded-lg border px-3 py-1.5 text-xs transition-colors min-h-[38px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
            result.query === '777777' && result.scope === totalCount
              ? 'border-sky-400/80 bg-sky-500/15 text-[#F4F1EA]'
              : 'border-slate-800 bg-[#111726]/70 text-[#C7CDD8] hover:border-slate-600'
          }`}
        >
          <span className="type-mono-num">777777</span> (در ۱۰۰٬۰۰۰ رقم)
        </button>
        <button
          type="button"
          onClick={() =>
            patchState({
              overrideQuery: '20001231',
              overrideScope: totalCount,
              lastActionNote: null,
            })
          }
          aria-pressed={result.query === '20001231' && result.scope === totalCount}
          className={`rounded-lg border px-3 py-1.5 text-xs transition-colors min-h-[38px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
            result.query === '20001231' && result.scope === totalCount
              ? 'border-sky-400/80 bg-sky-500/15 text-[#F4F1EA]'
              : 'border-slate-800 bg-[#111726]/70 text-[#C7CDD8] hover:border-slate-600'
          }`}
        >
          <span className="type-mono-num">20001231</span> (تاریخ ۸ رقمی)
        </button>
        <button
          type="button"
          data-testid="ch5-missing-demo-25k"
          onClick={() =>
            patchState({
              overrideQuery: '800102',
              overrideScope: 25_000,
              lastActionNote:
                'جستجو را موقتاً روی ۲۵٬۰۰۰ رقمِ اول محدود کردیم. حالا دکمهٔ گسترش جستجو را امتحان کن!',
            })
          }
          aria-pressed={result.query === '800102' && result.scope === 25_000}
          className={`rounded-lg border px-3 py-1.5 text-xs transition-colors min-h-[38px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
            result.query === '800102' && result.scope === 25_000
              ? 'border-sky-400/80 bg-sky-500/15 text-[#F4F1EA]'
              : 'border-slate-800 bg-[#111726]/70 text-[#C7CDD8] hover:border-slate-600'
          }`}
        >
          <span className="type-mono-num">800102</span> (فقط ۲۵٬۰۰۰ رقم اول)
        </button>
      </div>

      {/* Searched finite slice vs endless unexamined expanse */}
      <div className="rounded-2xl stage-surface p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
          <span>
            الگوی فعال:{' '}
            <strong className="type-mono-num text-amber-300 text-base tracking-wider">
              {result.query}
            </strong>
          </span>
          <span data-testid="ch5-missing-status" className="font-medium text-sky-300">
            در {formatFaNumber(result.scope)} رقم اول پیدا نشد
          </span>
        </div>

        <div dir="ltr" className="space-y-1.5">
          <div className="flex h-10 w-full items-stretch rounded-xl overflow-hidden border border-slate-800 bg-[#070A12]">
            <div
              className="flex items-center justify-center px-2 text-xs font-medium transition-all duration-300 shrink-0 bg-sky-500/22 border-r-2 border-sky-400 text-sky-200"
              style={{ width: `${examinedVisualWidthPct}%` }}
            >
              <span dir="rtl" className="truncate">
                {formatFaNumber(result.scope)}
              </span>
            </div>
            <div className="relative flex-1 flex items-center overflow-hidden">
              <div className="flex-1 h-full flex items-center px-3 bg-[repeating-linear-gradient(90deg,rgba(148,163,184,0.08)_0px,rgba(148,163,184,0.08)_4px,transparent_4px,transparent_12px)] [mask-image:linear-gradient(to_right,black_55%,transparent)]">
                <span dir="rtl" className="text-[11px] sm:text-xs text-[#939CAD] truncate">
                  رقم‌های بررسی‌نشدهٔ π همچنان ادامه دارند…
                </span>
              </div>
              <span className="pr-3 font-mono text-sm text-slate-300 shrink-0" aria-hidden="true">
                ∞
              </span>
            </div>
          </div>
          <div className="flex items-center justify-between text-[11px] text-[#939CAD]">
            <span dir="rtl">بخشِ بررسی‌شده (به مقیاس واقعی نیست؛ بی‌نهایت قابل ترسیم نیست)</span>
          </div>
        </div>

        {showTailEdge && (
          <div className="rounded-xl stage-well px-3.5 py-2.5 space-y-1.5 animate-soft-reveal">
            <p className="text-xs text-[#939CAD]">
              آخرین ارقام واقعی که در این جستجو بررسی شدند (خانهٔ{' '}
              {formatFaNumber(tailStartIdx + 1)} تا {formatFaNumber(result.scope)}):
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 text-center">
              <span
                dir="ltr"
                className="font-mono text-xs sm:text-sm tracking-[0.14em] text-[#F4F1EA]"
              >
                …{tailSlice}
              </span>
              <span className="text-xs text-[#939CAD] font-sans">
                | ادامه بررسی‌نشده
              </span>
            </div>
          </div>
        )}

        {lastActionNote && (
          <DiscoveryHighlight tone="active" title="نتیجهٔ آزمایش تازه">
            {lastActionNote}
          </DiscoveryHighlight>
        )}

        {/* Explicit exploratory actions */}
        <div className="flex flex-wrap gap-2 pt-1">
          {result.hasMoreLocalData && result.nextLargerScope ? (
            <button
              type="button"
              data-testid="ch5-expand-scope-btn"
              onClick={handleExpandScope}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-400 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-950 hover:bg-sky-300 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <Expand className="h-4 w-4" aria-hidden="true" />
              <span>گسترش به {formatFaNumber(result.nextLargerScope)} رقم محلی</span>
            </button>
          ) : (
            <span className="inline-flex items-center rounded-xl border border-slate-800 bg-[#070A12] px-3.5 py-2 text-xs text-[#939CAD] min-h-[44px]">
              همهٔ {formatFaNumber(totalCount)} رقمِ محلیِ موجود بررسی شده است
            </span>
          )}

          {shorterCandidate && (
            <button
              type="button"
              data-testid="ch5-shorten-pattern-btn"
              onClick={handleTryShorter}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#111726] px-3.5 py-2 text-xs sm:text-sm text-[#F4F1EA] hover:border-amber-400/70 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <Scissors className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              <span>
                کوتاه‌تر:{' '}
                <span className="type-mono-num text-amber-300">{shorterCandidate}</span>
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => patchState({ showTailEdge: !showTailEdge }, true)}
            aria-expanded={showTailEdge}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-[#0D1322] px-3.5 py-2 text-xs sm:text-sm text-[#C7CDD8] hover:border-slate-600 hover:text-[#F4F1EA] min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <Eye className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
            <span>{showTailEdge ? 'بستن لبهٔ جستجو' : 'تا کجا گشتیم؟'}</span>
          </button>

          <button
            type="button"
            onClick={() => goToScene('ch5-pi-choose')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-transparent px-3.5 py-2 text-xs sm:text-sm text-[#939CAD] hover:border-slate-600 hover:text-[#F4F1EA] min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <span>الگوی دیگر</span>
          </button>
        </div>
      </div>

      {/* Crisp distinction: not found vs does not exist */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
        <div className="rounded-xl border border-rose-400/30 bg-rose-500/6 px-4 py-3 space-y-1">
          <p className="text-xs font-semibold text-rose-300">نتیجه‌گیری شتاب‌زده</p>
          <p className="text-[#C7CDD8]">
            «چون پیدایش نکردیم، پس در عدد π <strong className="text-[#F4F1EA]">وجود ندارد</strong>.»
          </p>
        </div>
        <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/7 px-4 py-3 space-y-1">
          <p className="text-xs font-semibold text-emerald-300">بیانِ دقیق و علمی</p>
          <p className="text-[#F4F1EA]">
            «در <strong>{formatFaNumber(result.scope)} رقمِ بررسی‌شده پیدا نشد</strong>؛ دربارهٔ ادامهٔ π از این آزمایش چیزی ثابت نمی‌شود.»
          </p>
        </div>
      </div>

      <SceneContinue
        label={sceneMeta.continueLabel ?? 'مرزِ بررسی ما کجاست؟'}
        onContinue={() => {
          markCompleted();
          goNext();
        }}
      />
    </div>
  );
};

export default Ch5PiResultScene;
