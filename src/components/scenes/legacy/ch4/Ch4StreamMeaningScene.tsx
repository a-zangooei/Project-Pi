import React, { useMemo } from 'react';
import { Check, Plus } from 'lucide-react';
import type { SceneComponentProps } from '../../../../experience/types';
import { generateDeterministicDigitStreamPrefix } from '../../../../lib/infinityLab';
import { formatFaNumber } from '../../../../lib/persianFormat';
import {
  NarrativeText,
  OptionalDeepDive,
  SceneTitle,
  ScientificBoundaryNote,
} from '../../../stage/NarrativeBlock';
import { ProgressiveReveal } from '../../../stage/ProgressiveReveal';
import {
  DiscoveryHighlight,
  SceneContinue,
} from '../../../stage/InteractionPrimitives';

type MeaningMode = 'finite-long' | 'growing' | 'infinite';

interface Ch4MeaningState {
  mode: MeaningMode;
  visitedModes: MeaningMode[];
  finiteMultiplier: number;
  growingLength: number;
}

const MODE_ITEMS: readonly { id: MeaningMode; label: string; sub: string }[] = [
  { id: 'finite-long', label: 'یک دنباله خیلی بلند', sub: 'پایانِ مشخص دارد' },
  { id: 'growing', label: 'دنباله‌ای که هنوز رشد می‌کند', sub: 'در هر لحظه متوقف‌شدنی است' },
  { id: 'infinite', label: 'بی‌نهایتِ ریاضی', sub: 'اصلاً پایانی وجود ندارد' },
];

const FINITE_STEPS = [1_000, 10_000, 1_000_000, 1_000_000_000] as const;

