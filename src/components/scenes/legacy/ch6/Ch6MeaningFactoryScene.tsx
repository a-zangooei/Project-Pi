import React, { useMemo, useState } from 'react';
import { Check, RefreshCw } from 'lucide-react';
import type { SceneComponentProps } from '../../../../experience/types';
import { generateDeterministicDigitStreamPrefix } from '../../../../lib/infinityLab';
import {
  RECOGNIZABLE_CATEGORIES,
  scanRecognizablePatterns,
  type RecognizableCategoryId,
} from '../../../../lib/investigationLab';
import { formatFaNumber } from '../../../../lib/persianFormat';
import { NarrativePrompt } from '../../../stage/NarrativeBlock';
import { SceneContinue } from '../../../stage/InteractionPrimitives';
import { CenteredDigitRibbon } from '../../../stage/CenteredDigitRibbon';

interface Ch6FactoryState {
  enabledCategories: RecognizableCategoryId[];
  streamLength: number;
  runNumber: number;
  selectedMatchId: string | null;
}

const STREAM_LENGTHS = [500, 2000, 5000] as const;
const DEFAULT_CATEGORIES: RecognizableCategoryId[] = [
  'repeats',
  'ascending',
  'descending',
  'repeated-block',
  'year-fragment',
];
const INITIAL_CHIP_LIMIT = 14;

const CATEGORY_LABEL_MAP: Record<RecognizableCategoryId, string> = {
  repeats: 'تکراری',
  ascending: 'صعودی',
  descending: 'نزولی',
  'repeated-block': 'بلوک تکراری',
  'year-fragment': 'سال تقویمی',
};

