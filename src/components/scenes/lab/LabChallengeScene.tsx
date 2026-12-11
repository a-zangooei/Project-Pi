import React, { useEffect } from 'react';
import { Check, ChevronLeft, ChevronRight, MessageCircle, RotateCcw } from 'lucide-react';
import type { SceneComponentProps } from '../../../experience/types';
import { SARA_CHALLENGES } from '../../../lib/finalLab';
import { formatFaNumber } from '../../../lib/persianFormat';
import { NarrativePrompt, SceneContinue } from '../../stage';
import { SaraAvatar, type SaraMood } from './SaraAvatar';

interface LabChallengeSceneState {
  currentIndex: number;
  selectedByChallenge: Record<string, string>;
  resolvedIds: string[];
}

const LabChallengeScene: React.FC<SceneComponentProps<LabChallengeSceneState>> = ({
  sceneMeta,
  sceneState,
  setSceneState,
  isCompleted,
  markCompleted,
  goNext,
}) => {
  const total = SARA_CHALLENGES.length;
  const currentIndex = Math.max(0, Math.min(total - 1, sceneState?.currentIndex ?? 0));
  const selectedByChallenge = sceneState?.selectedByChallenge ?? {};
  const resolvedIds = sceneState?.resolvedIds ?? [];

  const challenge = SARA_CHALLENGES[currentIndex];
  const selectedOptionId = selectedByChallenge[challenge.id];
  const selectedOption = challenge.options.find((opt) => opt.id === selectedOptionId);
  const allResolved = resolvedIds.length >= total;

  useEffect(() => {
    if (allResolved && !isCompleted) {
      markCompleted();
    }
  }, [allResolved, isCompleted, markCompleted]);

  const setIndex = (nextIndex: number) => {
    const safe = Math.max(0, Math.min(total - 1, nextIndex));
    setSceneState((prev) => ({
      currentIndex: safe,
      selectedByChallenge: prev?.selectedByChallenge ?? {},
      resolvedIds: prev?.resolvedIds ?? [],
    }));
  };

  const handleSelectOption = (optionId: string, isBest: boolean) => {
    setSceneState((prev) => {
      const prevSelected = prev?.selectedByChallenge ?? {};
      const prevResolved = prev?.resolvedIds ?? [];
      const nextResolved =
        isBest && !prevResolved.includes(challenge.id)
          ? [...prevResolved, challenge.id]
          : prevResolved;
      return {
        currentIndex: prev?.currentIndex ?? currentIndex,
        selectedByChallenge: { ...prevSelected, [challenge.id]: optionId },
        resolvedIds: nextResolved,
      };
    });
  };

  const handleTryAgain = () => {
    setSceneState((prev) => {
      const nextSelected = { ...(prev?.selectedByChallenge ?? {}) };
      delete nextSelected[challenge.id];
      return {
        currentIndex: prev?.currentIndex ?? currentIndex,
        selectedByChallenge: nextSelected,
        resolvedIds: prev?.resolvedIds ?? [],
      };
    });
  };

  const mood: SaraMood = !selectedOption
    ? 'curious'
    : selectedOption.isBest
    ? 'aha'
    : 'thinking';

  const isLast = currentIndex === total - 1;

  return (
    <div data-testid="scene-lab-challenge" className="space-y-5">
      <NarrativePrompt
        eyebrow="بخش ۸ · چالش نهایی"
        title="گفت‌وگو با سارا"
        lead="دوست کنجکاومان سارا دربارهٔ بی‌نهایت، تصادف و π شش پرسش رایج دارد. این یک امتحان نیست—نمره یا جریمه‌ای در کار نیست؛ بهترین توضیح را انتخاب کن و هر وقت خواستی دوباره امتحان کن."
      />

      {/* Interactive step navigator (1 to 6) */}
      <div
        role="group"
        aria-label="انتخاب گفت‌وگو از ۱ تا ۶"
        className="flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {SARA_CHALLENGES.map((item, idx) => {
            const active = idx === currentIndex;
            const resolved = resolvedIds.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`challenge-step-${item.order}`}
                aria-current={active ? 'step' : undefined}
                aria-label={`پرسش ${formatFaNumber(item.order)}: ${item.topic}${resolved ? ' (پاسخ روشن بررسی شد)' : ''}`}
                onClick={() => setIndex(idx)}
                className={`inline-flex items-center justify-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium tabular-nums min-h-[42px] min-w-[44px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  active
                    ? 'border-sky-400 bg-sky-400 text-slate-950 font-bold'
                    : resolved
                    ? 'border-emerald-400/45 bg-emerald-500/12 text-emerald-200 hover:border-emerald-300'
                    : 'border-slate-800 bg-[#111726] text-[#C7CDD8] hover:border-slate-600'
                }`}
              >
                {resolved && !active ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : null}
                <span>{formatFaNumber(item.order)}</span>
              </button>
            );
          })}
        </div>

        <span className="text-xs text-[#939CAD] tabular-nums">
          پرسش {formatFaNumber(challenge.order)} از {formatFaNumber(total)} · {challenge.topic}
        </span>
      </div>

      {/* Conversational card */}
      <section
        aria-label={`پرسش ${formatFaNumber(challenge.order)} سارا`}
        className="rounded-2xl border border-slate-800/85 bg-[#111726]/75 p-4 sm:p-6 space-y-4"
      >
        {/* Sara's opening statement */}
        <div className="flex items-start gap-4">
          <SaraAvatar mood={mood} size={60} />
          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="text-xs text-[#939CAD]">
              <span className="font-semibold text-sky-300">سارا</span>
              <span aria-hidden="true" className="mx-1.5 text-slate-600">
                ·
              </span>
              <span>دوست کنجکاو</span>
            </div>
            <p
              data-testid="challenge-sara-statement"
              className="rounded-2xl bg-[#070A12] px-4 py-3.5 sm:px-5 sm:py-4 text-base sm:text-lg font-semibold text-[#F4F1EA] leading-relaxed"
            >
              «{challenge.statement}»
            </p>
          </div>
        </div>

        {/* Learner's response choices */}
        <div className="space-y-2.5">
          <p className="text-xs sm:text-sm font-medium text-[#939CAD]">{challenge.prompt}</p>
          <div className="space-y-2.5">
            {challenge.options.map((option, optIdx) => {
              const isPicked = selectedOptionId === option.id;
              let toneClass =
                'border-slate-800 bg-[#0A0E17] text-[#C7CDD8] hover:border-slate-500 hover:text-[#F4F1EA]';
              if (isPicked && option.isBest) {
                toneClass = 'border-emerald-400/75 bg-emerald-500/12 text-[#F4F1EA]';
              } else if (isPicked && !option.isBest) {
                toneClass = 'border-amber-400/70 bg-amber-400/10 text-[#F4F1EA]';
              }

              return (
                <button
                  key={option.id}
                  type="button"
                  data-testid={`challenge-option-${optIdx}`}
                  aria-pressed={isPicked}
                  onClick={() => handleSelectOption(option.id, option.isBest)}
                  className={`w-full text-right rounded-xl border px-4 py-3.5 text-sm sm:text-base leading-relaxed transition-colors min-h-[48px] flex items-start justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${toneClass}`}
                >
                  <span>{option.label}</span>
                  {isPicked && option.isBest && (
                    <Check
                      className="h-5 w-5 mt-0.5 shrink-0 text-emerald-300"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Sara's tailored, respectful reply */}
        {selectedOption && (
          <div
            role="status"
            data-testid="challenge-feedback"
            className={`rounded-xl border px-4 py-4 sm:px-5 space-y-2.5 text-sm leading-relaxed ${
              selectedOption.isBest
                ? 'border-emerald-400/40 bg-emerald-500/8 text-emerald-50'
                : 'border-amber-400/40 bg-amber-400/8 text-amber-50'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5">
                {selectedOption.isBest ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                    <span className="text-emerald-300">پاسخ دقیق — سارا قانع شد</span>
                  </>
                ) : (
                  <>
                    <MessageCircle className="h-4 w-4 text-amber-300" aria-hidden="true" />
                    <span className="text-amber-300">پاسخ سارا — یک نگاه دوباره بیندازیم</span>
                  </>
                )}
              </span>

              {!selectedOption.isBest && (
                <button
                  type="button"
                  data-testid="challenge-try-again"
                  onClick={handleTryAgain}
                  className="inline-flex items-center gap-1 text-xs font-medium text-amber-200 hover:text-amber-100 underline-offset-4 hover:underline min-h-[36px] px-1"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>انتخاب گزینهٔ دیگر</span>
                </button>
              )}
            </div>

            <p className="text-[#F4F1EA]">{selectedOption.saraReply}</p>

            {selectedOption.isBest && (
              <p className="border-t border-emerald-400/20 pt-2.5 text-xs sm:text-sm text-emerald-200">
                نکتهٔ کلیدی: {challenge.takeaway}
              </p>
            )}
          </div>
        )}

        {/* Between-question controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/70 pt-4">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => setIndex(currentIndex - 1)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0A0E17] px-3.5 py-2 text-xs sm:text-sm font-medium text-[#C7CDD8] hover:border-slate-600 hover:text-[#F4F1EA] disabled:opacity-40 disabled:cursor-not-allowed transition-colors min-h-[44px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
            <span>پرسش قبلی</span>
          </button>

          {!isLast ? (
            <button
              type="button"
              data-testid="challenge-next-question"
              onClick={() => setIndex(currentIndex + 1)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold transition-colors min-h-[44px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                selectedOption?.isBest
                  ? 'bg-sky-400 text-slate-950 hover:bg-sky-300'
                  : 'border border-slate-700 bg-[#0A0E17] text-[#F4F1EA] hover:border-slate-500'
              }`}
            >
              <span>پرسش بعدی</span>
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <SceneContinue
              label={sceneMeta.continueLabel ?? 'مشاهدهٔ نتیجه‌گیری نهایی'}
              onContinue={() => {
                markCompleted();
                goNext();
              }}
            />
          )}
        </div>
      </section>

      {!isLast && (
        <div className="flex items-center justify-between gap-3 text-xs text-[#939CAD]">
          <span className="tabular-nums">
            {formatFaNumber(resolvedIds.length)} از {formatFaNumber(total)} گفت‌وگو به جمع‌بندی رسیده است.
          </span>
          <button
            type="button"
            onClick={() => {
              markCompleted();
              goNext();
            }}
            className="text-sky-300 hover:text-sky-200 underline-offset-4 hover:underline min-h-[40px] px-1 whitespace-nowrap"
          >
            رفتن مستقیم به نتیجه‌گیری نهایی
          </button>
        </div>
      )}
    </div>
  );
};

export default LabChallengeScene;
