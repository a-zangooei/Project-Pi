import React, { useEffect, useState } from 'react';
import { FlaskConical, Home, MessageCircle, RotateCcw } from 'lucide-react';
import { useExperience } from '../../../experience/ExperienceContext';
import type { SceneComponentProps, SceneId } from '../../../experience/types';
import {
  FINAL_LAB_EXPERIMENTS,
  FINAL_LAB_HUB_SCENE_ID,
  FINAL_OPEN_QUESTION,
  FINAL_PROJECT_TAKEAWAYS,
  type LabExperimentId,
} from '../../../lib/finalLab';
import { NarrativePrompt } from '../../stage';
import type { LabHubSceneState } from './LabHubScene';

const CHAPTER_SHORTCUTS: readonly { stepFa: string; label: string; sceneId: SceneId }[] = [
  { stepFa: '۲', label: 'بی‌نهایت و الگوها', sceneId: 'ch1-endless-sequence' },
  { stepFa: '۳', label: 'تصادف و تکرار', sceneId: 'ch2-dice-rolls' },
  { stepFa: '۴', label: 'چقدر باید صبر کنیم؟', sceneId: 'ch3-wait-single-digit' },
  { stepFa: '۵', label: 'دنبالهٔ تصادفی بی‌نهایت', sceneId: 'ch4-hidden-message' },
  { stepFa: '۶', label: 'بررسی عدد π', sceneId: 'ch5-pi-revisit' },
  { stepFa: '۷', label: 'کدگذاری و معنا در π', sceneId: 'ch6-hidden-number' },
];

