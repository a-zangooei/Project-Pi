import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  FlaskConical,
  HelpCircle,
  RotateCcw,
  Shuffle,
} from 'lucide-react';
import { usePiDigits } from '../../../data/usePiDigits';
import { useExperience } from '../../../experience/ExperienceContext';
import type { SceneComponentProps } from '../../../experience/types';
import {
  COMPARE_FIXED_UNITS,
  COMPARE_PATTERN_PRESETS,
  COMPARE_SCOPE_PRESETS,
  FINAL_LAB_HUB_SCENE_ID,
  runThreeWaySequenceComparison,
  SEQUENCE_NATURE_ROWS,
  type LabExperimentId,
} from '../../../lib/finalLab';
import { formatFaNumber } from '../../../lib/persianFormat';
import {
  DiscoveryHighlight,
  NarrativePrompt,
  SceneContinue,
  ScientificBoundaryNote,
} from '../../stage';
import type { LabHubSceneState } from './LabHubScene';

interface LabCompareSceneState {
  pattern: string;
  fixedUnit: string;
  scope: number;
  randomRunNumber: number;
}

const LabCompareScene: React.FC<SceneComponentProps<LabCompareSceneState>> = ({
  sceneMeta,
  experiment,
  sceneState,
  setSceneState,
  isCompleted,
  markCompleted,
  goNext,
  goToScene,
}) => {
  const { state, setSceneStateForId } = useExperience();
  const hubState = state.sceneStates[FINAL_LAB_HUB_SCENE_ID] as LabHubSceneState | undefined;
  const snapshots = hubState?.snapshots;

  const pattern = sceneState?.pattern ?? '141';
  const fixedUnit = sceneState?.fixedUnit ?? '142857';
  const scope = sceneState?.scope ?? 10_000;
  const randomRunNumber = sceneState?.randomRunNumber ?? 1;

  const [hasMarked, setHasMarked] = useState(isCompleted);
  const { digits, isLoading, error, retry } = usePiDigits({ enabled: true });

  useEffect(() => {
    if (!hasMarked) {
      setHasMarked(true);
      markCompleted();
    }
  }, [hasMarked, markCompleted]);

  const patch = (partial: Partial<LabCompareSceneState>) => {
    setSceneState((prev) => ({
      pattern: prev?.pattern ?? pattern,
      fixedUnit: prev?.fixedUnit ?? fixedUnit,
      scope: prev?.scope ?? scope,
      randomRunNumber: prev?.randomRunNumber ?? randomRunNumber,
      ...partial,
    }));
  };

  const comparison = useMemo(() => {
    if (!digits) return null;
    return runThreeWaySequenceComparison({
      seed: experiment.seed,
      piDigits: digits,
      repeatingUnit: fixedUnit,
      rawPattern: pattern,
      scope,
      randomRunNumber,
    });
  }, [digits, experiment.seed, fixedUnit, pattern, scope, randomRunNumber]);

  const jumpToLabExperiment = (expId: LabExperimentId) => {
    setSceneStateForId<LabHubSceneState>(FINAL_LAB_HUB_SCENE_ID, (prev) => {
      const visited = prev?.visitedExperiments ?? [];
      return {
        activeExperiment: expId,
        visitedExperiments: visited.includes(expId) ? visited : [...visited, expId],
        snapshots: prev?.snapshots ?? {},
      };
    });
    goToScene(FINAL_LAB_HUB_SCENE_ID);
  };

  const hasAnySnapshot = Boolean(
    snapshots &&
      (snapshots.sequenceBuilder ||
        snapshots.rarePattern ||
        snapshots.piSearch ||
        snapshots.textToPi)
  );

  return (
    <div data-testid="scene-lab-compare" className="space-y-8">
      <NarrativePrompt
        eyebrow="بخش ۸ · مقایسهٔ آزمایش‌ها"
        title="چرا نمی‌توان نتیجه یک دنباله تصادفی را مستقیماً به π تعمیم داد؟"
        lead="شاید در آزمایش‌ها دیدی که ارقام π و یک دنبالهٔ تصادفی هر دو رفتارهای شبیه به هم دارند؛ اما شبیه بودنِ نتیجه در یک بخش محدود، به معنای یکسان بودنِ نحوهٔ ساخت آن‌ها نیست."
      />

      {/* Core conceptual comparison table */}
      <section aria-label="جدول مقایسه سه نوع دنباله" className="space-y-3">
        <div className="rounded-2xl border border-slate-800/85 bg-[#111726]/70 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs text-[#939CAD] bg-[#0D1320]">
                  <th scope="col" className="py-3.5 px-4 sm:px-5 font-medium whitespace-nowrap">
                    نوع دنباله
                  </th>
                  <th scope="col" className="py-3.5 px-4 sm:px-5 font-medium">
                    توضیح اصلی
                  </th>
                  <th scope="col" className="py-3.5 px-4 sm:px-5 font-medium hidden md:table-cell">
                    چگونگی تولید
                  </th>
                  <th scope="col" className="py-3.5 px-4 sm:px-5 font-medium">
                    دربارهٔ وجود همهٔ الگوها
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/75">
                {SEQUENCE_NATURE_ROWS.map((row) => (
                  <tr key={row.id} className="align-top">
                    <th
                      scope="row"
                      className="py-4 px-4 sm:px-5 font-bold text-[#F4F1EA] whitespace-nowrap"
                    >
                      {row.title}
                    </th>
                    <td className="py-4 px-4 sm:px-5 text-sky-200 font-medium leading-relaxed">
                      {row.shortDescription}
                    </td>
                    <td className="py-4 px-4 sm:px-5 text-[#C7CDD8] leading-relaxed hidden md:table-cell">
                      {row.predictability}
                    </td>
                    <td className="py-4 px-4 sm:px-5 text-[#C7CDD8] leading-relaxed">
                      {row.allPatternsNote}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Live equal-length 3-way side-by-side comparison */}
      <section
        aria-label="مقایسه زنده با الگو و طول یکسان"
        data-testid="lab-compare-live"
        className="rounded-2xl border border-slate-800/85 bg-[#111726]/70 p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-base sm:text-lg font-bold text-[#F4F1EA]">
              مقایسهٔ زنده روی طول برابر
            </h2>
            <p className="text-xs sm:text-sm text-[#939CAD]">
              یک الگوی واحد را هم‌زمان در دنبالهٔ ثابتِ تکراری، دنبالهٔ تصادفی و رقم‌های واقعیِ π بسنج.
            </p>
          </div>
          <button
            type="button"
            data-testid="lab-compare-new-random"
            onClick={() => patch({ randomRunNumber: randomRunNumber + 1 })}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0A0E17] px-3 py-2 text-xs font-medium text-[#C7CDD8] hover:border-slate-500 hover:text-[#F4F1EA] transition-colors min-h-[42px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <Shuffle className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
            <span>نمونهٔ تصادفی تازه (اجرای {formatFaNumber(randomRunNumber)})</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-xs border-y border-slate-800/70 py-3.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[#939CAD]">الگو:</span>
            {COMPARE_PATTERN_PRESETS.map((preset) => {
              const active = pattern === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  data-testid={`lab-compare-pattern-${preset}`}
                  aria-pressed={active}
                  onClick={() => patch({ pattern: preset })}
                  className={`rounded-lg border px-2.5 py-1.5 font-mono tabular-nums min-h-[40px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                    active
                      ? 'border-amber-400 bg-amber-400/15 text-amber-200 font-semibold'
                      : 'border-slate-800 bg-[#070A12] text-[#C7CDD8] hover:border-slate-600'
                  }`}
                >
                  {preset}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[#939CAD]">طول:</span>
            {COMPARE_SCOPE_PRESETS.map((presetScope) => {
              const active = scope === presetScope;
              return (
                <button
                  key={presetScope}
                  type="button"
                  aria-pressed={active}
                  onClick={() => patch({ scope: presetScope })}
                  className={`rounded-lg border px-2.5 py-1.5 tabular-nums min-h-[40px] whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                    active
                      ? 'border-sky-400/80 bg-sky-500/15 text-[#F4F1EA] font-semibold'
                      : 'border-slate-800 bg-[#070A12] text-[#C7CDD8] hover:border-slate-600'
                  }`}
                >
                  {formatFaNumber(presetScope)}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[#939CAD]">دورهٔ ثابت:</span>
            {COMPARE_FIXED_UNITS.map((unit) => {
              const active = fixedUnit === unit;
              return (
                <button
                  key={unit}
                  type="button"
                  aria-pressed={active}
                  onClick={() => patch({ fixedUnit: unit })}
                  className={`rounded-lg border px-2.5 py-1.5 font-mono tabular-nums min-h-[40px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                    active
                      ? 'border-sky-400/80 bg-sky-500/15 text-[#F4F1EA] font-semibold'
                      : 'border-slate-800 bg-[#070A12] text-[#C7CDD8] hover:border-slate-600'
                  }`}
                >
                  {unit}
                </button>
              );
            })}
          </div>
        </div>

        {isLoading && !digits && (
          <p role="status" className="text-xs sm:text-sm text-[#C7CDD8] py-3">
            در حال بارگذاری ارقام واقعی عدد π برای مقایسه…
          </p>
        )}

        {error && !digits && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-400/35 bg-rose-500/10 px-4 py-3 text-xs sm:text-sm text-rose-100"
          >
            <span className="inline-flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-rose-300 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </span>
            <button
              type="button"
              onClick={retry}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-400 px-3 py-1.5 text-xs font-semibold text-slate-950 min-h-[40px]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>تلاش دوباره</span>
            </button>
          </div>
        )}

        {comparison && comparison.isValid && (
          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x md:divide-x-reverse divide-slate-800/75">
            {/* Fixed/repeating arm */}
            <div className="py-4 md:py-1 md:pl-5 space-y-2">
              <p className="text-xs text-[#939CAD]">
                دنباله ثابت · تکرار <span dir="ltr" className="font-mono text-[#C7CDD8]">{comparison.fixedUnit}</span>
              </p>
              <p dir="ltr" className="font-mono text-xs text-slate-400 truncate tabular-nums">
                {comparison.fixedDigitsPreview}…
              </p>
              <p
                className={`inline-flex items-center gap-1.5 text-sm font-semibold tabular-nums ${
                  comparison.fixedFound ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {comparison.fixedFound ? (
                  <>
                    <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      پیدا شد · جایگاه {formatFaNumber(comparison.fixedFirstPosition1Based ?? 0)}
                    </span>
                  </>
                ) : (
                  <>
                    <HelpCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>پیدا نشد</span>
                  </>
                )}
              </p>
              <p className="text-xs text-[#939CAD] leading-relaxed tabular-nums">
                {comparison.fixedFound
                  ? `${formatFaNumber(comparison.fixedTotalMatches)} بار (دقیقاً با هر تکرارِ چرخه)`
                  : comparison.fixedExistsInInfinite
                  ? 'در قاعده هست ولی به طول بیشتر نیاز دارد.'
                  : 'بر اساس قاعدهٔ تکرار، در بی‌نهایت هم هرگز رخ نمی‌دهد.'}
              </p>
            </div>

            {/* Random arm */}
            <div className="py-4 md:py-1 md:px-5 space-y-2">
              <p className="text-xs text-[#939CAD] tabular-nums">
                دنباله تصادفی · اجرای {formatFaNumber(randomRunNumber)}
              </p>
              <p dir="ltr" className="font-mono text-xs text-slate-400 truncate tabular-nums">
                {comparison.randomDigitsPreview}…
              </p>
              <p
                className={`inline-flex items-center gap-1.5 text-sm font-semibold tabular-nums ${
                  comparison.randomFound ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {comparison.randomFound ? (
                  <>
                    <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      پیدا شد · جایگاه {formatFaNumber(comparison.randomFirstPosition1Based ?? 0)}
                    </span>
                  </>
                ) : (
                  <>
                    <HelpCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>در این برش دیده نشد</span>
                  </>
                )}
              </p>
              <p className="text-xs text-[#939CAD] leading-relaxed tabular-nums">
                {comparison.randomFound
                  ? `${formatFaNumber(comparison.randomTotalMatches)} بار در ${formatFaNumber(comparison.scope)} رقم — با نمونهٔ تازه عوض می‌شود.`
                  : `در ${formatFaNumber(comparison.scope)} رقم این اجرا نبود؛ دکمهٔ نمونهٔ تازه را بزن.`}
              </p>
            </div>

            {/* Pi arm */}
            <div className="py-4 md:py-1 md:pr-5 space-y-2">
              <p className="text-xs text-[#939CAD]">ارقام π · بعد از ممیز (3.)</p>
              <p dir="ltr" className="font-mono text-xs text-slate-400 truncate tabular-nums">
                {comparison.piDigitsPreview}…
              </p>
              <p
                className={`inline-flex items-center gap-1.5 text-sm font-semibold tabular-nums ${
                  comparison.piFound ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {comparison.piFound ? (
                  <>
                    <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      پیدا شد · جایگاه {formatFaNumber(comparison.piFirstPosition1Based ?? 0)}
                    </span>
                  </>
                ) : (
                  <>
                    <HelpCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>در این پیشوند دیده نشد</span>
                  </>
                )}
              </p>
              <p className="text-xs text-[#939CAD] leading-relaxed tabular-nums">
                {comparison.piFound
                  ? `${formatFaNumber(comparison.piTotalMatches)} بار در ${formatFaNumber(comparison.scope)} رقم — با تکرار آزمایش هرگز تغییر نمی‌کند.`
                  : `در ${formatFaNumber(comparison.scope)} رقم اولِ π نبود؛ اما دربارهٔ ادامهٔ آن حکمی نداریم.`}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Session snapshot carried over from the learner's own lab runs */}
      {hasAnySnapshot && snapshots && (
        <section
          aria-label="یادداشت آخرین آزمایش‌های همین نشست"
          data-testid="lab-compare-session-snapshots"
          className="space-y-3"
        >
          <h2 className="text-sm font-semibold text-[#C7CDD8]">
            آخرین نتایجی که خودت در همین نشست ثبت کردی
          </h2>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
            {snapshots.sequenceBuilder && (
              <div className="flex items-start justify-between gap-3 rounded-xl border border-slate-800/80 bg-[#111726]/55 p-4">
                <div className="space-y-1">
                  <dt className="text-xs text-[#939CAD]">
                    آزمایش ۱ · {snapshots.sequenceBuilder.sequenceLabelFa}
                  </dt>
                  <dd className="text-[#F4F1EA] tabular-nums">
                    الگوی{' '}
                    <span dir="ltr" className="font-mono text-amber-300">
                      {snapshots.sequenceBuilder.pattern}
                    </span>{' '}
                    در {formatFaNumber(snapshots.sequenceBuilder.examinedLength)} رقم:{' '}
                    {snapshots.sequenceBuilder.found
                      ? `جایگاه ${formatFaNumber(snapshots.sequenceBuilder.firstPosition1Based ?? 0)}`
                      : 'پیدا نشد'}
                  </dd>
                </div>
                <button
                  type="button"
                  onClick={() => jumpToLabExperiment('sequence-builder')}
                  className="text-xs text-sky-300 hover:text-sky-200 whitespace-nowrap min-h-[36px] px-1 shrink-0"
                >
                  باز کردن
                </button>
              </div>
            )}

            {snapshots.rarePattern && (
              <div className="flex items-start justify-between gap-3 rounded-xl border border-slate-800/80 bg-[#111726]/55 p-4">
                <div className="space-y-1">
                  <dt className="text-xs text-[#939CAD]">آزمایش ۲ · الگوی کمیاب</dt>
                  <dd className="text-[#F4F1EA] tabular-nums">
                    <span dir="ltr" className="font-mono text-amber-300">
                      {snapshots.rarePattern.pattern}
                    </span>{' '}
                    در {formatFaNumber(snapshots.rarePattern.hitRunCount)} از{' '}
                    {formatFaNumber(snapshots.rarePattern.totalRuns)} اجرا دیده شد (طول{' '}
                    {formatFaNumber(snapshots.rarePattern.sequenceLength)})
                  </dd>
                </div>
                <button
                  type="button"
                  onClick={() => jumpToLabExperiment('rare-pattern')}
                  className="text-xs text-sky-300 hover:text-sky-200 whitespace-nowrap min-h-[36px] px-1 shrink-0"
                >
                  باز کردن
                </button>
              </div>
            )}

            {snapshots.piSearch && (
              <div className="flex items-start justify-between gap-3 rounded-xl border border-slate-800/80 bg-[#111726]/55 p-4">
                <div className="space-y-1">
                  <dt className="text-xs text-[#939CAD]">آزمایش ۳ · جست‌وجو در π</dt>
                  <dd className="text-[#F4F1EA] tabular-nums">
                    <span dir="ltr" className="font-mono text-amber-300">
                      {snapshots.piSearch.query}
                    </span>{' '}
                    در {formatFaNumber(snapshots.piSearch.scope)} رقم:{' '}
                    {snapshots.piSearch.found
                      ? `جایگاه ${formatFaNumber(snapshots.piSearch.firstPosition1Based ?? 0)}`
                      : 'پیدا نشد'}
                  </dd>
                </div>
                <button
                  type="button"
                  onClick={() => jumpToLabExperiment('pi-search')}
                  className="text-xs text-sky-300 hover:text-sky-200 whitespace-nowrap min-h-[36px] px-1 shrink-0"
                >
                  باز کردن
                </button>
              </div>
            )}

            {snapshots.textToPi && (
              <div className="flex items-start justify-between gap-3 rounded-xl border border-slate-800/80 bg-[#111726]/55 p-4">
                <div className="space-y-1">
                  <dt className="text-xs text-[#939CAD]">آزمایش ۴ · متن به عدد</dt>
                  <dd className="text-[#F4F1EA] tabular-nums">
                    <span dir="ltr" className="font-mono text-amber-300">
                      {snapshots.textToPi.normalizedText}
                    </span>{' '}
                    ({formatFaNumber(snapshots.textToPi.digitLength)} رقم) ·{' '}
                    {!snapshots.textToPi.searched
                      ? 'بیشتر از سقف جست‌وجوی محلی'
                      : snapshots.textToPi.found
                      ? `جایگاه ${formatFaNumber(snapshots.textToPi.firstPosition1Based ?? 0)}`
                      : 'پیدا نشد'}
                  </dd>
                </div>
                <button
                  type="button"
                  onClick={() => jumpToLabExperiment('text-to-pi')}
                  className="text-xs text-sky-300 hover:text-sky-200 whitespace-nowrap min-h-[36px] px-1 shrink-0"
                >
                  باز کردن
                </button>
              </div>
            )}
          </dl>
        </section>
      )}

      <DiscoveryHighlight
        tone="discovery"
        title="شباهتِ مشاهده‌شده، اثباتِ ماهیت یکسان نیست"
      >
        <p className="text-sm sm:text-base text-[#C7CDD8] leading-relaxed">
          اگر یک دنبالهٔ تصادفی و رقم‌های π در ۱۰٬۰۰۰ یا حتی میلیاردها رقم رفتارهای آماری مشابه نشان دهند، باز هم نمی‌توان قضیه‌های مدلِ تصادفی را خودکار به π نسبت داد. برای π باید ویژگی‌هایی مانند نرمال بودن به‌طور مستقل و ریاضی اثبات شوند.
        </p>
      </DiscoveryHighlight>

      <ScientificBoundaryNote title="دقت در مقایسه">
        در این مقایسه هر سه دنباله دقیقاً در یک طول برابر بررسی شدند. می‌توانید با دکمهٔ «نمونهٔ تصادفی تازه» ببینید که فقط نتیجهٔ دنبالهٔ تصادفی تغییر می‌کند، اما دنبالهٔ ثابت و رقم‌های π همیشه یکسان می‌مانند.
      </ScientificBoundaryNote>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={() => goToScene(FINAL_LAB_HUB_SCENE_ID)}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#C7CDD8] hover:text-[#F4F1EA] min-h-[44px] px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded"
        >
          <FlaskConical className="h-4 w-4 text-sky-400" aria-hidden="true" />
          <span>بازگشت به آزمایشگاه</span>
        </button>

        <SceneContinue
          label={sceneMeta.continueLabel ?? 'مرحلهٔ بعد: چالش نهایی با سارا'}
          onContinue={() => {
            markCompleted();
            goNext();
          }}
        />
      </div>
    </div>
  );
};

export default LabCompareScene;
