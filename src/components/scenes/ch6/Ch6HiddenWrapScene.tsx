import React, { useEffect, useState } from 'react';
import { AlertCircle, Check, FlaskConical, Home, RotateCcw, Search } from 'lucide-react';
import { useExperience } from '../../../experience/ExperienceContext';
import type { SceneComponentProps, SceneId } from '../../../experience/types';
import { CH6_FINAL_STATEMENTS } from '../../../lib/investigationLab';
import { formatFaNumber } from '../../../lib/persianFormat';
import {
  DiscoveryHighlight,
  NarrativePrompt,
  OptionalDeepDive,
  ProgressiveReveal,
} from '../../stage';

interface Ch6WrapState {
  answers: Record<string, boolean>;
}

const SEVEN_PRINCIPLES: readonly { title: string; summary: string }[] = [
  {
    title: '۱. گنگ بودن همه‌چیز را تضمین نمی‌کند',
    summary: 'بی‌پایان و غیرتکراری بودن به تنهایی باعث نمی‌شود هر الگویی ظاهر شود (مثل دنبالهٔ 1010010001…).',
  },
  {
    title: '۲. نرمال‌بودن π اثبات نشده است',
    summary: 'با اینکه پیشوندهای بسیار بزرگ π توزیع یکنواخت نشان می‌دهند، نرمال‌بودن آن در مبنای ۱۰ هنوز ثابت نشده است.',
  },
  {
    title: '۳. یافتن الگو اثبات نرمال‌بودن نیست',
    summary: 'پیدا کردن یک شماره یا کلمه در ۱۰۰٬۰۰۰ رقم فقط یک مشاهدهٔ محدود است، نه اثبات برای بی‌نهایت.',
  },
  {
    title: '۴. نیافتن هم اثبات نبودن نیست',
    summary: 'اگر رشته‌ای در ۱۰۰٬۰۰۰ رقم اول نبود، فقط در همان برش محدود نبوده و دربارهٔ ادامهٔ π حکمی نمی‌دهد.',
  },
  {
    title: '۵. وجود رشته مساوی با قصد و پیام نیست',
    summary: 'پیدا شدن یک رشتهٔ عددی در π ثابت نمی‌کند کسی آن را برای انتقال پیام به ما نوشته است.',
  },
  {
    title: '۶. جستجوی زیاد و تغییر کد، توهمِ شگفتی می‌سازد',
    summary: 'آزمودن کلمه‌ها و تاریخ‌های فراوان یا تغییر دادن روش رمزگذاری پس از دیدن ارقام، دیدنِ الگوهای آشنا را بسیار رایج می‌کند.',
  },
  {
    title: '۷. یک جمله یا کتاب نیازمند تطابق کامل و پیوسته است',
    summary: 'کلمه‌های پراکندهٔ پیدا‌شده در نقاط مختلف، یک جمله یا مکالمه نمی‌سازند؛ ترتیب، فاصله و پیوستگی باید کامل باشد.',
  },
];

const JOURNEY_RECAP_LINKS: readonly {
  stepFa: string;
  label: string;
  sceneId: SceneId;
}[] = [
  { stepFa: '۲', label: 'آیا بی‌نهایت یعنی همه‌چیز؟', sceneId: 'ch1-endless-sequence' },
  { stepFa: '۳', label: 'چه چیزی الگو می‌سازد؟', sceneId: 'ch2-dice-rolls' },
  { stepFa: '۴', label: 'چقدر باید صبر کنیم؟', sceneId: 'ch3-wait-single-digit' },
  { stepFa: '۵', label: 'در دنباله تصادفی چیست؟', sceneId: 'ch4-hidden-message' },
  { stepFa: '۶', label: 'بررسی عدد π', sceneId: 'ch5-pi-revisit' },
  { stepFa: '۷', label: 'شماره، کلمه و معنا در π', sceneId: 'ch6-hidden-number' },
];

