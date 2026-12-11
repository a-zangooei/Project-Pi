import React, { useMemo } from 'react';
import { Check, RefreshCw } from 'lucide-react';
import { runCoinTossExperiment } from '../../../lib/coinToss';
import {
  formatFaNumber,
  formatPercentFa,
  formatScientificProbability,
} from '../../../lib/persianFormat';
import type { SceneComponentProps } from '../../../experience/types';
import {
  InstructionHint,
  NarrativeText,
  OptionalDeepDive,
  SceneTitle,
  ScientificBoundaryNote,
} from '../../stage/NarrativeBlock';
import {
  DiscoveryHighlight,
  SceneContinue,
  VisualComparison,
} from '../../stage/InteractionPrimitives';

interface Ch1ScaleState {
  batchLength: number;
  batchRun: number;
  hasInteracted: boolean;
}

const LENGTH_PRESETS = [
  { len: 5, label: 'فقط ۵ پرتاب' },
  { len: 30, label: '۳۰ پرتاب' },
  { len: 60, label: '۶۰ پرتاب' },
  { len: 120, label: '۱۲۰ پرتاب' },
] as const;

const Ch1CoinScaleScene: React.FC<SceneComponentProps<Ch1ScaleState>> = ({
  sceneMeta,
  experiment,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
}) => {
  const batchLength = sceneState?.batchLength ?? 60;
  const batchRun = sceneState?.batchRun ?? 1;
  const hasInteracted = sceneState?.hasInteracted ?? false;

  const batchExperiment = useMemo(
    () =>
      runCoinTossExperiment({
        seed: experiment.seed,
        streakLength: 5,
        tossCount: batchLength,
        numTrials: 40,
        runNumber: batchRun,
      }),
    [experiment.seed, batchLength, batchRun]
  );

  const trialOutcomes =
    batchExperiment.trialOutcomes ??
    Array.from({ length: 40 }, (_, i) => i < batchExperiment.successCount);

  const updateLength = (len: number) => {
    markCompleted();
    setSceneState((prev) => ({
      batchLength: len,
      batchRun: prev?.batchRun ?? 1,
      hasInteracted: true,
    }));
  };

  const rerunBatch = () => {
    markCompleted();
    setSceneState((prev) => ({
      batchLength: prev?.batchLength ?? 60,
      batchRun: (prev?.batchRun ?? 1) + 1,
      hasInteracted: true,
    }));
  };

  return (
    <article className="space-y-7">
      <header className="space-y-3">
        <SceneTitle eyebrow="بخش ۲ · جمع شدن فرصت‌ها">
          ببین وقتی طول آزمایش بیشتر می‌شود چه فرق بزرگی می‌افتد
        </SceneTitle>
        <NarrativeText>
          اگر فقط ۵ پرتاب انجام دهی و دست بکشی، در بیشتر آزمایش‌ها شکست می‌خوری. طول هر رشته پرتاب را عوض کن و ببین چند تا از ۴۰ آزمایش موفق می‌شوند.
        </NarrativeText>
      </header>

      {/* Interactive Slider + Presets */}
      <section
        aria-label="تنظیم طول ۴۰ آزمایش سکه"
        className="rounded-2xl stage-well p-4 sm:p-6 space-y-5"
      >
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <label htmlFor="ch1-coin-batch-slider" className="font-medium text-[#F4F1EA]">
              طول هر آزمایش (از ۴۰ آزمایش هم‌زمان):
            </label>
            <span className="font-bold text-sky-300 tabular-nums">
              {formatFaNumber(batchLength)} پرتاب ({formatFaNumber(batchExperiment.summary.possibleWindows)} پنجره ۵تایی)
            </span>
          </div>

          <input
            id="ch1-coin-batch-slider"
            type="range"
            dir="ltr"
            min={5}
            max={150}
            step={5}
            value={batchLength}
            onChange={(e) => updateLength(Number(e.target.value))}
            className="w-full accent-sky-400 cursor-pointer"
          />

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {LENGTH_PRESETS.map((preset) => (
              <button
                key={preset.len}
                type="button"
                onClick={() => updateLength(preset.len)}
                className={`rounded-lg border px-3 py-2 text-xs font-medium min-h-[40px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  batchLength === preset.len
                    ? 'border-sky-400 bg-sky-500/18 text-[#F4F1EA]'
                    : 'border-slate-800 bg-[#111726] text-[#C7CDD8] hover:border-slate-600'
                }`}
              >
                {preset.label}
              </button>
            ))}

            <button
              type="button"
              onClick={rerunBatch}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/14 px-3.5 py-2 text-xs font-medium text-emerald-200 hover:bg-emerald-500/24 min-h-[40px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>اجرای ۴۰ آزمایش تازه (نوبت {formatFaNumber(batchRun)})</span>
            </button>
          </div>
        </div>

        {/* Visual 40-Experiment Grid */}
        <div className="space-y-3 border-t border-slate-800/70 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <span className="text-[#C7CDD8]">نتیجه تک‌تک ۴۰ آزمایش:</span>
            <strong className="text-emerald-300 tabular-nums">
              {formatFaNumber(batchExperiment.successCount)} موفقیت از ۴۰ (
              {formatPercentFa(batchExperiment.observedFrequency, 0)})
            </strong>
          </div>

          <div
            dir="ltr"
            data-testid="ch1-40-trials-grid"
            aria-label={`${formatFaNumber(batchExperiment.successCount)} آزمایش موفق از ۴۰ آزمایش`}
            className="grid grid-cols-8 sm:grid-cols-10 gap-1.5"
          >
            {trialOutcomes.map((won, idx) => (
              <div
                key={idx}
                title={`آزمایش ${idx + 1}: ${won ? '۵ شیر پیاپی آمد' : 'نیامد'}`}
                className={`h-8 rounded-lg border flex items-center justify-center text-xs transition-colors ${
                  won
                    ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-200 font-semibold'
                    : 'border-slate-800 bg-[#0A0E17] text-slate-600'
                }`}
              >
                {won ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : '×'}
              </div>
            ))}
          </div>

          <InstructionHint>
            {batchLength === 5
              ? 'وقتی هر آزمایش فقط ۵ پرتاب دارد، ۵ شیر پیاپی واقعاً کمیاب است — حدود ۱ بار در هر ۳۲ آزمایش.'
              : `وقتی طول آزمایش را به ${formatFaNumber(batchLength)} پرتاب می‌رسانی، ${formatFaNumber(
                  batchExperiment.summary.possibleWindows
                )} پنجره ۵تاییِ کنار هم شکل می‌گیرند و همان اتفاق نادر دیگر اصلاً غیرمنتظره نیست.`}
          </InstructionHint>
        </div>

        {/* Observed Frequency vs Exact Theory Comparison */}
        <div className="rounded-xl stage-surface p-4 space-y-3">
          <VisualComparison
            title="مقایسه شانس یک‌بار، مشاهده تجربی و مدل ریاضی:"
            rows={[
              {
                id: 'single-try',
                label: 'فقط ۱ پنجره ۵تایی (۵ پرتاب)',
                valueLabel: formatPercentFa(batchExperiment.summary.exactWindowProbability, 1),
                percent: batchExperiment.summary.exactWindowProbability * 100,
                tone: 'muted',
              },
              {
                id: 'observed-batch',
                label: `مشاهده‌شده در همین ۴۰ آزمایش (${formatFaNumber(batchLength)} پرتابی)`,
                valueLabel: formatPercentFa(batchExperiment.observedFrequency, 1),
                percent: batchExperiment.observedFrequency * 100,
                tone: 'correct',
              },
              {
                id: 'exact-theory',
                label: `احتمال نظری دقیق در ${formatFaNumber(batchLength)} پرتاب`,
                valueLabel: formatPercentFa(batchExperiment.summary.exactSequenceProbability, 1),
                percent: batchExperiment.summary.exactSequenceProbability * 100,
                tone: 'active',
              },
            ]}
          />

          <OptionalDeepDive label="پشت صحنه ریاضی: عددهای دقیق چطور به دست می‌آیند؟">
            <p>
              در ۵ پرتاب دقیق، تنها یک حالت از ۳۲ حالت ممکن (<span className="type-mono-num text-sky-300">HHHHH</span>) برنده است، بنابراین احتمال یک پنجره تکی برابر{' '}
              <strong className="text-[#F4F1EA]">
                {formatScientificProbability(batchExperiment.summary.exactWindowProbability)}
              </strong>{' '}
              است.
            </p>
            <p>
              در <strong className="text-[#F4F1EA]">{formatFaNumber(batchLength)}</strong> پرتاب،{' '}
              <strong className="text-[#F4F1EA]">{formatFaNumber(batchExperiment.summary.possibleWindows)}</strong>{' '}
              پنجره ۵تاییِ لغزان به وجود می‌آید. محاسبه دقیق زنجیره مارکوف احتمال دیدن دست‌کم یک بار ۵ شیر را برابر{' '}
              <strong className="text-sky-300">
                {formatPercentFa(batchExperiment.summary.exactSequenceProbability, 1)}
              </strong>{' '}
              می‌دهد — اما حتی در ۱۲۰ پرتاب هم معمولاً هنوز آزمایش‌هایی بدون موفقیت تمام می‌شوند (احتمال بالا به معنای قطعیت ۱۰۰٪ نیست).
            </p>
          </OptionalDeepDive>
        </div>
      </section>

      <DiscoveryHighlight
        tone="active"
        title="کشف اصلی این بخش"
      >
        <p>
          <strong>«نادر» یعنی شانسِ یک بارش کم است؛ «غیرممکن» یعنی صفر است.</strong> سکه با گرفتن فرصت‌های بیشتر خودش این مرز را جابه‌جا کرد.
        </p>
      </DiscoveryHighlight>

      {hasInteracted && batchLength >= 100 && (
        <ScientificBoundaryNote title="تفاوت مدل و قطعیت">
          <p>
            با وجود اینکه در {formatFaNumber(batchLength)} پرتاب احتمال نظری بسیار بالاست، در هر مجموعه ۴۰تایی ممکن است باز هم آزمایش‌هایی بدون ۵ شیر تمام شوند. هیچ تعداد متناهی به ۱۰۰٪ کامل نمی‌رسد.
          </p>
        </ScientificBoundaryNote>
      )}

      {/* Bridge to Chapter 2 */}
      <SceneContinue
        label={sceneMeta.continueLabel ?? 'ورود به دنیای ده رقم (۰ تا ۹)'}
        variant="primary"
        promptText={
          <span>
            تا اینجا فقط ۲ انتخاب داشتیم (شیر یا خط). حالا اگر به‌جای سکه، از{' '}
            <strong className="text-amber-300">ده رقمِ ۰ تا ۹</strong> دنباله بسازیم چطور؟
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

export default Ch1CoinScaleScene;
