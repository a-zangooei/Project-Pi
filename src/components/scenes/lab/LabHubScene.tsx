import React, { useCallback, useEffect, useRef } from 'react';
import { ArrowRight, CheckCircle2, ChevronLeft } from 'lucide-react';
import type { SceneComponentProps } from '../../../experience/types';
import {
  canMarkLabHubCompleted,
  FINAL_LAB_EXPERIMENTS,
  type FinalLabSessionSnapshots,
  type LabExperimentId,
} from '../../../lib/finalLab';
import { formatFaNumber } from '../../../lib/persianFormat';
import { NarrativePrompt, SceneContinue } from '../../stage';
import { PiSearchExperiment } from './PiSearchExperiment';
import { RarePatternExperiment } from './RarePatternExperiment';
import { SequenceBuilderExperiment } from './SequenceBuilderExperiment';
import { TextToPiExperiment } from './TextToPiExperiment';

export interface LabHubSceneState {
  activeExperiment: LabExperimentId | null;
  visitedExperiments: LabExperimentId[];
  explicitCompleted?: boolean;
  snapshots: FinalLabSessionSnapshots;
}

const LabHubScene: React.FC<SceneComponentProps<LabHubSceneState>> = ({
  sceneMeta,
  experiment,
  sceneState,
  setSceneState,
  isCompleted,
  markCompleted,
  goNext,
  reducedMotion,
}) => {
  const activeExperiment = sceneState?.activeExperiment ?? null;
  const visitedExperiments = sceneState?.visitedExperiments ?? [];
  const explicitCompleted = sceneState?.explicitCompleted ?? false;
  const activeTopRef = useRef<HTMLDivElement | null>(null);

  const completionEligible = canMarkLabHubCompleted(visitedExperiments, explicitCompleted);

  useEffect(() => {
    if (completionEligible && !isCompleted) {
      markCompleted();
    }
  }, [completionEligible, isCompleted, markCompleted]);

  const openExperiment = (id: LabExperimentId) => {
    setSceneState((prev) => {
      const prevVisited = prev?.visitedExperiments ?? [];
      const nextVisited = prevVisited.includes(id) ? prevVisited : [...prevVisited, id];
      return {
        activeExperiment: id,
        visitedExperiments: nextVisited,
        explicitCompleted: prev?.explicitCompleted ?? false,
        snapshots: prev?.snapshots ?? {},
      };
    });
    window.requestAnimationFrame(() => {
      activeTopRef.current?.focus();
    });
  };

  const closeExperiment = () => {
    setSceneState((prev) => ({
      activeExperiment: null,
      visitedExperiments: prev?.visitedExperiments ?? [],
      explicitCompleted: prev?.explicitCompleted ?? false,
      snapshots: prev?.snapshots ?? {},
    }));
  };

  const handleExplicitComplete = () => {
    setSceneState((prev) => ({
      activeExperiment: prev?.activeExperiment ?? null,
      visitedExperiments: prev?.visitedExperiments ?? [],
      explicitCompleted: true,
      snapshots: prev?.snapshots ?? {},
    }));
    markCompleted();
  };

  const setSceneStateRef = useRef(setSceneState);
  setSceneStateRef.current = setSceneState;

  const recordSnapshot = useCallback(
    <K extends keyof FinalLabSessionSnapshots>(
      expId: LabExperimentId,
      key: K,
      snapshot: NonNullable<FinalLabSessionSnapshots[K]>
    ) => {
      setSceneStateRef.current((prev) => {
        const existing = prev?.snapshots?.[key];
        if (existing && JSON.stringify(existing) === JSON.stringify(snapshot)) {
          return (
            prev ?? {
              activeExperiment: expId,
              visitedExperiments: [expId],
              snapshots: { [key]: snapshot },
            }
          );
        }
        return {
          activeExperiment: prev?.activeExperiment ?? expId,
          visitedExperiments: prev?.visitedExperiments ?? [expId],
          explicitCompleted: prev?.explicitCompleted ?? false,
          snapshots: { ...(prev?.snapshots ?? {}), [key]: snapshot },
        };
      });
    },
    []
  );

  const recordSequenceBuilder = useCallback(
    (snapshot: NonNullable<FinalLabSessionSnapshots['sequenceBuilder']>) =>
      recordSnapshot('sequence-builder', 'sequenceBuilder', snapshot),
    [recordSnapshot]
  );

  const recordRarePattern = useCallback(
    (snapshot: NonNullable<FinalLabSessionSnapshots['rarePattern']>) =>
      recordSnapshot('rare-pattern', 'rarePattern', snapshot),
    [recordSnapshot]
  );

  const recordPiSearch = useCallback(
    (snapshot: NonNullable<FinalLabSessionSnapshots['piSearch']>) =>
      recordSnapshot('pi-search', 'piSearch', snapshot),
    [recordSnapshot]
  );

  const recordTextToPi = useCallback(
    (snapshot: NonNullable<FinalLabSessionSnapshots['textToPi']>) =>
      recordSnapshot('text-to-pi', 'textToPi', snapshot),
    [recordSnapshot]
  );

  const activeDescriptor = activeExperiment
    ? FINAL_LAB_EXPERIMENTS.find((item) => item.id === activeExperiment)
    : undefined;

  // Dedicated, focused workspace for the single selected experiment
  if (activeExperiment && activeDescriptor) {
    return (
      <div
        ref={activeTopRef}
        tabIndex={-1}
        data-testid="scene-lab-hub-active"
        className="space-y-5 focus:outline-none"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            data-testid="lab-back-to-hub"
            onClick={closeExperiment}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-800 bg-[#111726] px-3.5 py-2 text-xs sm:text-sm font-medium text-[#C7CDD8] hover:border-slate-600 hover:text-[#F4F1EA] transition-colors min-h-[44px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <ArrowRight className="h-4 w-4 text-sky-400" aria-hidden="true" />
            <span>بازگشت به فهرست آزمایشگاه</span>
          </button>

          <span className="text-xs text-[#939CAD] tabular-nums">
            آزمایش {activeDescriptor.orderFa} از ۴ · {activeDescriptor.scopeLabel}
          </span>
        </div>

        {activeExperiment === 'sequence-builder' && (
          <SequenceBuilderExperiment
            seed={experiment.seed}
            reducedMotion={reducedMotion}
            onSnapshot={recordSequenceBuilder}
          />
        )}

        {activeExperiment === 'rare-pattern' && (
          <RarePatternExperiment
            seed={experiment.seed}
            onSnapshot={recordRarePattern}
          />
        )}

        {activeExperiment === 'pi-search' && (
          <PiSearchExperiment
            initialScope={experiment.piSearchScope}
            reducedMotion={reducedMotion}
            onSnapshot={recordPiSearch}
          />
        )}

        {activeExperiment === 'text-to-pi' && (
          <TextToPiExperiment
            seed={experiment.seed}
            reducedMotion={reducedMotion}
            onSnapshot={recordTextToPi}
          />
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={closeExperiment}
            className="text-xs sm:text-sm font-medium text-[#C7CDD8] hover:text-[#F4F1EA] underline-offset-4 hover:underline min-h-[44px] px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded"
          >
            انتخاب یک آزمایش دیگر ({formatFaNumber(visitedExperiments.length)} از ۴ بررسی شده)
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            {!completionEligible && (
              <button
                type="button"
                data-testid="lab-explicit-complete-btn"
                onClick={handleExplicitComplete}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/50 bg-emerald-500/12 px-4 py-2.5 text-xs sm:text-sm font-medium text-emerald-200 hover:bg-emerald-500/20 min-h-[44px]"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>تکمیل این بخش</span>
              </button>
            )}
            <SceneContinue
              label={sceneMeta.continueLabel ?? 'مرحلهٔ بعد: مقایسهٔ آزمایش‌ها'}
              onContinue={() => goNext()}
            />
          </div>
        </div>
      </div>
    );
  }

  // Calm launcher view — learner chooses one experiment at a time
  return (
    <div data-testid="scene-lab-hub" className="space-y-8">
      <NarrativePrompt
        eyebrow="بخش ۸ · آزمایشگاه نهایی"
        title="خودت امتحان کن"
        lead="یکی از چهار آزمایش زیر را انتخاب کن تا در فضایی خلوت و جداگانه آن را بررسی کنی. هر زمان بخواهی می‌توانی برگردی و آزمایش بعدی را باز کنی."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch">
        {FINAL_LAB_EXPERIMENTS.map((item) => {
          const visited = visitedExperiments.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              data-testid={`lab-card-${item.id}`}
              onClick={() => openExperiment(item.id)}
              className="group flex flex-col justify-between text-right rounded-2xl border border-slate-800/85 bg-[#111726]/75 p-5 sm:p-6 gap-5 transition-colors hover:border-sky-400/65 hover:bg-[#141C2E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <div className="space-y-2.5">
                <div className="text-xs text-[#939CAD] tabular-nums">
                  <span>آزمایش {item.orderFa}</span>
                  <span aria-hidden="true" className="mx-1.5 text-slate-600">
                    ·
                  </span>
                  <span>{item.scopeLabel}</span>
                  {visited && (
                    <>
                      <span aria-hidden="true" className="mx-1.5 text-slate-600">
                        ·
                      </span>
                      <span className="text-emerald-300">بازدید شد</span>
                    </>
                  )}
                </div>

                <h2 className="text-lg sm:text-xl font-bold text-[#F4F1EA] group-hover:text-sky-200 transition-colors">
                  {item.title}
                </h2>

                <p className="text-sm text-[#C7CDD8] leading-relaxed">{item.summary}</p>
              </div>

              <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-sky-300 group-hover:text-sky-200 whitespace-nowrap">
                <span>{item.ctaLabel}</span>
                <ChevronLeft
                  className="h-4 w-4 transition-transform group-hover:-translate-x-0.5"
                  aria-hidden="true"
                />
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/70 pt-5">
        <div className="space-y-1">
          <p data-testid="lab-hub-progress" className="text-xs sm:text-sm font-medium text-[#F4F1EA] tabular-nums">
            پیشرفت بخش آزمایشگاه:{' '}
            <strong className={completionEligible ? 'text-emerald-300' : 'text-sky-300'}>
              {formatFaNumber(visitedExperiments.length)} از ۴ آزمایش بررسی شده
            </strong>
            {completionEligible && ' · تکمیل شد'}
          </p>
          <p className="text-xs text-[#939CAD]">
            برای تکمیل خودکار، هر ۴ آزمایش را بررسی کن یا دکمهٔ «تکمیل این بخش» را بزن.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!completionEligible && (
            <button
              type="button"
              data-testid="lab-explicit-complete-btn"
              onClick={handleExplicitComplete}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/50 bg-emerald-500/12 px-4 py-2.5 text-xs sm:text-sm font-medium text-emerald-200 hover:bg-emerald-500/20 min-h-[44px]"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>تکمیل این بخش</span>
            </button>
          )}
          <SceneContinue
            label={sceneMeta.continueLabel ?? 'ادامه: مقایسهٔ آزمایش‌ها'}
            onContinue={() => goNext()}
          />
        </div>
      </div>
    </div>
  );
};

export default LabHubScene;
