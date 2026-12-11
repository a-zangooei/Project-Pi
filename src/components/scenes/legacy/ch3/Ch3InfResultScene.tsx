import React, { useMemo } from 'react';
import { Check, X } from 'lucide-react';
import type { SceneComponentProps } from '../../../../experience/types';
import { buildIndependentTrialsCurve } from '../../../../lib/coinToss';
import {
  computeIndependentTrialMetrics,
  formatStrictNonZeroMissFa,
  formatStrictSubCertainHitFa,
  getInfinityEventPreset,
} from '../../../../lib/infinityLab';
import { formatFaNumber } from '../../../../lib/persianFormat';
import {
  InstructionHint,
  NarrativeText,
  OptionalDeepDive,
  SceneTitle,
} from '../../../stage/NarrativeBlock';
import { ProgressiveReveal } from '../../../stage/ProgressiveReveal';
import { SceneContinue } from '../../../stage/InteractionPrimitives';

interface Ch3ResultState {
  selectedTrials: number | null;
  exploredCount: number;
}

const Ch3InfResultScene: React.FC<SceneComponentProps<Ch3ResultState>> = ({
  sceneMeta,
  experiment,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
  reducedMotion,
}) => {
  const preset = getInfinityEventPreset(experiment.infinityEventId);
  const counts = preset.comparisonCounts;
  const defaultTrials = counts[2] ?? preset.denominator;
  const selectedTrials =
    sceneState?.selectedTrials && counts.includes(sceneState.selectedTrials)
      ? sceneState.selectedTrials
      : defaultTrials;
  const exploredCount = sceneState?.exploredCount ?? 0;

  const activeMetrics = useMemo(
    () => computeIndependentTrialMetrics(preset.probability, selectedTrials),
    [preset.probability, selectedTrials]
  );
  const activeMiss = useMemo(
    () => formatStrictNonZeroMissFa(activeMetrics),
    [activeMetrics]
  );

  const rows = useMemo(
    () =>
      counts.map((n) => {
        const m = computeIndependentTrialMetrics(preset.probability, n);
        return {
          trials: n,
          metrics: m,
          hitLabel: formatStrictSubCertainHitFa(m, 1),
          missLabel: formatStrictNonZeroMissFa(m).faLabel,
        };
      }),
    [counts, preset.probability]
  );

  const maxCurveTrials = counts[counts.length - 1] ?? preset.denominator * 4;
  const curvePoints = useMemo(
    () => buildIndependentTrialsCurve(preset.probability, maxCurveTrials, 48),
    [preset.probability, maxCurveTrials]
  );

  const handleSelectTrials = (n: number) => {
    markCompleted();
    setSceneState({
      selectedTrials: n,
      exploredCount: exploredCount + (n !== selectedTrials ? 1 : 0),
    });
  };

  const hitPercentWidth = Math.max(1.5, Math.min(98.5, activeMetrics.probAtLeastOnce * 100));
  const isAtDenominator = selectedTrials === preset.denominator;

  // Compact responsive SVG dimensions for optional deep dive curve
  const svgW = 460;
  const svgH = 180;
  const padL = 42;
  const padR = 16;
  const padT = 16;
  const padB = 30;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const toX = (n: number) => padL + ((n - 1) / Math.max(1, maxCurveTrials - 1)) * plotW;
  const toY = (p: number) => padT + (1 - p) * plotH;
  const pathD = curvePoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${toX(pt.trials).toFixed(1)} ${toY(pt.probability).toFixed(1)}`)
    .join(' ');
  const activeX = toX(selectedTrials);
  const activeY = toY(activeMetrics.probAtLeastOnce);

  return (
    <article className="space-y-6">
      <header className="space-y-2.5">
        <SceneTitle eyebrow="مقایسه شانسِ دیدن و ندیدن">
          نتیجه غافلگیرکننده تکرار
        </SceneTitle>
        <NarrativeText>
          برای رویداد <strong className="text-amber-300">{preset.ratioLabelFa}</strong> ({preset.shortLabel})، تعداد تلاش‌های مستقل را جابه‌جا کن و ببین کفهٔ «دست‌کم یک بار دیدن» چقدر سریع بالا می‌آید — و چقدر آرام به سقف نزدیک می‌شود.
        </NarrativeText>
      </header>

      {/* Main split probability comparison stage */}
      <section
        aria-label="مقایسه احتمال رخداد در تعداد تلاش‌های متفاوت"
        className="rounded-2xl stage-well p-4 sm:p-6 space-y-6"
      >
        {/* Count switcher */}
        <div className="space-y-2">
          <InstructionHint>یک تعداد تلاشِ مستقل انتخاب کن:</InstructionHint>
          <div role="group" aria-label="تعداد تلاش‌های مستقل" className="flex flex-wrap gap-2">
            {counts.map((n) => {
              const active = n === selectedTrials;
              return (
                <button
                  key={n}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSelectTrials(n)}
                  className={`rounded-xl px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap min-h-[44px] tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                    active
                      ? 'bg-sky-400 text-slate-950 font-semibold'
                      : 'border border-slate-800 bg-[#111726] text-[#C7CDD8] hover:border-slate-600 hover:text-[#F4F1EA]'
                  }`}
                >
                  {formatFaNumber(n)} تلاش
                </button>
              );
            })}
          </div>
        </div>

        {/* Hero animated split bar */}
        <div className="space-y-3" data-testid="ch3-split-bar">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-0.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300">
                <Check className="h-3.5 w-3.5 stroke-[2.75]" aria-hidden="true" />
                <span>دست‌کم یک بار رخ می‌دهد</span>
              </span>
              <p
                data-testid="ch3-hit-percent"
                className="text-2xl sm:text-3xl font-bold text-emerald-300 tabular-nums"
              >
                {formatStrictSubCertainHitFa(activeMetrics, 1)}
              </p>
            </div>
            <div className="space-y-0.5 text-left">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C7CDD8]">
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>در هیچ‌کدام رخ نمی‌دهد</span>
              </span>
              <p
                data-testid="ch3-miss-percent"
                className="text-xl sm:text-2xl font-semibold text-[#C7CDD8] tabular-nums"
              >
                {activeMiss.faLabel}
              </p>
            </div>
          </div>

          <div
            dir="rtl"
            className="h-9 w-full rounded-xl bg-[#111726] border border-slate-800 overflow-hidden flex"
            role="img"
            aria-label={`در ${formatFaNumber(selectedTrials)} تلاش مستقل، احتمال دست‌کم یک بار رخ دادن ${formatStrictSubCertainHitFa(activeMetrics, 1)} و احتمال رخ ندادن ${activeMiss.faLabel} است.`}
          >
            <div
              className={`h-full bg-emerald-400 ${
                reducedMotion ? '' : 'transition-[width] duration-500 ease-out'
              }`}
              style={{ width: `${hitPercentWidth}%` }}
            />
            <div className="h-full flex-1 bg-slate-800/80" />
          </div>

          {isAtDenominator && (
            <p className="text-sm text-amber-200/95 leading-relaxed">
              نکته جالب دقیقاً همین‌جاست: با <strong className="tabular-nums">{formatFaNumber(preset.denominator)}</strong> تلاش برای یک اتفاقِ{' '}
              <strong>{preset.ratioLabelFa}</strong>، شانسِ دیدن هنوز به ۱۰۰٪ نمی‌رسد — حدود{' '}
              <strong className="tabular-nums">{activeMiss.faLabel}</strong> اوقات هیچ موفقیتی ثبت نمی‌شود!
            </p>
          )}
        </div>

        {/* All 5 counts side-by-side comparison ladder */}
        <div className="border-t border-slate-800/70 pt-4 space-y-1.5">
          <p className="text-xs text-[#939CAD] mb-2">مقایسه یک‌جای هر پنج تعداد (برای جابه‌جایی کلیک کن):</p>
          {rows.map((row) => {
            const isSelected = row.trials === selectedTrials;
            const barW = Math.max(1.5, Math.min(98.5, row.metrics.probAtLeastOnce * 100));
            return (
              <button
                key={row.trials}
                type="button"
                onClick={() => handleSelectTrials(row.trials)}
                className={`w-full grid grid-cols-[5.5rem_1fr_4.5rem] items-center gap-3 rounded-lg px-2.5 py-2 text-right transition-colors min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  isSelected
                    ? 'bg-[#111726] text-[#F4F1EA]'
                    : 'text-[#939CAD] hover:bg-[#111726]/50 hover:text-[#C7CDD8]'
                }`}
              >
                <span className="text-xs sm:text-sm font-medium tabular-nums">
                  {formatFaNumber(row.trials)} تلاش
                </span>
                <span className="h-2.5 w-full rounded-full bg-[#0A0E17] border border-slate-800/80 overflow-hidden block">
                  <span
                    className={`block h-full rounded-full ${
                      isSelected ? 'bg-emerald-400' : 'bg-sky-400/55'
                    } ${reducedMotion ? '' : 'transition-all duration-300'}`}
                    style={{ width: `${barW}%` }}
                  />
                </span>
                <span className="text-xs sm:text-sm font-semibold tabular-nums text-left text-[#F4F1EA]">
                  {row.hitLabel}
                </span>
              </button>
            );
          })}
        </div>

        {/* Two crisp scientific distinctions separated by hairline border (no nested card stack) */}
        <div className="border-t border-slate-800/70 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm leading-relaxed text-[#C7CDD8]">
          <div className="space-y-1">
            <h3 className="font-semibold text-[#F4F1EA]">
              میانگین دفعات ≠ احتمالِ «دست‌کم یک بار»
            </h3>
            <p>
              در <span className="tabular-nums text-[#F4F1EA] font-medium">{formatFaNumber(selectedTrials)}</span> تلاش، میانگین تعدادِ رخداد{' '}
              <strong className="text-sky-300 tabular-nums">
                {formatFaNumber(activeMetrics.expectedOccurrences, 2)} بار
              </strong>{' '}
              است، اما احتمالِ دست‌کم یک بار دیدن{' '}
              <strong className="text-emerald-300 tabular-nums">
                {formatStrictSubCertainHitFa(activeMetrics, 1)}
              </strong>
              ؛ چون بعضی نوبت‌ها ۲ یا ۳ بار می‌آید و بعضی نوبت‌ها صفر بار.
            </p>
          </div>
          <div className="space-y-1 sm:border-r sm:border-slate-800/70 sm:pr-4">
            <h3 className="font-semibold text-[#F4F1EA]">
              این عددها فقط برای تلاش‌های مستقل‌اند
            </h3>
            <p>
              اینجا هر تلاش کاملاً از قبلی جداست. یادت هست در معمای{' '}
              <span className="type-mono-num text-amber-300">111</span> و{' '}
              <span className="type-mono-num text-sky-300">123</span> پنجره‌های لغزان روی هم می‌افتادند؟ پنجره‌های هم‌پوشان را نباید مستقیم مستقل حساب کرد.
            </p>
          </div>
        </div>
      </section>

      <ProgressiveReveal show={exploredCount >= 1 || isAtDenominator} reducedMotion={reducedMotion}>
        <OptionalDeepDive label="توضیح ریاضیِ اختیاری: فرمول و منحنیِ دقیقِ تکرارهای مستقل">
          <p>
            اگر احتمالِ رخداد در یک تلاشِ مستقل برابر <span className="type-mono-num text-amber-300">p = {preset.ratioLabelLtr}</span> باشد، احتمالِ رخ ندادنش در یک تلاش{' '}
            <span className="type-mono-num">1 - p</span> است. چون <span className="type-mono-num">n</span> تلاش از هم مستقل‌اند، احتمالِ شکست در هر <span className="type-mono-num">n</span> تلاش می‌شود:
          </p>
          <p className="type-mono-num text-sky-300 text-xs sm:text-sm py-1">
            P(no hit) = (1 - p)^n &nbsp;&nbsp;|&nbsp;&nbsp; P(at least once) = 1 - (1 - p)^n
          </p>
          <p>
            و میانگینِ تعداد دفعاتِ رخداد (امید ریاضی) به شکل خطی برابر{' '}
            <span className="type-mono-num text-[#F4F1EA]">n × p</span> رشد می‌کند — به همین دلیل می‌تواند از ۱ هم بزرگ‌تر شود، در حالی که احتمال همیشه بین ۰ و ۱ می‌ماند.
          </p>

          <div dir="ltr" className="pt-2 overflow-x-auto flex justify-center sm:justify-start">
            <svg
              direction="ltr"
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full max-w-[460px] h-auto"
              role="img"
              aria-label={`منحنی احتمال دست‌کم یک بار رخداد از ۱ تا ${formatFaNumber(maxCurveTrials)} تلاش مستقل`}
            >
              {/* 100% dashed ceiling */}
              <line
                x1={padL}
                y1={toY(1)}
                x2={svgW - padR}
                y2={toY(1)}
                stroke="rgba(251,113,133,0.45)"
                strokeDasharray="4 4"
                strokeWidth="1"
              />
              <text x={padL - 6} y={toY(1) + 4} textAnchor="end" fill="#939CAD" fontSize="10">
                100%
              </text>
              {/* 50% guide */}
              <line
                x1={padL}
                y1={toY(0.5)}
                x2={svgW - padR}
                y2={toY(0.5)}
                stroke="rgba(148,163,184,0.18)"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <text x={padL - 6} y={toY(0.5) + 4} textAnchor="end" fill="#939CAD" fontSize="10">
                50%
              </text>
              {/* Baseline axes */}
              <line
                x1={padL}
                y1={toY(0)}
                x2={svgW - padR}
                y2={toY(0)}
                stroke="rgba(148,163,184,0.3)"
                strokeWidth="1"
              />
              <line
                x1={padL}
                y1={padT}
                x2={padL}
                y2={toY(0)}
                stroke="rgba(148,163,184,0.3)"
                strokeWidth="1"
              />
              <text x={padL} y={svgH - 8} textAnchor="middle" fill="#939CAD" fontSize="10">
                1
              </text>
              <text x={svgW - padR} y={svgH - 8} textAnchor="end" fill="#939CAD" fontSize="10">
                {maxCurveTrials}
              </text>
              {/* Curve */}
              <path
                d={pathD}
                fill="none"
                stroke="#34D399"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Active selected point */}
              <line
                x1={activeX}
                y1={activeY}
                x2={activeX}
                y2={toY(0)}
                stroke="rgba(56,189,248,0.45)"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <circle cx={activeX} cy={activeY} r="5" fill="#38BDF8" stroke="#070A12" strokeWidth="2" />
            </svg>
          </div>
        </OptionalDeepDive>
      </ProgressiveReveal>

      <SceneContinue
        label={sceneMeta.continueLabel ?? 'تا کجا می‌توان این احتمال را بالا برد؟'}
        variant={exploredCount >= 1 ? 'primary' : 'subtle'}
        promptText={
          <span>
            نوارِ سبز خیلی نزدیکِ سقف رفت. حالا اگر تلاش‌ها را به هزار، یک میلیون و یک میلیارد برسانیم چه؟
          </span>
        }
        onContinue={() => {
          markCompleted();
          goNext();
        }}
      />
    </article>
  );
};

export default Ch3InfResultScene;