const LabConclusionScene: React.FC<SceneComponentProps> = ({
  isCompleted,
  markCompleted,
  goToScene,
}) => {
  const { resetAll, setSceneStateForId } = useExperience();
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!isCompleted) {
      markCompleted();
    }
  }, [isCompleted, markCompleted]);

  const openLab = (expId: LabExperimentId | null) => {
    setSceneStateForId<LabHubSceneState>(FINAL_LAB_HUB_SCENE_ID, (prev) => {
      const visited = prev?.visitedExperiments ?? [];
      return {
        activeExperiment: expId,
        visitedExperiments:
          expId && !visited.includes(expId) ? [...visited, expId] : visited,
        snapshots: prev?.snapshots ?? {},
      };
    });
    goToScene(FINAL_LAB_HUB_SCENE_ID);
  };

  return (
    <div data-testid="scene-lab-conclusion" className="space-y-8">
      <NarrativePrompt
        eyebrow="بخش ۸ · پایان سفر"
        title="در این سفر چه کشف کردیم؟"
        lead="شش نکتهٔ کوتاه که تمام آزمایش‌ها، مقایسه‌ها و گفت‌وگوهای این تجربه را در یک نگاه کنار هم نگه می‌دارند:"
      />

      {/* Concise 6-point discovery recap */}
      <section aria-label="شش نکته کلیدی پروژه">
        <ol
          data-testid="lab-conclusion-takeaways"
          className="rounded-2xl border border-slate-800/85 bg-[#111726]/70 divide-y divide-slate-800/75"
        >
          {FINAL_PROJECT_TAKEAWAYS.map((item) => (
            <li
              key={item.orderFa}
              className="flex items-start gap-4 px-5 py-4 sm:px-6 sm:py-4.5"
            >
              <span className="mt-0.5 font-mono text-sm font-bold text-sky-300 tabular-nums shrink-0 w-5 text-center">
                {item.orderFa}.
              </span>
              <span className="text-sm sm:text-base text-[#F4F1EA] leading-relaxed">
                {item.text}
              </span>
            </li>
          ))}
        </ol>
      </section>

      {/* Central open closing question — intentionally unanswered */}
      <blockquote
        data-testid="lab-open-question"
        className="rounded-2xl border border-amber-400/35 bg-[#111726]/85 px-6 py-7 sm:px-9 sm:py-8 text-center space-y-3"
      >
        <span className="block text-xs font-medium text-amber-300">
          پرسشی باز برای فکر کردن
        </span>
        <p className="text-lg sm:text-2xl font-bold leading-relaxed text-[#F4F1EA] text-balance max-w-2xl mx-auto">
          «{FINAL_OPEN_QUESTION}»
        </p>
        <p className="text-xs sm:text-sm text-[#939CAD] max-w-xl mx-auto leading-relaxed">
          این پرسش هنوز در ریاضیات پاسخی قطعی ندارد؛ هر زمان خواستی به آزمایشگاه برگرد و با الگوها و عددهای تازه بیشتر فکر کن.
        </p>
      </blockquote>

      {/* Primary actions */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
        <button
          type="button"
          data-testid="lab-conclusion-return-lab"
          onClick={() => openLab(null)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-400 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-sky-300 transition-colors min-h-[46px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
        >
          <FlaskConical className="h-4 w-4" aria-hidden="true" />
          <span>بازگشت به آزمایشگاه</span>
        </button>

        <button
          type="button"
          onClick={() => goToScene('lab-challenge')}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-[#111726] px-5 py-3 text-sm font-medium text-[#F4F1EA] hover:border-slate-500 transition-colors min-h-[46px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          <MessageCircle className="h-4 w-4 text-sky-400" aria-hidden="true" />
          <span>مرور گفت‌وگو با سارا</span>
        </button>

        <button
          type="button"
          onClick={() => goToScene('ch0-opening-main')}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-800 bg-[#0A0E17] px-5 py-3 text-sm font-medium text-[#C7CDD8] hover:border-slate-600 hover:text-[#F4F1EA] transition-colors min-h-[46px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          <Home className="h-4 w-4 text-sky-400" aria-hidden="true" />
          <span>آغاز سفر</span>
        </button>
      </div>

      {/* Direct shortcuts to experiments and earlier chapters */}
      <nav
        aria-label="پرش سریع به آزمایش‌ها و فصل‌ها"
        className="border-t border-slate-800/70 pt-6 space-y-5"
      >
        <div className="space-y-2.5">
          <p className="text-xs font-medium text-[#939CAD]">ورود مستقیم به یکی از آزمایش‌ها:</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {FINAL_LAB_EXPERIMENTS.map((exp) => (
              <button
                key={exp.id}
                type="button"
                onClick={() => openLab(exp.id)}
                className="text-right rounded-xl border border-slate-800 bg-[#0D1320] px-3.5 py-2.5 text-xs font-medium text-[#C7CDD8] hover:border-sky-400/60 hover:text-[#F4F1EA] transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                <span className="text-sky-300 tabular-nums ml-1.5">{exp.orderFa}.</span>
                <span>{exp.title}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-medium text-[#939CAD]">بازگشت به فصل‌های قبلی:</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {CHAPTER_SHORTCUTS.map((item) => (
              <button
                key={item.sceneId}
                type="button"
                onClick={() => goToScene(item.sceneId)}
                className="text-right rounded-xl border border-slate-800/80 bg-[#0A0E17] px-3.5 py-2 text-xs text-[#C7CDD8] hover:border-slate-600 hover:text-[#F4F1EA] transition-colors min-h-[42px] truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                <span className="text-[#939CAD] tabular-nums ml-1.5">{item.stepFa}.</span>
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Two-step inline confirmed optional full reset */}
      <div className="flex justify-center pt-1">
        {!confirmReset ? (
          <button
            type="button"
            data-testid="lab-conclusion-reset-trigger"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs text-[#939CAD] hover:text-[#F4F1EA] transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>پاک کردن پیشرفت و شروع از ابتدا</span>
          </button>
        ) : (
          <div
            role="group"
            aria-label="تایید پاک کردن کامل پیشرفت"
            data-testid="lab-conclusion-reset-confirm"
            className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-rose-400/35 bg-rose-500/8 px-4 py-2.5 text-xs"
          >
            <span className="text-[#F4F1EA]">همهٔ پیشرفت ذخیره‌شده پاک شود؟</span>
            <button
              type="button"
              data-testid="lab-conclusion-reset-yes"
              onClick={() => {
                setConfirmReset(false);
                resetAll();
              }}
              className="rounded-lg bg-rose-400 px-3 py-1.5 font-semibold text-slate-950 hover:bg-rose-300 transition-colors min-h-[38px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300"
            >
              بله، شروع از ابتدا
            </button>
            <button
              type="button"
              data-testid="lab-conclusion-reset-cancel"
              onClick={() => setConfirmReset(false)}
              className="rounded-lg border border-slate-700 bg-[#0A0E17] px-3 py-1.5 text-[#C7CDD8] hover:text-[#F4F1EA] transition-colors min-h-[38px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              انصراف
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default LabConclusionScene;