const Ch6MeaningFactoryScene: React.FC<SceneComponentProps<Ch6FactoryState>> = ({
  experiment,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
  reducedMotion,
}) => {
  const enabledCategories = sceneState?.enabledCategories ?? DEFAULT_CATEGORIES;
  const streamLength = sceneState?.streamLength ?? 2000;
  const runNumber = sceneState?.runNumber ?? 1;
  const selectedMatchId = sceneState?.selectedMatchId ?? null;
  const [showAllChips, setShowAllChips] = useState(false);

  const patchState = (partial: Partial<Ch6FactoryState>) => {
    setSceneState((prev) => ({
      enabledCategories: prev?.enabledCategories ?? enabledCategories,
      streamLength: prev?.streamLength ?? streamLength,
      runNumber: prev?.runNumber ?? runNumber,
      selectedMatchId: prev?.selectedMatchId ?? selectedMatchId,
      ...partial,
    }));
    markCompleted();
  };

  const digits = useMemo(
    () =>
      generateDeterministicDigitStreamPrefix({
        seed: experiment.seed,
        streamName: `ch6-surprise-factory-v1:run=${runNumber}`,
        length: streamLength,
      }),
    [experiment.seed, runNumber, streamLength]
  );

  // Full count per category so toggles preview honestly
  const allCategoryCounts = useMemo(
    () => scanRecognizablePatterns(digits, DEFAULT_CATEGORIES).countByCategory,
    [digits]
  );

  const scan = useMemo(
    () => scanRecognizablePatterns(digits, enabledCategories),
    [digits, enabledCategories]
  );

  const activeMatch =
    scan.matches.find((m) => m.id === selectedMatchId) ?? scan.matches[0] ?? null;

  const toggleCategory = (catId: RecognizableCategoryId) => {
    const exists = enabledCategories.includes(catId);
    const next = exists
      ? enabledCategories.filter((c) => c !== catId)
      : [...enabledCategories, catId];
    patchState({ enabledCategories: next, selectedMatchId: null });
  };

  const visibleMatches = showAllChips
    ? scan.matches
    : scan.matches.slice(0, INITIAL_CHIP_LIMIT);

  return (
    <div className="space-y-6">
      <NarrativePrompt
        eyebrow="کارخانهٔ شگفتی"
        title="چند «الگوی جالب» در یک رشتهٔ معمولی پیدا می‌شود؟"
        lead="این رشته را یک الگوریتمِ سادهٔ شبه‌تصادفی ساخته است — هیچ نویسنده یا پیامی در کار نیست. اما اگر هم‌زمان چند نوع الگوی چشمگیر را ردیابی کنیم، ببین چه چیزی بیرون می‌آید."
      />

      {/* Stream length + refresh controls */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div
          role="group"
          aria-label="طول رشته شبه‌تصادفی"
          className="inline-flex flex-wrap items-center gap-1.5"
        >
          {STREAM_LENGTHS.map((len) => {
            const active = streamLength === len;
            return (
              <button
                key={len}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setShowAllChips(false);
                  patchState({ streamLength: len, selectedMatchId: null });
                }}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors min-h-[38px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  active
                    ? 'border-sky-400/80 bg-sky-500/15 text-[#F4F1EA]'
                    : 'border-slate-800 bg-[#111726]/70 text-[#939CAD] hover:border-slate-600'
                }`}
              >
                {formatFaNumber(len)} رقم
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            setShowAllChips(false);
            patchState({ runNumber: runNumber + 1, selectedMatchId: null });
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#111726] px-3.5 py-1.5 text-xs sm:text-sm text-[#F4F1EA] hover:border-sky-400/70 min-h-[38px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          <RefreshCw className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
          <span>ساخت رشتهٔ تازه</span>
        </button>
      </div>

      {/* Category filters */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="انواع الگوهای قابل ردیابی">
        {RECOGNIZABLE_CATEGORIES.map((cat) => {
          const active = enabledCategories.includes(cat.id);
          const count = allCategoryCounts[cat.id];
          return (
            <button
              key={cat.id}
              type="button"
              aria-pressed={active}
              onClick={() => toggleCategory(cat.id)}
              title={cat.description}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs transition-colors min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                active
                  ? 'border-amber-400/70 bg-amber-400/12 text-[#F4F1EA]'
                  : 'border-slate-800 bg-[#111726]/65 text-[#939CAD] hover:border-slate-600 hover:text-[#F4F1EA]'
              }`}
            >
              {active && <Check className="h-3.5 w-3.5 text-amber-300 shrink-0" aria-hidden="true" />}
              <span>{cat.label}</span>
              <span className="text-[11px] text-amber-300/90 tabular-nums">
                ({formatFaNumber(count)})
              </span>
            </button>
          );
        })}
      </div>

      {/* Spotlight denominator contrast: celebrated hits vs ignored ordinary windows */}
      <div className="rounded-2xl stage-surface p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center border-b border-slate-800/80 pb-4">
          <div className="space-y-0.5">
            <p className="text-xs text-amber-300/90 font-medium">
              الگوهای «چشمگیر» یافت‌شده
            </p>
            <p
              data-testid="ch6-factory-match-count"
              className="text-2xl sm:text-3xl font-bold text-amber-300 tabular-nums"
            >
              {formatFaNumber(scan.totalMatches)} مورد
            </p>
            <p className="text-xs text-[#939CAD]">
              همان چند تکه‌ای که چشممان فوراً دورشان خط می‌کشد
            </p>
          </div>
          <div className="space-y-0.5 sm:border-r sm:border-slate-800/80 sm:pr-4">
            <p className="text-xs text-[#939CAD] font-medium">
              پنجره‌های معمولیِ نادیده‌گرفته‌شده
            </p>
            <p className="text-2xl sm:text-3xl font-bold text-[#C7CDD8] tabular-nums">
              {formatFaNumber(scan.ordinaryWindowsEstimate)} پنجره
            </p>
            <p className="text-xs text-[#939CAD]">
              بقیهٔ رشته که هیچ‌کس از آن اسکرین‌شات نمی‌گیرد
            </p>
          </div>
        </div>

        {/* Centered ribbon framed on the selected real match */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#C7CDD8]">
            {activeMatch ? (
              <>
                <span>
                  الگوی انتخابی:{' '}
                  <strong className="type-mono-num text-amber-300 text-sm">
                    {activeMatch.text}
                  </strong>{' '}
                  ({CATEGORY_LABEL_MAP[activeMatch.category]})
                </span>
                <span data-testid="ch6-factory-active-pos" className="text-[#939CAD] tabular-nums">
                  جایگاه دقیق: رقم {formatFaNumber(activeMatch.position1Based)} از{' '}
                  {formatFaNumber(streamLength)}
                </span>
              </>
            ) : (
              <span className="text-[#939CAD]">
                {enabledCategories.length === 0
                  ? 'حداقل یک دسته الگو را روشن کن تا رشته بررسی شود.'
                  : 'در این نمونه تطابقی در دسته‌های انتخاب‌شده نبود — رشته را بلندتر کن یا «ساخت رشتهٔ تازه» بزن.'}
              </span>
            )}
          </div>

          <CenteredDigitRibbon
            digits={digits}
            highlightStart={activeMatch ? activeMatch.startIndex0Based : null}
            highlightLength={activeMatch ? activeMatch.text.length : 0}
            cursorIndex={activeMatch ? null : 0}
            reducedMotion={reducedMotion}
            testId="ch6-factory-ribbon"
          />
        </div>

        {/* Clickable verified match chips */}
        {visibleMatches.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs text-[#939CAD]">
              روی هر کدام ضربه بزن تا جایگاه واقعی‌اش در نوار بالا دیده شود:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {visibleMatches.map((m) => {
                const selected = activeMatch?.id === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => patchState({ selectedMatchId: m.id })}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors min-h-[36px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                      selected
                        ? 'border-amber-400 bg-amber-400/20 text-amber-200 font-bold'
                        : 'border-slate-800 bg-[#070A12] text-[#C7CDD8] hover:border-slate-600'
                    }`}
                  >
                    <span className="type-mono-num tracking-wider">{m.text}</span>
                    <span className="text-[10px] text-[#939CAD]">
                      #{formatFaNumber(m.position1Based)}
                    </span>
                  </button>
                );
              })}
              {scan.matches.length > INITIAL_CHIP_LIMIT && (
                <button
                  type="button"
                  onClick={() => setShowAllChips((v) => !v)}
                  className="rounded-lg border border-dashed border-slate-700 px-3 py-1.5 text-xs text-sky-300 hover:border-sky-400 min-h-[36px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                >
                  {showAllChips
                    ? 'نمایش کمتر'
                    : `+ ${formatFaNumber(scan.matches.length - INITIAL_CHIP_LIMIT)} مورد دیگر`}
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <p className="text-xs text-[#939CAD]">
        نکتهٔ روش‌شناختی: این خروجی با مولّدِ شبه‌تصادفیِ قطعی (PRNG) روی دستگاه خودت ساخته شده — تصادف فیزیکی واقعی نیست، اما نشان می‌دهد حتی یک الگوریتم بی‌هدف هم به‌راحتی ده‌ها الگوی چشم‌نواز تولید می‌کند.
      </p>

      <SceneContinue
        label="پس چه زمانی می‌توانیم بگوییم پیامی در کار است؟"
        onContinue={() => {
          markCompleted();
          goNext();
        }}
      />
    </div>
  );
};

export default Ch6MeaningFactoryScene;
