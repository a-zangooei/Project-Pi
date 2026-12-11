import React from 'react';
import { AlertCircle, Check } from 'lucide-react';
import type { SceneComponentProps } from '../../../experience/types';
import { CH5_KNOWLEDGE_STATEMENTS } from '../../../lib/investigationLab';
import { formatFaNumber } from '../../../lib/persianFormat';
import {
  DiscoveryHighlight,
  NarrativePrompt,
  OptionalDeepDive,
  ProgressiveReveal,
  SceneContinue,
  ScientificBoundaryNote,
} from '../../stage';

interface Ch5WrapState {
  answers: Record<string, boolean>;
}

const Ch5PiUnknownWrapScene: React.FC<SceneComponentProps<Ch5WrapState>> = ({
  sceneMeta,
  sceneState,
  setSceneState,
  isCompleted,
  markCompleted,
  goNext,
  reducedMotion,
}) => {
  const answers = sceneState?.answers ?? {};

  const answeredCount = CH5_KNOWLEDGE_STATEMENTS.filter(
    (item) => typeof answers[item.id] === 'boolean'
  ).length;
  const allAnswered = answeredCount === CH5_KNOWLEDGE_STATEMENTS.length;
  const correctCount = CH5_KNOWLEDGE_STATEMENTS.filter(
    (item) => answers[item.id] === item.isTrue
  ).length;

  React.useEffect(() => {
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
    <div data-testid="scene-ch5-pi-unknown-wrap" className="space-y-7">
      <NarrativePrompt
        eyebrow="فصل ۵ · جمع‌بندی علمی"
        title="چیزی که هنوز نمی‌دانیم"
        lead="تا اینجای مسیر تفاوتِ دنبالهٔ تصادفی، آزمایشِ محدود در ارقام واقعیِ π، و مفهومِ اثبات‌نشدهٔ نرمال‌بودن را دیدی. حالا با این ۵ گزاره مرزبندیِ علمی را محک بزن."
      />

      <section
        aria-label="ارزیابی گزاره‌های علمی درباره عدد پی"
        className="space-y-3.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#939CAD]">
          <span>برای هر جمله بگو «درست است» یا «نادرست است»:</span>
          <span
            data-testid="ch5-wrap-progress"
            className="tabular-nums font-medium text-[#C7CDD8]"
          >
            {formatFaNumber(answeredCount)} از {formatFaNumber(CH5_KNOWLEDGE_STATEMENTS.length)}{' '}
            بررسی شد
          </span>
        </div>

        <div className="space-y-3">
          {CH5_KNOWLEDGE_STATEMENTS.map((item, idx) => {
            const picked = answers[item.id];
            const hasAnswer = typeof picked === 'boolean';
            const isCorrect = hasAnswer && picked === item.isTrue;

            return (
              <div
                key={item.id}
                data-testid={`ch5-statement-${item.id}`}
                className="rounded-2xl border border-slate-800/85 bg-[#111726]/70 p-4 sm:p-5 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <span className="text-xs text-[#939CAD] tabular-nums">
                      گزاره {formatFaNumber(idx + 1)} · {item.categoryLabel}
                    </span>
                    <p className="text-sm sm:text-base font-medium text-[#F4F1EA] leading-relaxed">
                      {item.statement}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      data-testid={`ch5-stmt-${item.id}-true`}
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
                      data-testid={`ch5-stmt-${item.id}-false`}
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
          title={`جمع‌بندی فصل پنجم (${formatFaNumber(correctCount)} از ${formatFaNumber(CH5_KNOWLEDGE_STATEMENTS.length)} پاسخ دقیق)`}
          testId="ch5-unknown-final-takeaway"
        >
          <p className="text-base sm:text-lg font-semibold text-[#F4F1EA] leading-relaxed">
            «ما می‌دانیم ارقام π بی‌پایان‌اند؛ اما هنوز نمی‌دانیم آیا π تمام الگوهای محدود را در خود
            دارد یا نه.»
          </p>
        </DiscoveryHighlight>

        <ScientificBoundaryNote title="پل به فصل آخر: اگر همه‌چیز باشد چه؟">
          حتی اگر روزی نرمال‌بودنِ π ثابت شود — یا همین الان در بخش‌هایی از آن تاریخ تولد یا عددی
          آشنا پیدا کنی — یک پرسشِ اساسی باقی می‌ماند: <strong>آیا وجودِ یک الگو به معنای «پیام» است؟</strong>
        </ScientificBoundaryNote>

        <OptionalDeepDive label="بیشتر بدانیم: نقشهٔ سه‌گانهٔ دانسته‌ها دربارهٔ عدد π">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs leading-relaxed pt-1">
            <div className="space-y-1">
              <p className="font-semibold text-emerald-300">اثبات‌شده</p>
              <p className="text-[#C7CDD8]">
                π عددی گنگ است (ارقامش پایان و دورهٔ تناوب ندارند) و تا بی‌نهایت ادامه می‌یابد.
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-semibold text-sky-300">مشاهده‌شده</p>
              <p className="text-[#C7CDD8]">
                در پیشوندهای عظیمِ محاسبه‌شده، توزیع ارقام و الگوها بسیار نزدیک به یک توزیع یکنواخت
                است.
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-semibold text-amber-300">هنوز اثبات‌نشده</p>
              <p className="text-[#C7CDD8]">
                نرمال‌بودنِ عدد π در مبنای ۱۰ (و اینکه هر الگوی محدودِ دلخواهی حتماً در آن رخ دهد).
              </p>
            </div>
          </div>
        </OptionalDeepDive>

        <SceneContinue
          label={sceneMeta.continueLabel ?? 'فصل ۶: آیا این الگوها معنا دارند؟'}
          onContinue={() => {
            markCompleted();
            goNext();
          }}
        />
      </ProgressiveReveal>
    </div>
  );
};

export default Ch5PiUnknownWrapScene;