const Ch4StreamMeaningScene: React.FC<SceneComponentProps<Ch4MeaningState>> = ({
  sceneMeta,
  experiment,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
  reducedMotion,
}) => {
  const mode = sceneState?.mode ?? 'finite-long';
  const visitedModes = sceneState?.visitedModes ?? ['finite-long'];
  const finiteMultiplier = sceneState?.finiteMultiplier ?? 0;
  const growingLength = sceneState?.growingLength ?? 120;

  const sampleDigits = useMemo(
    () =>
      generateDeterministicDigitStreamPrefix({
        seed: experiment.seed,
        streamName: 'ch4-meaning-visual-v1',
        length: 60,
      }),
    [experiment.seed]
  );

  const selectMode = (nextMode: MeaningMode) => {
    const nextVisited = visitedModes.includes(nextMode)
      ? visitedModes
      : [...visitedModes, nextMode];
    if (nextMode === 'infinite' || nextVisited.length >= 2) {
      markCompleted();
    }
    setSceneState({
      mode: nextMode,
      visitedModes: nextVisited,
      finiteMultiplier,
      growingLength,
    });
  };

  const revealTheorem = visitedModes.includes('infinite') || visitedModes.length >= 3;
  const currentFiniteSize = FINITE_STEPS[finiteMultiplier] ?? 1_000;

  return (
    <article className="space-y-6">
      <header className="space-y-2.5">
        <SceneTitle eyebrow="مفهومِ بی‌نهایت">
          بی‌نهایت دقیقاً یعنی چه؟
        </SceneTitle>
        <NarrativeText>
          برای فهمیدنِ نتیجه اصلی، کافی است تفاوتِ سه تصویرِ زیر را لمس کنی. روی هر سه گزینه بزن و ببین مرزِ سمت راست چطور تغییر می‌کند.
        </NarrativeText>
      </header>

      {/* Interactive 3-mode visual distinction stage */}
      <section
        aria-label="مقایسه سه مفهوم متناهی بلند، در حال رشد، و بی‌نهایت ریاضی"
        className="rounded-2xl stage-well p-4 sm:p-6 space-y-5"
      >
        <div role="tablist" aria-label="حالت‌های طول دنباله" className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {MODE_ITEMS.map((item) => {
            const active = mode === item.id;
            const visited = visitedModes.includes(item.id);
            return (
              <button
                key={item.id}
                id={`ch4-mode-tab-${item.id}`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls={`ch4-mode-panel-${item.id}`}
                onClick={() => selectMode(item.id)}
                className={`rounded-xl border px-3.5 py-3 text-right transition-colors min-h-[56px] flex items-start justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  active
                    ? item.id === 'infinite'
                      ? 'border-amber-400/80 bg-amber-400/12 text-[#F4F1EA]'
                      : 'border-sky-400/80 bg-sky-500/12 text-[#F4F1EA]'
                    : 'border-slate-800 bg-[#111726]/80 text-[#C7CDD8] hover:border-slate-600'
                }`}
              >
                <span className="space-y-0.5">
                  <span className="block text-sm font-semibold leading-snug">{item.label}</span>
                  <span className="block text-xs text-[#939CAD]">{item.sub}</span>
                </span>
                {visited && (
                  <Check
                    className={`h-4 w-4 shrink-0 mt-0.5 ${
                      item.id === 'infinite' ? 'text-amber-300' : 'text-sky-300'
                    }`}
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Mode 1: Very long finite */}
        {mode === 'finite-long' && (
          <div
            role="tabpanel"
            id="ch4-mode-panel-finite-long"
            aria-labelledby="ch4-mode-tab-finite-long"
            data-testid="ch4-mode-finite-long"
            className="space-y-4 animate-soft-reveal"
          >
            <div
              dir="ltr"
              className="rounded-xl border border-slate-800 bg-[#0A0E17] px-3 py-5 flex items-center gap-2 overflow-hidden"
            >
              <span className="h-10 w-1 rounded-full bg-slate-400 shrink-0" aria-hidden="true" />
              <div className="flex-1 flex items-center justify-between font-mono text-sm sm:text-base text-[#C7CDD8] tracking-widest overflow-hidden px-1">
                <span className="shrink-0">{sampleDigits.slice(0, 7)}</span>
                <span className="text-slate-600 text-xs px-2 shrink-0">
                  ··· ({currentFiniteSize.toLocaleString('en-US')}) ···
                </span>
                <span className="shrink-0">{sampleDigits.slice(7, 14)}</span>
              </div>
              <span className="h-10 w-1.5 rounded-full bg-rose-400 shrink-0" aria-hidden="true" />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-[#F4F1EA] leading-relaxed max-w-xl">
                الان طول دنباله <strong className="tabular-nums text-sky-300">{formatFaNumber(currentFiniteSize)}</strong> رقم است. هرچقدر این دیوارِ قرمز را به عقب هل بدهیم، باز هم یک <strong>آخرین رقم</strong> وجود دارد و احتمالِ پیدا نشدنِ یک الگوی خاص هنوز بزرگ‌تر از صفر می‌ماند.
              </p>
              <button
                type="button"
                onClick={() =>
                  setSceneState({
                    mode,
                    visitedModes,
                    finiteMultiplier: (finiteMultiplier + 1) % FINITE_STEPS.length,
                    growingLength,
                  })
                }
                className="rounded-xl border border-slate-700 bg-[#111726] px-3.5 py-2 text-xs sm:text-sm font-medium text-[#F4F1EA] hover:border-slate-500 whitespace-nowrap min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                {finiteMultiplier < FINITE_STEPS.length - 1 ? 'بزرگ‌ترش کن' : 'برگشت به ۱٬۰۰۰'}
              </button>
            </div>
          </div>
        )}

        {/* Mode 2: Currently growing (still finite!) */}
        {mode === 'growing' && (
          <div
            role="tabpanel"
            id="ch4-mode-panel-growing"
            aria-labelledby="ch4-mode-tab-growing"
            data-testid="ch4-mode-growing"
            className="space-y-4 animate-soft-reveal"
          >
            <div
              dir="ltr"
              className="rounded-xl border border-slate-800 bg-[#0A0E17] px-3 py-5 flex items-center gap-2 overflow-hidden"
            >
              <span className="h-10 w-1 rounded-full bg-slate-400 shrink-0" aria-hidden="true" />
              <div
                className={`flex items-center gap-1.5 font-mono text-sm sm:text-base text-sky-200 bg-sky-500/10 border border-sky-400/35 rounded-lg px-3 py-2 overflow-hidden ${
                  reducedMotion ? '' : 'transition-all duration-300'
                }`}
                style={{ width: `${Math.min(92, 42 + ((growingLength - 120) / 100) * 10)}%` }}
              >
                <span className="truncate tracking-widest">
                  {sampleDigits.slice(0, 26)}
                </span>
              </div>
              <span className="h-10 w-1 rounded-full bg-amber-400 shrink-0" aria-hidden="true" />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-[#F4F1EA] leading-relaxed max-w-xl">
                تا همین لحظه <strong className="tabular-nums text-sky-300">{formatFaNumber(growingLength)}</strong> رقم ساخته شده و هنوز می‌توانیم رقم‌های تازه اضافه کنیم — مثلِ آزمایش‌های صحنه‌های قبلی. اما در <strong>هر لحظه‌ای که نگاهش کنی</strong>، هنوز یک نقطه پایانِ موقت دارد.
              </p>
              <button
                type="button"
                onClick={() =>
                  setSceneState({
                    mode,
                    visitedModes,
                    finiteMultiplier,
                    growingLength: growingLength + 100,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-400 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-950 hover:bg-sky-300 whitespace-nowrap min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>۱۰۰ رقم دیگر اضافه کن</span>
              </button>
            </div>
          </div>
        )}

        {/* Mode 3: Mathematically infinite (no end wall at all) */}
        {mode === 'infinite' && (
          <div
            role="tabpanel"
            id="ch4-mode-panel-infinite"
            aria-labelledby="ch4-mode-tab-infinite"
            data-testid="ch4-mode-infinite"
            className="space-y-4 animate-soft-reveal"
          >
            <div
              dir="ltr"
              className="relative rounded-xl border border-amber-400/35 bg-[#0A0E17] py-5 pl-3 pr-10 overflow-hidden flex items-center"
            >
              <span className="h-10 w-1 rounded-full bg-amber-400 shrink-0 mr-2 z-10" aria-hidden="true" />
              <div className="relative flex-1 overflow-hidden">
                <div
                  className={`flex whitespace-nowrap font-mono text-sm sm:text-base text-amber-100/90 tracking-[0.28em] w-max ${
                    reducedMotion ? '' : 'animate-infinite-drift'
                  }`}
                >
                  <span className="pr-4">{sampleDigits}</span>
                  <span className="pr-4" aria-hidden="true">{sampleDigits}</span>
                </div>
                <div
                  className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-[#0A0E17] via-[#0A0E17]/80 to-transparent"
                  aria-hidden="true"
                />
              </div>
              <span className="absolute right-3 font-mono text-xl text-amber-300 z-10" aria-hidden="true">
                ∞
              </span>
            </div>

            <p className="text-sm text-[#F4F1EA] leading-relaxed">
              در دنیای ریاضی، اینجا <strong>دیوارِ پایانی وجود ندارد</strong>. می‌توانیم دنباله را به بی‌نهایت بستهٔ جداگانه و مستقل (مثلاً بسته‌های سه‌رقمی یا شش‌رقمیِ پشت‌سرهم) تقسیم کنیم؛ پس هیچ سقفِ ثابتی برای تعدادِ فرصت‌ها نیست.
            </p>
          </div>
        )}

        {/* Explicit anchor takeaway line */}
        <p className="border-t border-slate-800/70 pt-3.5 text-sm sm:text-base font-semibold text-[#F4F1EA] text-center">
          «دنباله هرچقدر هم تا الان بلند شده باشد، باز هم متناهی است.»
        </p>
      </section>

      <ProgressiveReveal show={revealTheorem} reducedMotion={reducedMotion}>
        <div className="space-y-4" data-testid="ch4-theorem-reveal">
          <DiscoveryHighlight
            tone="discovery"
            title="نتیجه در بی‌نهایتِ ریاضی: «احتمالِ ۱» (تقریباً به‌طور قطع)"
          >
            <p>
              در یک دنباله <strong>بی‌نهایت</strong> از رقم‌های تصادفیِ <strong>مستقل و هم‌شانس</strong>، هر الگوی محدودِ مشخص — چه{' '}
              <span className="type-mono-num text-amber-300 font-semibold">777</span> و چه یک تاریخ تولد شش‌رقمی — با{' '}
              <strong>احتمالِ ۱</strong> ظاهر می‌شود. ریاضی‌دان‌ها به این می‌گویند{' '}
              <strong>«تقریباً به‌طور قطع»</strong>.
            </p>
          </DiscoveryHighlight>

          <ScientificBoundaryNote title="دو ظرافت مهم که نباید قاطی شوند">
            <p>
              <strong>۱. «احتمالِ ۱» به معنای نبودِ استثنایِ منطقی نیست.</strong> یک دنباله بی‌نهایت که فقط از رقمِ{' '}
              <span className="type-mono-num text-amber-300">222222...</span> ساخته شده (یا اصلاً هیچ{' '}
              <span className="type-mono-num">7</span> ندارد) از نظر منطقی کاملاً قابل تصور است؛ اما اگر رقم‌ها واقعاً مستقل و هم‌شانس انتخاب شوند، شانسِ افتادن روی مجموعهٔ چنین دنباله‌هایی دقیقاً صفر است.
            </p>
            <p className="mt-1.5">
              <strong>۲. شبیه‌سازیِ کامپیوتری این را ثابت نمی‌کند.</strong> هر آزمایشی روی صفحه بالاخره در یک طولِ متناهی متوقف می‌شود؛ آزمایش‌ها شهود می‌دهند، اما حکمِ بی‌نهایت یک قضیه ریاضی است.
            </p>
          </ScientificBoundaryNote>

          <OptionalDeepDive label="ایده سادهٔ اثبات (بدونِ خطای هم‌پوشانی)">
            <p>
              برای اینکه درگیرِ هم‌پوشانیِ پنجره‌ها نشویم، دنباله بی‌نهایت را به بلوک‌های <strong>جدا و ناهم‌پوشانِ</strong>{' '}
              <span className="type-mono-num">k</span> رقمی می‌بریم (مثلاً برای یک الگوی ۶ رقمی: رقم‌های ۱ تا ۶، بعد ۷ تا ۱۲، بعد ۱۳ تا ۱۸ و الی آخر).
            </p>
            <p>
              حالا این بلوک‌ها واقعاً از هم مستقل‌اند! احتمالِ اینکه الگوی ما در هیچ‌کدام از <span className="type-mono-num">m</span> بلوکِ اول نیاید برابر{' '}
              <span className="type-mono-num text-sky-300">(1 - 1/10^k)^m</span> است. وقتی <span className="type-mono-num">m</span> بدونِ مرز به سمت بی‌نهایت برود، این عدد از هر مقدار مثبتِ دلخواهی کوچک‌تر می‌شود و حدش دقیقاً برابر{' '}
              <span className="type-mono-num text-emerald-300">0</span> است. پس احتمالِ دیده شدنش برابر{' '}
              <span className="type-mono-num text-emerald-300">1</span> خواهد بود.
            </p>
          </OptionalDeepDive>
        </div>
      </ProgressiveReveal>

      <SceneContinue
        label={sceneMeta.continueLabel ?? 'جمع‌بندی و یک پرسش مهم'}
        variant={revealTheorem ? 'primary' : 'subtle'}
        promptText={
          revealTheorem ? (
            <span>حالا تفاوتِ متناهی و بی‌نهایت را با دو پرسش کوتاه تثبیت کنیم.</span>
          ) : (
            <span>روی تب «بی‌نهایتِ ریاضی» بزن تا نتیجه کلیدی باز شود.</span>
          )
        }
        onContinue={() => {
          markCompleted();
          goNext();
        }}
      />
    </article>
  );
};

export default Ch4StreamMeaningScene;
