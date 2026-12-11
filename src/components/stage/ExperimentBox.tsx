import React from 'react';
import { AlertCircle, Check, Info, Sparkles } from 'lucide-react';
import {
  RepeatActionButton,
  SceneSplitLayout,
} from './InteractionPrimitives';
import {
  InstructionHint,
  OptionalDeepDive,
  ResultSummary,
} from './NarrativeBlock';

export type ExperimentResultTone =
  | 'neutral'
  | 'active'
  | 'discovery'
  | 'correct'
  | 'caution';

export interface ExperimentBoxProps {
  /** Short everyday title stating what the learner is trying to see */
  goal: React.ReactNode;
  /** Optional one-line guidance under the goal */
  prompt?: React.ReactNode;
  /** Primary visual area (dominant zone on desktop split layout and first on mobile) */
  visual: React.ReactNode;
  /** Simple, clearly labeled interactive controls */
  controls?: React.ReactNode;
  /** Immediate reaction / readout reflecting the current state */
  result?: React.ReactNode;
  /** Dual-coded semantic tone (icon + subtle tint) for the immediate readout */
  resultTone?: ExperimentResultTone;
  /** Resets or replays the experiment with a friendly button */
  onReset?: () => void;
  /** Label for the replay button (default: 'دوباره امتحان کن') */
  resetLabel?: string;
  resetDisabled?: boolean;
  /** Short 1-2 sentence everyday takeaway shown calmly beneath the experiment */
  takeaway?: React.ReactNode;
  /** Label for the collapsed deeper note (default: 'بیشتر بدانیم') */
  deepDiveLabel?: string;
  /** Optional deeper math or scientific note (collapsed by default) */
  deepDive?: React.ReactNode;
  /** Stacked column (default) or desktop two-zone layout favoring the visual */
  layout?: 'stacked' | 'split';
  testId?: string;
}

const RESULT_TONE_META: Record<
  ExperimentResultTone,
  { container: string; iconColor: string; Icon: typeof Info }
> = {
  neutral: {
    container: 'border-slate-800/80 bg-[#070A12]/70',
    iconColor: 'text-[#939CAD]',
    Icon: Info,
  },
  active: {
    container: 'border-sky-400/30 bg-sky-500/8',
    iconColor: 'text-sky-300',
    Icon: Sparkles,
  },
  discovery: {
    container: 'border-amber-400/35 bg-amber-400/8',
    iconColor: 'text-amber-300',
    Icon: Sparkles,
  },
  correct: {
    container: 'border-emerald-400/35 bg-emerald-500/8',
    iconColor: 'text-emerald-300',
    Icon: Check,
  },
  caution: {
    container: 'border-rose-400/35 bg-rose-500/8',
    iconColor: 'text-rose-300',
    Icon: AlertCircle,
  },
};

/**
 * Calm, single-elevation container defining the standard 5-part contract for
 * standalone interactive experiments:
 * goal -> primary visual -> simple controls -> instant result + replay
 * -> short takeaway + optional collapsed "بیشتر بدانیم".
 */
export const ExperimentBox: React.FC<ExperimentBoxProps> = ({
  goal,
  prompt,
  visual,
  controls,
  result,
  resultTone = 'neutral',
  onReset,
  resetLabel = 'دوباره امتحان کن',
  resetDisabled = false,
  takeaway,
  deepDiveLabel = 'بیشتر بدانیم',
  deepDive,
  layout = 'stacked',
  testId,
}) => {
  const toneMeta = RESULT_TONE_META[resultTone];
  const ToneIcon = toneMeta.Icon;

  const controlsAndResult = (
    <div className="space-y-4">
      {controls && <div className="space-y-3">{controls}</div>}

      {(result !== undefined && result !== null) || onReset ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {result !== undefined && result !== null ? (
            <div
              role="status"
              aria-live="polite"
              className={`flex-1 flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 ${toneMeta.container}`}
            >
              <ToneIcon
                className={`h-4 w-4 mt-1 shrink-0 ${toneMeta.iconColor}`}
                aria-hidden="true"
              />
              <ResultSummary className="min-w-0">{result}</ResultSummary>
            </div>
          ) : (
            <div />
          )}

          {onReset && (
            <div className="shrink-0">
              <RepeatActionButton
                label={resetLabel}
                onClick={onReset}
                disabled={resetDisabled}
              />
            </div>
          )}
        </div>
      ) : null}
    </div>
  );

  return (
    <div
      data-testid={testId}
      className="rounded-2xl border border-slate-800/85 bg-[#111726]/70 p-4 sm:p-6 space-y-5"
    >
      {/* 1. Short goal & optional one-line hint */}
      <div className="space-y-1">
        <h3 className="text-base sm:text-lg font-semibold text-[#F4F1EA] leading-snug text-balance">
          {goal}
        </h3>
        {prompt && <InstructionHint>{prompt}</InstructionHint>}
      </div>

      {/* 2–4. Visual stage + simple controls + immediate readout */}
      {layout === 'split' ? (
        <SceneSplitLayout
          proportion="visual-wide"
          visualFirstOnMobile
          visual={<div className="w-full">{visual}</div>}
          narrative={controlsAndResult}
        />
      ) : (
        <div className="space-y-5">
          <div className="w-full">{visual}</div>
          {(controls || result !== undefined || onReset) && controlsAndResult}
        </div>
      )}

      {/* 5. Short takeaway + optional collapsed deep dive */}
      {takeaway && (
        <p className="border-t border-slate-800/70 pt-3.5 text-sm text-[#C7CDD8] leading-relaxed">
          {takeaway}
        </p>
      )}

      {deepDive && (
        <OptionalDeepDive label={deepDiveLabel}>{deepDive}</OptionalDeepDive>
      )}
    </div>
  );
};
