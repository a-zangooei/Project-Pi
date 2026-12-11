import React, { useMemo } from 'react';
import { ChevronLeft, ChevronRight, Expand, Search } from 'lucide-react';
import type { SceneComponentProps } from '../../../../experience/types';
import { PI_DECIMAL_DIGITS, PI_DIGITS_COUNT } from '../../../../data/piDigits';
import {
  DEFAULT_PI_SEARCH_SCOPE,
  getPiMatchContextSlice,
  searchPiWithinScope,
} from '../../../../lib/investigationLab';
import { getBirthdayOddsSummary } from '../../../../lib/piChallenge';
import { formatFaNumber, formatPercentFa } from '../../../../lib/persianFormat';
import {
  NarrativePrompt,
  OptionalDeepDive,
  ScenePrompt,
} from '../../../stage/NarrativeBlock';
import {
  ChoiceGroup,
  DiscoveryHighlight,
  SceneContinue,
  type ChoiceOption,
} from '../../../stage/InteractionPrimitives';
import { ProgressiveReveal } from '../../../stage/ProgressiveReveal';
import { PiDigitMapCanvas } from '../../../PiDigitMapCanvas';
import { CenteredDigitRibbon } from '../../../stage/CenteredDigitRibbon';

type ExpectationChoice = 'expected' | 'surprised' | 'unsure';
type ContextPaddingMode = 12 | 36 | 100;

interface Ch5FoundState {
  expectation: ExpectationChoice | null;
  matchCursor: number;
  contextPadding: ContextPaddingMode;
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

const Ch5PiFoundScene: React.FC<SceneComponentProps<Ch5FoundState>> = ({
  experiment,
  experimentActions,
  sceneState,
  setSceneState,
  markCompleted,
  goToScene,
  reducedMotion,
}) => {
  const scope = experiment.piSearchScope ?? DEFAULT_PI_SEARCH_SCOPE;
  const expectation = sceneState?.expectation ?? null;
  const matchCursor = sceneState?.matchCursor ?? 0;
  const contextPadding = sceneState?.contextPadding ?? 12;

  const patchState = (partial: Partial<Ch5FoundState>) => {
    setSceneState((prev) => ({
      expectation: prev?.expectation ?? expectation,
      matchCursor: prev?.matchCursor ?? matchCursor,
      contextPadding: prev?.contextPadding ?? contextPadding,
      ...partial,
    }));
  };

  const result = useMemo(
    () => searchPiWithinScope(PI_DECIMAL_DIGITS, experiment.piSearchQuery, scope, 18),
    [experiment.piSearchQuery, scope]
  );

  const fullResult = useMemo(
    () =>
      !result.found && scope < PI_DIGITS_COUNT
        ? searchPiWithinScope(PI_DECIMAL_DIGITS, experiment.piSearchQuery, PI_DIGITS_COUNT, 18)
        : null,
    [experiment.piSearchQuery, result.found, scope]
  );

  // Graceful honest redirect if active query is not found inside the active finite scope
  if (!result.isValid || !result.found || result.allMatchIndices.length === 0) {
    return (
      <div className="space-y-6">
        <NarrativePrompt
          eyebrow="نتیجه مشاهده"
          title="الگوی فعلی در این بخش پیدا نشد"
          lead={
            result.isValid ? (
              <>
                الگوی{' '}
                <span className="type-mono-num text-sky-300 font-semibold">
                  {result.query}
                </span>{' '}
                در{' '}
                <strong>{formatFaNumber(scope)} رقمِ بررسی‌شده</strong>{' '}
                دیده نشده است. برای دیدن یک نمونهٔ واقعی هیچ عددی ساخته نمی‌شود؛ می‌توانی صحنهٔ بعد را ببینی یا یک نمونهٔ پیدا‌شده را باز کنی.
              </>
            ) : (
              'ابتدا یک الگوی رقمی معتبر انتخاب کن.'
            )
          }
        />

        <div className="flex flex-wrap gap-2.5">
          {fullResult?.found && (
            <button
              type="button"
              onClick={() => experimentActions.setPiSearchScope(PI_DIGITS_COUNT)}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-amber-300 min-h-[46px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              <Expand className="h-4 w-4" aria-hidden="true" />
              <span>گسترش به {formatFaNumber(PI_DIGITS_COUNT)} رقم</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => goToScene('ch5-pi-missing')}
            className="inline-flex items-center gap-2 rounded-xl bg-sky-400 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-sky-300 min-h-[46px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <span>بررسی معنای پیدا نشدن</span>
          </button>
          <button
            type="button"
            onClick={() => {
              experimentActions.setPiSearchQuery('800102');
              experimentActions.setPiSearchScope(PI_DIGITS_COUNT);
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111726] px-4 py-3 text-sm text-[#F4F1EA] hover:border-slate-500 min-h-[46px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <span>
              دیدن نمونه واقعی <span className="type-mono-num">800102</span>
            </span>
          </button>
        </div>
      </div>
    );
  }

  const safeCursor = Math.min(matchCursor, result.allMatchIndices.length - 1);
  const activeMatchIndex = result.allMatchIndices[safeCursor];
  const activePos1 = activeMatchIndex + 1;
  const expandedSlice = getPiMatchContextSlice(
    PI_DECIMAL_DIGITS,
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
    patchState({ expectation: choice });
    markCompleted();
  };

  return (
    <div className="space-y-6">
      <NarrativePrompt
        eyebrow="مشاهدهٔ واقعی"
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
            این رقم دقیقاً از خانهٔ اعشارِ{' '}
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
            digits={PI_DECIMAL_DIGITS.slice(0, result.scope)}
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

        <OptionalDeepDive label="نمایش جایگاه روی نقشه تصویری ۱۰۰٬۰۰۰ رقم π">
          <div className="pt-2">
            <PiDigitMapCanvas
              query={result.query}
              matchIndices={[...result.allMatchIndices]}
            />
          </div>
        </OptionalDeepDive>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={() => goToScene('ch5-pi-choose')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#111726] px-4 py-2.5 text-xs sm:text-sm font-medium text-[#C7CDD8] hover:border-slate-500 hover:text-[#F4F1EA] min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <Search className="h-4 w-4 text-sky-400" aria-hidden="true" />
            <span>جستجوی الگوی دیگر</span>
          </button>
        </div>

        <SceneContinue
          label="اما اگر الگویی پیدا نشود چه؟"
          promptText="مثلاً سراغ شش هفتِ پیاپی (⁦777777⁩) برویم…"
          onContinue={() => goToScene('ch5-pi-missing')}
        />
      </ProgressiveReveal>
    </div>
  );
};

export default Ch5PiFoundScene;
