import React, { useMemo } from 'react';
import { Expand, Eye, Scissors, Search } from 'lucide-react';
import type { SceneComponentProps } from '../../../../experience/types';
import { PI_DECIMAL_DIGITS, PI_DIGITS_COUNT } from '../../../../data/piDigits';
import {
  DEFAULT_PI_SEARCH_SCOPE,
  searchPiWithinScope,
  suggestShorterPrefix,
} from '../../../../lib/investigationLab';
import { formatFaNumber } from '../../../../lib/persianFormat';
import { NarrativePrompt } from '../../../stage/NarrativeBlock';
import { DiscoveryHighlight, SceneContinue } from '../../../stage/InteractionPrimitives';
import { CenteredDigitRibbon } from '../../../stage/CenteredDigitRibbon';

interface Ch5MissingState {
  overrideQuery: string | null;
  overrideScope: number | null;
  showTailEdge: boolean;
  lastActionNote: string | null;
}

const Ch5PiMissingScene: React.FC<SceneComponentProps<Ch5MissingState>> = ({
  experiment,
  sceneState,
  setSceneState,
  markCompleted,
  goToScene,
  reducedMotion,
}) => {
  const sharedScope = experiment.piSearchScope ?? DEFAULT_PI_SEARCH_SCOPE;
  const sharedResult = useMemo(
    () =>
      searchPiWithinScope(PI_DECIMAL_DIGITS, experiment.piSearchQuery, sharedScope, 12),
    [experiment.piSearchQuery, sharedScope]
  );

  // If the learner arrived right after finding their pattern (e.g. 800102),
  // default this scene's lab view to 777777 (genuinely absent from first 100k digits)
  // while keeping their real earlier hit clearly noted.
  const arrivedWithFoundQuery = sharedResult.isValid && sharedResult.found;
  const activeQuery =
    sceneState?.overrideQuery ?? (arrivedWithFoundQuery ? '777777' : sharedResult.query || '777777');
  const activeScope =
    sceneState?.overrideScope ?? (arrivedWithFoundQuery ? PI_DIGITS_COUNT : sharedScope);
  const showTailEdge = sceneState?.showTailEdge ?? false;
  const lastActionNote = sceneState?.lastActionNote ?? null;

  const patchState = (partial: Partial<Ch5MissingState>) => {
    setSceneState((prev) => ({
      overrideQuery: prev?.overrideQuery ?? sceneState?.overrideQuery ?? null,
      overrideScope: prev?.overrideScope ?? sceneState?.overrideScope ?? null,
      showTailEdge: prev?.showTailEdge ?? showTailEdge,
      lastActionNote: prev?.lastActionNote ?? lastActionNote,
      ...partial,
    }));
    markCompleted();
  };

  const result = useMemo(
    () => searchPiWithinScope(PI_DECIMAL_DIGITS, activeQuery, activeScope, 12),
    [activeQuery, activeScope]
  );

  const shorterCandidate = suggestShorterPrefix(result.query);
  const tailStartIdx = Math.max(0, result.scope - 18);
  const tailSlice = PI_DECIMAL_DIGITS.slice(tailStartIdx, result.scope);
  // Visual ratio intentionally keeps the examined bar modest against the fading unexamined expanse
  const examinedVisualWidthPct = Math.round(
    10 + (result.scope / PI_DIGITS_COUNT) * 26
  );

  const handleExpandScope = () => {
    if (!result.nextLargerScope) return;
    const next = result.nextLargerScope;
    const expanded = searchPiWithinScope(PI_DECIMAL_DIGITS, result.query, next, 12);
    patchState({
      overrideQuery: result.query,
      overrideScope: next,
      lastActionNote: expanded.found && expanded.firstPosition1Based !== null
        ? `با گسترش بازه از ${formatFaNumber(result.scope)} به ${formatFaNumber(next)} رقم، الگوی \u2066${result.query}\u2069 دقیقاً در جایگاه ${formatFaNumber(expanded.firstPosition1Based)} پیدا شد!`
        : `بازه بررسی تا ${formatFaNumber(next)} رقم بازتر شد و \u2066${result.query}\u2069 هنوز در این بخش دیده نشد.`,
    });
  };

  const handleTryShorter = () => {
    if (!shorterCandidate) return;
    const check = searchPiWithinScope(PI_DECIMAL_DIGITS, shorterCandidate, result.scope, 12);
    patchState({
      overrideQuery: shorterCandidate,
      overrideScope: result.scope,
      lastActionNote: check.found && check.firstPosition1Based !== null
        ? `با حذفِ یک رقم از انتها، الگوی کوتاه‌تر \u2066${shorterCandidate}\u2069 در جایگاه ${formatFaNumber(check.firstPosition1Based)} پیدا شد.`
        : `حتی الگوی کوتاه‌تر \u2066${shorterCandidate}\u2069 هم در ${formatFaNumber(result.scope)} رقم اول دیده نشد — می‌توانی یک رقم دیگر هم کم کنی.`,
    });
  };

  return (
    <div className="space-y-6">
      <NarrativePrompt
        eyebrow="اگر پیدا نشود چه؟"
        title="پیدا نشدن در این بخش، به معنای «نبودن» نیست"
        lead={
          arrivedWithFoundQuery && sceneState?.overrideQuery == null ? (
            <>
              الگوی قبلی تو (
              <span className="type-mono-num text-amber-300 font-semibold">
                {sharedResult.query}
              </span>
              ) در جایگاه {formatFaNumber(sharedResult.firstPosition1Based ?? 0)} پیدا شد. حالا به{' '}
              <span className="type-mono-num text-sky-300 font-semibold">777777</span>{' '}
              نگاه کن که در کلِ {formatFaNumber(PI_DIGITS_COUNT)} رقمِ محلی دیده نمی‌شود.
            </>
          ) : (
            <>
              نتیجهٔ بررسی فقط دربارهٔ{' '}
              <strong className="text-[#F4F1EA]">همان تعداد رقمی</strong>{' '}
              حرف می‌زند که واقعاً خوانده‌ایم — نه دربارهٔ بی‌نهایت رقمِ باقی‌ماندهٔ عدد π.
            </>
          )
        }
      />

      {/* Quick switch cases (including a genuine 25k -> 100k expansion demo) */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-[#939CAD]">نمونه بررسی:</span>
        <button
          type="button"
          onClick={() =>
            patchState({
              overrideQuery: '777777',
              overrideScope: PI_DIGITS_COUNT,
              lastActionNote: null,
            })
          }
          aria-pressed={result.query === '777777' && result.scope === PI_DIGITS_COUNT}
          className={`rounded-lg border px-3 py-1.5 text-xs transition-colors min-h-[38px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
            result.query === '777777' && result.scope === PI_DIGITS_COUNT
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
              overrideScope: PI_DIGITS_COUNT,
              lastActionNote: null,
            })
          }
          aria-pressed={result.query === '20001231' && result.scope === PI_DIGITS_COUNT}
          className={`rounded-lg border px-3 py-1.5 text-xs transition-colors min-h-[38px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
            result.query === '20001231' && result.scope === PI_DIGITS_COUNT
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
          <span
            data-testid="ch5-missing-status"
            className={`font-medium ${
              result.found ? 'text-amber-300' : 'text-sky-300'
            }`}
          >
            {result.found && result.firstPosition1Based !== null
              ? `پیدا شد در رقم ${formatFaNumber(result.firstPosition1Based)}`
              : `در ${formatFaNumber(result.scope)} رقم اول پیدا نشد`}
          </span>
        </div>

        <div dir="ltr" className="space-y-1.5">
          <div className="flex h-10 w-full items-stretch rounded-xl overflow-hidden border border-slate-800 bg-[#070A12]">
            <div
              className={`flex items-center justify-center px-2 text-xs font-medium transition-all duration-300 shrink-0 ${
                result.found
                  ? 'bg-amber-400/25 border-r-2 border-amber-400 text-amber-200'
                  : 'bg-sky-500/22 border-r-2 border-sky-400 text-sky-200'
              }`}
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

        {result.found && result.firstIndex0Based !== null && (
          <CenteredDigitRibbon
            digits={PI_DECIMAL_DIGITS.slice(0, result.scope)}
            highlightStart={result.firstIndex0Based}
            highlightLength={result.query.length}
            showPiIntegerPrefix
            reducedMotion={reducedMotion}
            testId="ch5-missing-found-ribbon"
          />
        )}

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
          <DiscoveryHighlight
            tone={result.found ? 'discovery' : 'active'}
            title={result.found ? 'دیدی؟ محدودهٔ قبلی کوتاه‌تر بود' : 'نتیجهٔ آزمایش تازه'}
          >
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
              همهٔ {formatFaNumber(PI_DIGITS_COUNT)} رقمِ محلیِ موجود بررسی شده است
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
            onClick={() => patchState({ showTailEdge: !showTailEdge })}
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
        label="مرزِ بررسی ما کجاست؟"
        onContinue={() => {
          markCompleted();
          goToScene('ch5-pi-limits');
        }}
      />
    </div>
  );
};

export default Ch5PiMissingScene;
