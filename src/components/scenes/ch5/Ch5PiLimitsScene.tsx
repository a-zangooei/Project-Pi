import React from 'react';
import { Check, Eye, HelpCircle } from 'lucide-react';
import type { SceneComponentProps } from '../../../experience/types';
import { PI_OPENING_DIGITS } from '../../../lib/investigationLab';
import {
  NarrativePrompt,
  OptionalDeepDive,
  ScientificBoundaryNote,
} from '../../stage/NarrativeBlock';
import { SceneContinue } from '../../stage/InteractionPrimitives';

type KnowledgeTabId = 'observed' | 'suspected' | 'proven';
type ScaleStepId = '1k' | '10k' | '100k' | 'trillions';

interface Ch5LimitsState {
  activeScale: ScaleStepId;
  activeTab: KnowledgeTabId;
  visitedTabs: KnowledgeTabId[];
}

const SCALE_STEPS: readonly {
  id: ScaleStepId;
  label: string;
  barWidthPct: number;
  caption: string;
}[] = [
  {
    id: '1k',
    label: '۱٬۰۰۰ رقم',
    barWidthPct: 44,
    caption: 'الگوی \u2066999999\u2069 دقیقاً در رقم ۷۶۲ همین بازهٔ کوتاه دیده می‌شود.',
  },
  {
    id: '10k',
    label: '۱۰٬۰۰۰ رقم',
    barWidthPct: 24,
    caption: 'ده برابر بزرگ‌تر؛ اما هنوز در برابر بی‌نهایت هیچ سهمی ندارد.',
  },
  {
    id: '100k',
    label: '۱۰۰٬۰۰۰ رقم (محلی)',
    barWidthPct: 11,
    caption: 'تمام داده‌ای که در این آزمایش بررسی کردیم — \u2066800102\u2069 اینجاست، \u2066777777\u2069 نه.',
  },
  {
    id: 'trillions',
    label: '۳۱۴ تریلیون رقم (رکوردهای محاسباتی)',
    barWidthPct: 2.5,
    caption:
      'حتی رکوردِ ۳۱۴ تریلیون رقم (ثبت گینس در نوامبر ۲۰۲۵ / انتشار مارس ۲۰۲۶ با y-cruncher) هنوز یک پیشوندِ متناهی است؛ هیچ رکورد محدودی نمی‌تواند نرمال‌بودن π را ثابت کند.',
  },
];

