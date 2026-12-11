import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Circle,
  RotateCcw,
  Sparkles,
} from 'lucide-react';

/* -------------------------------------------------------------------------- */
/* 1. Choice / Prediction Selector (Non-color + semantic indicators)          */
/* -------------------------------------------------------------------------- */

export type ChoiceState = 'neutral' | 'selected' | 'correct' | 'incorrect';

export interface ChoiceOption<T extends string> {
  id: T;
  label: string;
  hint?: string;
  state?: ChoiceState;
}

interface ChoiceGroupProps<T extends string> {
  label: string;
  options: readonly ChoiceOption<T>[];
  selectedId: T | null;
  onSelect: (id: T) => void;
  columns?: 1 | 2 | 3;
}

export function ChoiceGroup<T extends string>({
  label,
  options,
  selectedId,
  onSelect,
  columns = 3,
}: ChoiceGroupProps<T>) {
  const gridCols =
    columns === 1
      ? 'grid-cols-1'
      : columns === 2
      ? 'grid-cols-1 sm:grid-cols-2'
      : 'grid-cols-1 sm:grid-cols-3';

  return (
    <div role="group" aria-label={label} className={`grid ${gridCols} gap-2.5`}>
      {options.map((opt) => {
        const isSelected = selectedId === opt.id;
        const resolvedState: ChoiceState =
          opt.state ?? (isSelected ? 'selected' : 'neutral');

        const stateStyle =
          resolvedState === 'correct'
            ? 'border-emerald-400/75 bg-emerald-500/12 text-[#F4F1EA]'
            : resolvedState === 'incorrect'
            ? 'border-rose-400/70 bg-rose-500/12 text-[#F4F1EA]'
            : resolvedState === 'selected'
            ? 'border-sky-400/80 bg-sky-500/12 text-[#F4F1EA]'
            : 'border-slate-800 bg-[#111726]/80 text-[#C7CDD8] hover:border-slate-600 hover:text-[#F4F1EA]';

        const markerStyle =
          resolvedState === 'correct'
            ? 'border-emerald-400 bg-emerald-400 text-slate-950'
            : resolvedState === 'incorrect'
            ? 'border-rose-400 bg-rose-400 text-slate-950'
            : resolvedState === 'selected'
            ? 'border-sky-400 bg-sky-400 text-slate-950'
            : 'border-slate-600 text-transparent';

        return (
          <button
            key={opt.id}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onSelect(opt.id)}
            className={`group text-right rounded-xl border px-4 py-3.5 transition-colors min-h-[52px] flex items-start gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${stateStyle}`}
          >
            <span
              aria-hidden="true"
              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${markerStyle}`}
            >
              {resolvedState === 'correct' || resolvedState === 'selected' ? (
                <Check className="h-3 w-3 stroke-[2.75]" />
              ) : resolvedState === 'incorrect' ? (
                <AlertCircle className="h-3 w-3 stroke-[2.5]" />
              ) : (
                <Circle className="h-2.5 w-2.5" />
              )}
            </span>
            <span className="space-y-0.5 min-w-0">
              <span className="block text-sm font-medium leading-snug">
                {opt.label}
              </span>
              {opt.hint && (
                <span className="block text-xs text-[#939CAD] leading-snug">
                  {opt.hint}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Press-and-Hold OR Tap Experiment Trigger (Keyboard & Mobile Friendly)   */
/* -------------------------------------------------------------------------- */

interface PressHoldOrTapButtonProps {
  label: string;
  holdingLabel?: string;
  holdDurationMs?: number;
  reducedMotion?: boolean;
  onTrigger: () => void;
  disabled?: boolean;
}

export const PressHoldOrTapButton: React.FC<PressHoldOrTapButtonProps> = ({
  label,
  holdingLabel = 'ادامه دهید...',
  holdDurationMs = 550,
  reducedMotion = false,
  onTrigger,
  disabled = false,
}) => {
  const [progress, setProgress] = useState(0);
  const [isHolding, setIsHolding] = useState(false);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);
  const completedHoldRef = useRef<boolean>(false);

  const cancelHold = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setIsHolding(false);
    setProgress(0);
  }, []);

  useEffect(() => () => cancelHold(), [cancelHold]);

  const startHold = () => {
    if (disabled || reducedMotion) return;
    completedHoldRef.current = false;
    setIsHolding(true);
    startRef.current = performance.now();

    const step = (now: number) => {
      const elapsed = now - startRef.current;
      const pct = Math.min(100, (elapsed / holdDurationMs) * 100);
      setProgress(pct);
      if (pct >= 100) {
        completedHoldRef.current = true;
        cancelHold();
        onTrigger();
      } else {
        rafRef.current = window.requestAnimationFrame(step);
      }
    };

    rafRef.current = window.requestAnimationFrame(step);
  };

  return (
    <button
      type="button"
      disabled={disabled}
      onPointerDown={startHold}
      onPointerUp={cancelHold}
      onPointerCancel={cancelHold}
      onPointerLeave={cancelHold}
      onClick={() => {
        if (completedHoldRef.current) {
          completedHoldRef.current = false;
          return;
        }
        onTrigger();
      }}
      className="relative overflow-hidden inline-flex items-center justify-center gap-2 rounded-xl border border-sky-400/50 bg-[#111726] px-5 py-3 text-sm font-medium text-[#F4F1EA] hover:border-sky-400 transition-colors min-h-[46px] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-0 right-0 bg-sky-400/20 transition-[width] duration-75"
        style={{ width: `${progress}%` }}
      />
      <span className="relative z-10">{isHolding ? holdingLabel : label}</span>
    </button>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. Repeat / Reset Experiment Trigger                                       */
/* -------------------------------------------------------------------------- */

interface RepeatActionButtonProps {
  label?: string;
  onClick: () => void;
  disabled?: boolean;
}

export const RepeatActionButton: React.FC<RepeatActionButtonProps> = ({
  label = 'تکرار آزمایش',
  onClick,
  disabled = false,
}) => (
  <button
    type="button"
    disabled={disabled}
    onClick={onClick}
    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#111726] px-3.5 py-2 text-xs sm:text-sm font-medium text-[#C7CDD8] hover:border-slate-600 hover:text-[#F4F1EA] transition-colors min-h-[44px] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
  >
    <RotateCcw className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
    <span>{label}</span>
  </button>
);

/* -------------------------------------------------------------------------- */
/* 4. Discovery / Result Highlight                                            */
/* -------------------------------------------------------------------------- */

export type DiscoveryTone = 'active' | 'discovery' | 'correct' | 'caution';

interface DiscoveryHighlightProps {
  tone?: DiscoveryTone;
  title: string;
  children: React.ReactNode;
  testId?: string;
}

export const DiscoveryHighlight: React.FC<DiscoveryHighlightProps> = ({
  tone = 'active',
  title,
  children,
  testId,
}) => {
  const toneStyles: Record<
    DiscoveryTone,
    { border: string; titleColor: string; Icon: typeof Sparkles }
  > = {
    active: {
      border: 'border-sky-400/35 bg-sky-500/8',
      titleColor: 'text-sky-300',
      Icon: Sparkles,
    },
    discovery: {
      border: 'border-amber-400/40 bg-amber-400/8',
      titleColor: 'text-amber-300',
      Icon: Sparkles,
    },
    correct: {
      border: 'border-emerald-400/40 bg-emerald-500/8',
      titleColor: 'text-emerald-300',
      Icon: Check,
    },
    caution: {
      border: 'border-rose-400/40 bg-rose-500/8',
      titleColor: 'text-rose-300',
      Icon: AlertCircle,
    },
  };

  const { border, titleColor, Icon } = toneStyles[tone];

  return (
    <div
      data-testid={testId}
      className={`rounded-xl border px-4 py-3.5 sm:px-5 sm:py-4 space-y-1.5 ${border}`}
    >
      <div className={`flex items-center gap-2 text-sm font-semibold ${titleColor}`}>
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{title}</span>
      </div>
      <div className="type-result">{children}</div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. Visual Comparison Bars                                                  */
/* -------------------------------------------------------------------------- */

export interface ComparisonRow {
  id: string;
  label: string;
  valueLabel: string;
  percent: number;
  tone?: 'active' | 'discovery' | 'correct' | 'muted';
}

interface VisualComparisonProps {
  title?: string;
  rows: readonly ComparisonRow[];
}

export const VisualComparison: React.FC<VisualComparisonProps> = ({
  title,
  rows,
}) => {
  const toneBar = (tone: ComparisonRow['tone']) => {
    switch (tone) {
      case 'discovery':
        return 'bg-amber-400';
      case 'correct':
        return 'bg-emerald-400';
      case 'muted':
        return 'bg-slate-600';
      case 'active':
      default:
        return 'bg-sky-400';
    }
  };

  return (
    <div className="space-y-3" aria-label={title}>
      {title && <p className="text-xs font-medium text-[#939CAD]">{title}</p>}
      <div className="space-y-2.5">
        {rows.map((row) => {
          const clamped = Math.max(0, Math.min(100, row.percent));
          return (
            <div key={row.id} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                <span className="text-[#C7CDD8]">{row.label}</span>
                <span className="type-mono-num text-[#F4F1EA] font-medium">
                  {row.valueLabel}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[#070A12] border border-slate-800/80 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${toneBar(
                    row.tone
                  )}`}
                  style={{ width: `${clamped}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 6. Inline Pattern Highlighter (LTR Isolated Digit Stream)                  */
/* -------------------------------------------------------------------------- */

interface PatternHighlighterProps {
  digits: string;
  pattern: string;
  reducedMotion?: boolean;
  prefixEllipsis?: boolean;
  suffixEllipsis?: boolean;
}

export const PatternHighlighter: React.FC<PatternHighlighterProps> = ({
  digits,
  pattern,
  reducedMotion = false,
  prefixEllipsis = true,
  suffixEllipsis = true,
}) => {
  const matchAt = pattern ? digits.indexOf(pattern) : -1;

  return (
    <div
      dir="ltr"
      className="flex items-center justify-center gap-0.5 sm:gap-1 py-3.5 px-3 rounded-xl stage-well font-mono text-sm sm:text-xl tracking-wider overflow-hidden select-none"
      aria-label={`دنباله ارقام ${digits}`}
    >
      {prefixEllipsis && (
        <span className="text-slate-600 text-xs sm:text-sm mr-1 shrink-0" aria-hidden="true">
          ...
        </span>
      )}
      {digits.split('').map((digit, idx) => {
        const isHighlighted =
          matchAt !== -1 && idx >= matchAt && idx < matchAt + pattern.length;
        return (
          <span
            key={idx}
            className={`inline-flex items-center justify-center w-3.5 sm:w-6 h-7 sm:h-9 rounded transition-colors shrink-0 ${
              isHighlighted
                ? `bg-amber-400 text-slate-950 font-bold ${
                    reducedMotion ? '' : 'animate-digit-pop'
                  }`
                : 'text-[#C7CDD8]'
            }`}
          >
            {digit}
          </span>
        );
      })}
      {suffixEllipsis && (
        <span className="text-slate-600 text-xs sm:text-sm ml-1 shrink-0" aria-hidden="true">
          ...
        </span>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 7. Contextual Scene Continuation CTA                                       */
/* -------------------------------------------------------------------------- */

interface SceneContinueProps {
  label: string;
  promptText?: React.ReactNode;
  variant?: 'primary' | 'subtle';
  onContinue: () => void;
}

export const SceneContinue: React.FC<SceneContinueProps> = ({
  label,
  promptText,
  variant = 'primary',
  onContinue,
}) => (
  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-800/70 pt-5">
    {promptText ? (
      <div className="type-result text-[#C7CDD8]">{promptText}</div>
    ) : (
      <div />
    )}
    <button
      type="button"
      onClick={onContinue}
      className={`shrink-0 inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-colors min-h-[46px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
        variant === 'primary'
          ? 'bg-sky-400 text-slate-950 hover:bg-sky-300'
          : 'border border-slate-700 bg-[#111726] text-[#F4F1EA] hover:border-slate-500'
      }`}
    >
      <span>{label}</span>
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
    </button>
  </div>
);

/* -------------------------------------------------------------------------- */
/* 8. Responsive Split Visual + Narrative Layout                              */
/* -------------------------------------------------------------------------- */

interface SceneSplitLayoutProps {
  narrative: React.ReactNode;
  visual: React.ReactNode;
  proportion?: 'balanced' | 'visual-wide';
  visualFirstOnMobile?: boolean;
}

export const SceneSplitLayout: React.FC<SceneSplitLayoutProps> = ({
  narrative,
  visual,
  proportion = 'balanced',
  visualFirstOnMobile = false,
}) => {
  const narrativeCol = proportion === 'visual-wide' ? 'lg:col-span-5' : 'lg:col-span-6';
  const visualCol = proportion === 'visual-wide' ? 'lg:col-span-7' : 'lg:col-span-6';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
      <div
        className={`${narrativeCol} space-y-5 ${
          visualFirstOnMobile ? 'order-2 lg:order-2' : ''
        }`.trim()}
      >
        {narrative}
      </div>
      <div
        className={`${visualCol} ${
          visualFirstOnMobile ? 'order-1 lg:order-1' : ''
        }`.trim()}
      >
        {visual}
      </div>
    </div>
  );
};