const Ch6HiddenWrapScene: React.FC<SceneComponentProps<Ch6WrapState>> = ({
  sceneState,
  setSceneState,
  isCompleted,
  markCompleted,
  goToScene,
  goPrev,
  reducedMotion,
}) => {
  const { resetAll } = useExperience();
  const [confirmReset, setConfirmReset] = useState(false);

  const answers = sceneState?.answers ?? {};
  const answeredCount = CH6_FINAL_STATEMENTS.filter(
    (item) => typeof answers[item.id] === 'boolean'
  ).length;
  const allAnswered = answeredCount === CH6_FINAL_STATEMENTS.length;
  const correctCount = CH6_FINAL_STATEMENTS.filter(
    (item) => answers[item.id] === item.isTrue
  ).length;

  useEffect(() => {
    if (allAnswered && !isCompleted) {
      markCompleted();
    }
  }, [allAnswered, isCompleted, markCompleted]);

  const chooseAnswer = (statementId: string, choice: boolean) => {
    setSceneState((prev) => ({
      answers: {
        ...(prev?.answers ?? {}),
        [statementId]: choice,
      },
    }));
  };

  return (
    <div data-testid="scene-ch6-hidden-wrap" className="space-y-7">
      <NarrativePrompt
        eyebrow="فصل ۶ · جمع‌بندی فصل ششم و کل پروژه"
        title="آیا همه‌چیز در π پنهان است؟"
        lead="از یک عدد ساده شروع کردیم؛ به کلمه، جمله، مکالمه و کتاب رسیدیم؛ و مرز میان «مشاهدهٔ یک رشته» و «قصد پیام» را آزمایش کردیم. حالا این ۶ گزارهٔ نهایی را بسنج."
      />

      <section
        aria-label="ارزیابی گزاره‌های نهایی درباره معنا و الگو در عدد پی"
        className="space-y-3.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#939CAD]">
          <span>برای هر جمله مشخص کن «درست است» یا «نادرست است»:</span>
          <span
            data-testid="ch6-wrap-progress"
            className="tabular-nums font-medium text-[#C7CDD8]"
          >
            {formatFaNumber(answeredCount)} از {formatFaNumber(CH6_FINAL_STATEMENTS.length)}{' '}
            بررسی شد
          </span>
        </div>

        <div className="space-y-3">
          {CH6_FINAL_STATEMENTS.map((item, idx) => {
            const picked = answers[item.id];
            const hasAnswer = typeof picked === 'boolean';
            const isCorrect = hasAnswer && picked === item.isTrue;

            return (
              <div
                key={item.id}
                data-testid={`ch6-statement-${item.id}`}
                className="rounded-2xl border border-slate-800/85 bg-[#111726]/70 p-4 sm:p-5 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <span className="text-xs text-[#939CAD] tabular-nums">
                      گزاره {formatFaNumber(idx + 1)} از {formatFaNumber(CH6_FINAL_STATEMENTS.length)}
                    </span>
                    <p className="text-sm sm:text-base font-medium text-[#F4F1EA] leading-relaxed">
                      {item.statement}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      data-testid={`ch6-stmt-${item.id}-true`}
                      aria-pressed={picked === true}
                      onClick={() => chooseAnswer(item.id, true)}
                      className={`rounded-xl border px-4 py-2 text-xs sm:text-sm font-medium transition-colors min-h-[42px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                        picked === true
                          ? item.isTrue
                            ? 'border-emerald-400/80 bg-emerald-500/15 text-emerald-200'
                            : 'border-rose-400/80 bg-rose-500/15 text-rose-200'
                          : 'border-slate-700 bg-[#070A12] text-[#C7CDD8] hover:border-slate-500'
                      }`}
                    >
                      درست است
                    </button>
                    <button
                      type="button"
                      data-testid={`ch6-stmt-${item.id}-false`}
                      aria-pressed={picked === false}
                      onClick={() => chooseAnswer(item.id, false)}
                      className={`rounded-xl border px-4 py-2 text-xs sm:text-sm font-medium transition-colors min-h-[42px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                        picked === false
                          ? !item.isTrue
                            ? 'border-emerald-400/80 bg-emerald-500/15 text-emerald-200'
                            : 'border-rose-400/80 bg-rose-500/15 text-rose-200'
                          : 'border-slate-700 bg-[#070A12] text-[#C7CDD8] hover:border-slate-500'
                      }`}
                    >
                      نادرست است
                    </button>
                  </div>
                </div>

                {hasAnswer && (
                  <div
                    role="status"
                    className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed ${
                      isCorrect
                        ? 'border-emerald-400/35 bg-emerald-500/8 text-emerald-100'
                        : 'border-amber-400/35 bg-amber-400/8 text-amber-100'
                    }`}
                  >
                    {isCorrect ? (
                      <Check
                        className="h-4 w-4 mt-0.5 shrink-0 text-emerald-300"
                        aria-hidden="true"
                      />
                    ) : (
                      <AlertCircle
                        className="h-4 w-4 mt-0.5 shrink-0 text-amber-300"
                        aria-hidden="true"
                      />
                    )}
                    <span>{item.explanation}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <ProgressiveReveal
        show={allAnswered}
        reducedMotion={reducedMotion}
        className="space-y-6"
      >
        <DiscoveryHighlight
          tone="discovery"
          title={`جمع‌بندی نهایی (${formatFaNumber(correctCount)} از ${formatFaNumber(CH6_FINAL_STATEMENTS.length)} پاسخ دقیق)`}
          testId="ch6-wrap-final-takeaway"
        >
          <p className="text-sm sm:text-base text-[#C7CDD8] leading-relaxed">
            اکنون تمام قطعات داستان کنار هم نشسته‌اند: بی‌نهایت بودن به‌تنهایی تضمین نمی‌کند همه‌چیز رخ دهد، تصادف الگوهای کوتاه را عادی می‌کند، و در عدد واقعیِ π هنوز نرمال بودن ثابت نشده است.
          </p>
        </DiscoveryHighlight>

        {/* Exact closing statement */}
        <blockquote
          data-testid="ch6-closing-statement"
          className="rounded-2xl border border-amber-400/35 bg-gradient-to-b from-amber-400/10 to-transparent px-6 py-6 text-center space-y-2"
        >
          <p className="text-lg sm:text-2xl font-bold leading-relaxed text-[#F4F1EA] text-balance">
            «ممکن است یک رشته در ارقام π پیدا شود؛ اما پیدا شدن آن به‌تنهایی ثابت نمی‌کند که π آن را برای ما نوشته است.»
          </p>
        </blockquote>

        <OptionalDeepDive label="مرور هفت اصل علمی این مسیر">
          <dl className="space-y-2.5 pt-1">
            {SEVEN_PRINCIPLES.map((item) => (
              <div key={item.title} className="text-xs sm:text-sm leading-relaxed">
                <dt className="font-semibold text-[#F4F1EA]">{item.title}</dt>
                <dd className="text-[#C7CDD8] mt-0.5">{item.summary}</dd>
              </div>
            ))}
          </dl>
        </OptionalDeepDive>

        <nav
          aria-label="بازگشت سریع به ایستگاه‌های مسیر"
          data-testid="ch6-journey-recap"
          className="rounded-2xl stage-surface p-4 space-y-2.5"
        >
          <p className="text-xs font-medium text-[#939CAD]">
            مرور سریعِ ایستگاه‌های این سفر:
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {JOURNEY_RECAP_LINKS.map((item) => (
              <button
                key={item.sceneId}
                type="button"
                onClick={() => goToScene(item.sceneId)}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-[#0A0E17] px-3 py-2 text-right text-xs text-[#C7CDD8] hover:border-sky-400/60 hover:text-[#F4F1EA] transition-colors min-h-[42px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded bg-slate-800 text-[11px] font-bold text-sky-300 tabular-nums">
                  {item.stepFa}
                </span>
                <span className="truncate">{item.label}</span>
              </button>
            ))}
          </div>
        </nav>

        <div className="space-y-4 border-t border-slate-800/70 pt-5">
          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center gap-3">
            <button
              type="button"
              data-testid="ch6-enter-final-lab"
              onClick={() => goToScene('lab-hub')}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-400 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-sky-300 transition-colors min-h-[46px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
            >
              <FlaskConical className="h-4 w-4" aria-hidden="true" />
              <span>ورود به آزمایشگاه و چالش نهایی</span>
            </button>
            <button
              type="button"
              onClick={() => goToScene('ch6-hidden-number')}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-[#111726] px-5 py-3 text-sm font-medium text-[#F4F1EA] hover:border-slate-500 transition-colors min-h-[46px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <Search className="h-4 w-4 text-sky-400" aria-hidden="true" />
              <span>جستجوی یک عدد یا کلمهٔ تازه در π</span>
            </button>
            <button
              type="button"
              onClick={() => goToScene('ch0-opening-main')}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-800 bg-[#0A0E17] px-5 py-3 text-sm font-medium text-[#C7CDD8] hover:border-slate-600 hover:text-[#F4F1EA] transition-colors min-h-[46px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <Home className="h-4 w-4 text-sky-400" aria-hidden="true" />
              <span>بازگشت به آغازِ سفر</span>
            </button>
          </div>

          <div className="flex justify-center">
            {!confirmReset ? (
              <button
                type="button"
                data-testid="ch6-reset-trigger"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs text-[#939CAD] hover:text-[#F4F1EA] transition-colors min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>پاک کردن پیشرفت و شروع تازه</span>
              </button>
            ) : (
              <div
                role="group"
                aria-label="تایید پاک کردن کامل پیشرفت"
                data-testid="ch6-reset-confirm"
                className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-rose-400/35 bg-rose-500/8 px-3.5 py-2.5 text-xs"
              >
                <span className="text-[#F4F1EA]">
                  همهٔ پیشرفت ذخیره‌شده پاک شود؟
                </span>
                <button
                  type="button"
                  data-testid="ch6-reset-confirm-yes"
                  onClick={() => {
                    setConfirmReset(false);
                    resetAll();
                  }}
                  className="rounded-lg bg-rose-400 px-3 py-1.5 font-semibold text-slate-950 hover:bg-rose-300 transition-colors min-h-[36px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300"
                >
                  بله، شروع تازه
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-lg border border-slate-700 bg-[#0A0E17] px-3 py-1.5 text-[#C7CDD8] hover:text-[#F4F1EA] transition-colors min-h-[36px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                >
                  انصراف
                </button>
              </div>
            )}
          </div>
        </div>
      </ProgressiveReveal>

      <div className="flex flex-wrap items-center justify-between gap-3">
        {goPrev ? (
          <button
            type="button"
            onClick={goPrev}
            className="text-xs sm:text-sm text-[#C7CDD8] hover:text-[#F4F1EA] min-h-[40px]"
          >
            ← قبلی: آیا این یعنی پیام است؟
          </button>
        ) : (
          <div />
        )}
        <button
          type="button"
          onClick={() => goToScene('lab-hub')}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-sky-300 hover:text-sky-200 min-h-[40px]"
        >
          <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
          <span>ادامه: آزمایشگاه و چالش نهایی</span>
        </button>
      </div>
    </div>
  );
};

export default Ch6HiddenWrapScene;