const KNOWLEDGE_TABS: readonly {
  id: KnowledgeTabId;
  label: string;
  accent: string;
  activeRing: string;
  Icon: typeof Eye;
  heading: string;
  body: React.ReactNode;
}[] = [
  {
    id: 'observed',
    label: 'مشاهده‌شده',
    accent: 'text-sky-300',
    activeRing: 'border-sky-400/80 bg-sky-500/12 text-[#F4F1EA]',
    Icon: Eye,
    heading: 'آنچه واقعاً دیده‌ایم',
    body: (
      <div className="space-y-2 text-sm text-[#C7CDD8] leading-relaxed">
        <p>
          در رقم‌های محاسبه‌شدهٔ π، الگوهای آشنای زیادی پیدا می‌شوند — مثلاً در همین{' '}
          <strong className="text-[#F4F1EA]">۱۰۰٬۰۰۰ رقمِ محلی</strong>:{' '}
          <span className="type-mono-num text-amber-300">1415</span> (رقم ۱)،{' '}
          <span className="type-mono-num text-amber-300">1234</span> (رقم ۱۳٬۸۰۷)،{' '}
          <span className="type-mono-num text-amber-300">00000</span> (رقم ۱۷٬۵۳۴) و{' '}
          <span className="type-mono-num text-amber-300">800102</span> (رقم ۲۸٬۱۸۰).
        </p>
        <p>
          همچنین فراوانی رقم‌های ۰ تا ۹ در بخش‌های بزرگِ محاسبه‌شده بسیار متوازن به نظر می‌رسد. اما هر مشاهده فقط دربارهٔ بخشِ بررسی‌شده گزارش می‌دهد.
        </p>
      </div>
    ),
  },
  {
    id: 'suspected',
    label: 'حدسِ علمی',
    accent: 'text-amber-300',
    activeRing: 'border-amber-400/80 bg-amber-400/12 text-[#F4F1EA]',
    Icon: HelpCircle,
    heading: 'فرضیهٔ «نرمال بودن» عدد پی',
    body: (
      <div className="space-y-2 text-sm text-[#C7CDD8] leading-relaxed">
        <p>
          بسیاری از ریاضی‌دان‌ها حدس می‌زنند که عدد π در مبنای ۱۰ (و حتی دیگر مبناها){' '}
          <strong className="text-[#F4F1EA]">نرمال</strong> باشد — یعنی هر الگوی محدودِ هم‌طول در بلندمدت با فراوانی یکسانی در آن ظاهر شود.
        </p>
        <p>
          اگر نرمال بودنِ π روزی ثابت شود، آن‌وقت وجود هر رشتهٔ محدودِ دلخواه درون آن هم نتیجه گرفته می‌شود. اما تا امروز این فقط یک{' '}
          <strong className="text-amber-300">فرضیهٔ قوی و اثبات‌نشده</strong> است.
        </p>
      </div>
    ),
  },
  {
    id: 'proven',
    label: 'اثبات‌شده',
    accent: 'text-emerald-300',
    activeRing: 'border-emerald-400/80 bg-emerald-500/12 text-[#F4F1EA]',
    Icon: Check,
    heading: 'مرزِ دقیقِ اثبات ریاضی',
    body: (
      <div className="space-y-2.5 text-sm text-[#C7CDD8] leading-relaxed">
        <p>
          ثابت شده است که عدد π <strong className="text-[#F4F1EA]">گنگ</strong> است؛ یعنی اعشار آن هرگز تمام نمی‌شود و هرگز به‌صورت دوره‌ای تکرار نمی‌شود.
        </p>
        <p>
          اما <strong className="text-[#F4F1EA]">گنگ بودن به‌تنهایی کافی نیست</strong>! به این عددِ واقعی نگاه کن:
        </p>
        <p
          dir="ltr"
          className="rounded-lg stage-well px-3 py-2 text-center font-mono text-xs sm:text-sm tracking-widest text-emerald-300 overflow-hidden text-ellipsis whitespace-nowrap"
        >
          0.101001000100001000001…
        </p>
        <p>
          این عدد هم بی‌پایان و غیرتکراری (گنگ) است، اما حتی <strong>یک بار</strong> هم رقم{' '}
          <span className="type-mono-num text-[#F4F1EA]">2</span> در آن نمی‌آید! همچنین قضیهٔ فصل قبل دربارهٔ دنباله‌های تصادفیِ بی‌نهایتِ مستقل (i.i.d.) خودکار برای عدد ثابت و معینِ π به کار نمی‌رود.
        </p>
      </div>
    ),
  },
];

const Ch5PiLimitsScene: React.FC<SceneComponentProps<Ch5LimitsState>> = ({
  sceneMeta,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
  reducedMotion,
}) => {
  const activeScale = sceneState?.activeScale ?? '100k';
  const activeTab = sceneState?.activeTab ?? 'observed';
  const visitedTabs = sceneState?.visitedTabs ?? ['observed'];

  const patchState = (partial: Partial<Ch5LimitsState>) => {
    setSceneState((prev) => ({
      activeScale: prev?.activeScale ?? activeScale,
      activeTab: prev?.activeTab ?? activeTab,
      visitedTabs: prev?.visitedTabs ?? visitedTabs,
      ...partial,
    }));
  };

  const scaleInfo =
    SCALE_STEPS.find((s) => s.id === activeScale) ?? SCALE_STEPS[2];
  const tabInfo =
    KNOWLEDGE_TABS.find((t) => t.id === activeTab) ?? KNOWLEDGE_TABS[0];

  const handleSelectTab = (id: KnowledgeTabId) => {
    const nextVisited = visitedTabs.includes(id)
      ? visitedTabs
      : [...visitedTabs, id];
    patchState({ activeTab: id, visitedTabs: nextVisited });
    if (nextVisited.length >= 2) {
      markCompleted();
    }
  };

  return (
    <div className="space-y-6">
      <NarrativePrompt
        eyebrow="مرزِ دانسته‌ها"
        title="هیچ آزمایشِ متناهی نمی‌تواند بی‌نهایت را تمام کند"
        lead="می‌توانیم رقم‌های بیشتری را بگردیم، اما در هیچ آزمایشِ متناهی نمی‌توانیم بی‌نهایت رقم را بررسی کنیم."
      />

      {/* Finite dataset shrinking inside an endlessly fading Pi stream */}
      <div className="rounded-2xl stage-surface p-4 sm:p-5 space-y-4">
        <div
          role="group"
          aria-label="مقایسه مقیاس بررسی متناهی با بی‌نهایت"
          className="flex flex-wrap gap-1.5"
        >
          {SCALE_STEPS.map((step) => {
            const active = step.id === activeScale;
            return (
              <button
                key={step.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  patchState({ activeScale: step.id });
                  markCompleted();
                }}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors min-h-[38px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  active
                    ? 'border-sky-400/80 bg-sky-500/15 text-[#F4F1EA]'
                    : 'border-slate-800 bg-[#0D1322] text-[#939CAD] hover:border-slate-600 hover:text-[#F4F1EA]'
                }`}
              >
                {step.label}
              </button>
            );
          })}
        </div>

        <div
          dir="ltr"
          className="relative h-12 w-full rounded-xl stage-well overflow-hidden flex items-center"
        >
          <div
            className="relative z-10 h-full bg-sky-400/25 border-r-2 border-sky-400 shrink-0 transition-all duration-500 flex items-center justify-center px-1.5 overflow-hidden"
            style={{ width: `${scaleInfo.barWidthPct}%` }}
            aria-hidden="true"
          >
            {scaleInfo.barWidthPct >= 10 && (
              <span dir="rtl" className="text-[11px] font-medium text-sky-200 truncate">
                {scaleInfo.id === '1k' ? '۱٬۰۰۰' : scaleInfo.id === '10k' ? '۱۰٬۰۰۰' : '۱۰۰٬۰۰۰'}
              </span>
            )}
          </div>
          <div className="flex-1 overflow-hidden [mask-image:linear-gradient(to_right,black_45%,transparent)]">
            <div
              className={`flex w-max font-mono text-sm tracking-[0.22em] text-slate-500/85 select-none ${
                reducedMotion ? '' : 'animate-infinite-drift'
              }`}
              aria-hidden="true"
            >
              <span className="pr-4">{PI_OPENING_DIGITS}</span>
              <span className="pr-4">{PI_OPENING_DIGITS}</span>
            </div>
          </div>
          <span
            className="absolute right-3 z-20 font-mono text-base text-slate-300"
            aria-hidden="true"
          >
            ∞
          </span>
        </div>

        <p className="text-xs sm:text-sm text-[#C7CDD8]">{scaleInfo.caption}</p>
      </div>

      {/* Three-category epistemic separator */}
      <div className="space-y-3">
        <div
          role="tablist"
          aria-label="تفکیک مشاهده، حدس علمی و اثبات ریاضی"
          className="grid grid-cols-3 gap-2"
        >
          {KNOWLEDGE_TABS.map((tab) => {
            const selected = tab.id === activeTab;
            const Icon = tab.Icon;
            return (
              <button
                key={tab.id}
                id={`ch5-limits-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`ch5-limits-panel-${tab.id}`}
                data-testid={`ch5-limits-tab-${tab.id}`}
                onClick={() => handleSelectTab(tab.id)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-3 text-xs sm:text-sm font-semibold transition-colors min-h-[48px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  selected
                    ? tab.activeRing
                    : 'border-slate-800 bg-[#111726]/70 text-[#939CAD] hover:border-slate-600 hover:text-[#F4F1EA]'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${selected ? tab.accent : ''}`}
                  aria-hidden="true"
                />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div
          role="tabpanel"
          id={`ch5-limits-panel-${tabInfo.id}`}
          aria-labelledby={`ch5-limits-tab-${tabInfo.id}`}
          className="rounded-2xl stage-surface p-4 sm:p-5 space-y-2.5 animate-soft-reveal"
          key={tabInfo.id}
        >
          <h2 className={`text-base font-bold ${tabInfo.accent}`}>{tabInfo.heading}</h2>
          {tabInfo.body}
        </div>
      </div>

      <ScientificBoundaryNote title="پرسش بازِ پیشِ رو">
        اگر مدام الگوها را پیدا کنیم، آیا این یعنی هر الگویی حتماً باید آن‌جا باشد؟ — و حتی وقتی یک الگوی آشنا واقعاً پیدا می‌شود، آیا نشانهٔ وجودِ معنا یا پیام است؟
      </ScientificBoundaryNote>

      <OptionalDeepDive label="دربارهٔ منبع ارقامِ محلیِ عدد π">
        <p>
          در این فصل از ۱۰۰٬۰۰۰ رقم اعشارِ تأییدشدهٔ نخست عدد π استفاده شده که به‌صورت مستقیم داخل خود برنامه ذخیره شده‌اند و هیچ ارتباط اینترنتی یا عددِ ساختگی در جستجو دخیل نیست.
        </p>
      </OptionalDeepDive>

      <SceneContinue
        label={sceneMeta.continueLabel ?? 'جستجوی آزاد در ۱۰۰٬۰۰۰ رقم π'}
        onContinue={() => {
          markCompleted();
          goNext();
        }}
      />
    </div>
  );
};

export default Ch5PiLimitsScene;
