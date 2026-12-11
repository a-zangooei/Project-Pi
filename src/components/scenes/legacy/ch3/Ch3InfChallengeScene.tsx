import React from 'react';
import { Star } from 'lucide-react';
import type { SceneComponentProps } from '../../../../experience/types';
import {
  computeIndependentTrialMetrics,
  getInfinityEventPreset,
  INFINITY_EVENTS,
  type InfinityEventId,
} from '../../../../lib/infinityLab';
import { formatFaNumber } from '../../../../lib/persianFormat';
import {
  InstructionHint,
  NarrativeText,
  ScenePrompt,
  SceneTitle,
} from '../../../stage/NarrativeBlock';
import { ProgressiveReveal } from '../../../stage/ProgressiveReveal';
import {
  ChoiceGroup,
  DiscoveryHighlight,
  SceneContinue,
  type ChoiceOption,
} from '../../../stage/InteractionPrimitives';

type GuessId = 'few' | 'around-fifty' | 'equals-denom';

interface Ch3ChallengeState {
  guess: GuessId | null;
}

const Ch3InfChallengeScene: React.FC<SceneComponentProps<Ch3ChallengeState>> = ({
  sceneMeta,
  experiment,
  experimentActions,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
  reducedMotion,
}) => {
  const preset = getInfinityEventPreset(experiment.infinityEventId);
  const guess = sceneState?.guess ?? null;
  const metrics = computeIndependentTrialMetrics(preset.probability, 1);

  const fewCount = Math.max(2, Math.round(preset.denominator * 0.25));
  const halfChanceCount = metrics.trialsFor50Percent;
  const exactDenomCount = preset.denominator;

  const guessOptions: readonly ChoiceOption<GuessId>[] = [
    {
      id: 'few',
      label: `خیلی کم — حدود ${formatFaNumber(fewCount)} تلاش`,
      hint: 'چند بار تکرار احتمالاً کافی است',
    },
    {
      id: 'around-fifty',
      label: `حدود ${formatFaNumber(halfChanceCount)} تلاش`,
      hint: 'کمی کمتر از خودِ عددِ مخرج',
    },
    {
      id: 'equals-denom',
      label: `دقیقاً ${formatFaNumber(exactDenomCount)} تلاش یا بیشتر`,
      hint: 'بعد از این تعداد دیگر باید حتماً دیده شود',
    },
  ];

  const handleSelectEvent = (id: InfinityEventId) => {
    experimentActions.setInfinityEventId(id);
    setSceneState({ guess: null });
  };

  const handleGuess = (picked: GuessId) => {
    markCompleted();
    setSceneState({ guess: picked });
  };

  const previewSlots = Math.min(preset.denominator, 100);
  const targetSlotIndex = Math.floor(previewSlots * 0.37);

  const feedbackByGuess: Record<GuessId, { title: string; body: string; tone: 'active' | 'discovery' | 'correct' }> = {
    few: {
      tone: 'discovery',
      title: 'خوش‌بینانه است — اما ببینیم روی میز واقعاً چه می‌شود.',
      body: `با حدود ${formatFaNumber(fewCount)} تلاشِ مستقل هنوز بیشتر وقت‌ها دستِ خالی برمی‌گردیم. قبل از هر محاسبه‌ای، بیایید همین رویداد را دانه به دانه امتحان کنیم.`,
    },
    'around-fifty': {
      tone: 'correct',
      title: 'حدسِ خیلی دقیقی زدی!',
      body: `وقتی تلاش‌ها مستقل باشند، برای رسیدن به شانسِ تقریباً نیمه‌نیمه واقعاً نزدیک به ${formatFaNumber(halfChanceCount)} فرصت لازم است — اما جالب‌تر این است که در عمل ببینیم چطور کم‌کم ظاهر می‌شود.`,
    },
    'equals-denom': {
      tone: 'discovery',
      title: 'رایج‌ترین شهود همین است — و یک نکته غافلگیرکننده دارد.',
      body: `خیلی‌ها فکر می‌کنند وقتی شانسِ یک بار ${preset.ratioLabelFa} است، در ${formatFaNumber(exactDenomCount)} تلاشِ مستقل حتماً رخ می‌دهد. بیایید در صحنه بعد امتحانش کنیم و ببینیم چرا «مستقل بودن» همه چیز را عوض می‌کند.`,
    },
  };

  const gridColsClass =
    previewSlots <= 10
      ? 'grid-cols-5 sm:grid-cols-10'
      : previewSlots <= 32
      ? 'grid-cols-8 sm:grid-cols-16'
      : 'grid-cols-10 sm:grid-cols-20';

  return (
    <article className="space-y-7">
      <header className="space-y-3">
        <SceneTitle eyebrow="چالشِ آغازین">
          اگر اتفاقی کم‌احتمال باشد، آیا تکرار فرصت بیشتری به ما می‌دهد؟
        </SceneTitle>
        <NarrativeText>
          تا اینجا دیدیم که یک الگوی نادر غیرممکن نیست. حالا یک آزمایشِ کاملاً تازه و ساده را تصور کن که در هر نوبت هیچ خاطره‌ای از نوبت‌های قبلی ندارد.
        </NarrativeText>
      </header>

      {/* Visual odds showcase with restrained event switcher */}
      <section aria-label="انتخاب رویداد کم‌احتمال" className="rounded-2xl stage-well p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs sm:text-sm font-medium text-[#C7CDD8]">
            یکی از این رویدادها را برای کل این بخش انتخاب کن:
          </span>
          <div role="group" aria-label="میزان ندرت رویداد" className="inline-flex flex-wrap items-center gap-1.5">
            {INFINITY_EVENTS.map((ev) => {
              const active = ev.id === preset.id;
              return (
                <button
                  key={ev.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSelectEvent(ev.id)}
                  className={`rounded-lg px-3 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                    active
                      ? 'bg-sky-400 text-slate-950 font-semibold'
                      : 'border border-slate-800 bg-[#111726] text-[#C7CDD8] hover:border-slate-600 hover:text-[#F4F1EA]'
                  }`}
                >
                  {ev.ratioLabelFa} · {ev.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        <p className="text-sm sm:text-base text-[#F4F1EA] leading-relaxed">
          {preset.promptDescription}.
        </p>

        {/* Concrete visual: 1 target slot among N equal possibilities */}
        <div className="space-y-2">
          <div
            className={`grid ${gridColsClass} gap-1.5`}
            aria-label={`یک حالت موفق در برابر ${formatFaNumber(preset.denominator - 1)} حالت دیگر`}
          >
            {Array.from({ length: previewSlots }).map((_, idx) => {
              const isTarget = idx === targetSlotIndex;
              return (
                <span
                  key={idx}
                  aria-hidden="true"
                  className={`flex items-center justify-center rounded-md h-6 sm:h-7 transition-colors ${
                    isTarget
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-[#111726] border border-slate-800/80'
                  }`}
                >
                  {isTarget && <Star className="h-3.5 w-3.5 fill-current" />}
                </span>
              );
            })}
          </div>
          <p className="text-xs text-[#939CAD]">
            فقط <strong className="text-amber-300 font-medium">۱ حالتِ طلایی</strong> از میان{' '}
            <strong className="text-[#F4F1EA] font-medium tabular-nums">
              {formatFaNumber(preset.denominator)}
            </strong>{' '}
            حالتِ هم‌شانس در هر تلاشِ مستقل.
          </p>
        </div>
      </section>

      {/* Prediction before any math */}
      <section aria-label="حدس اولیه پیش از آزمایش" className="space-y-4">
        <div className="space-y-1">
          <ScenePrompt>
            پیش از هر فرمولی حدس بزن: حدوداً چند تلاشِ مستقل لازم است تا شانسِ دست‌کم یک بار دیدنِ آن به ۵۰–۵۰ برسد؟
          </ScenePrompt>
          <InstructionHint>
            فقط بر اساس شهودت انتخاب کن؛ قرار نیست چیزی را حساب کنی.
          </InstructionHint>
        </div>

        <ChoiceGroup
          label="حدس تعداد تلاش برای شانس نیمه‌نیمه"
          options={guessOptions.map((opt) => ({
            ...opt,
            state:
              guess === null
                ? 'neutral'
                : guess === opt.id
                ? opt.id === 'around-fifty'
                  ? 'correct'
                  : 'selected'
                : 'neutral',
          }))}
          selectedId={guess}
          onSelect={handleGuess}
          columns={3}
        />
      </section>

      <ProgressiveReveal show={guess !== null} reducedMotion={reducedMotion}>
        {guess && (
          <DiscoveryHighlight
            tone={feedbackByGuess[guess].tone}
            title={feedbackByGuess[guess].title}
            testId="ch3-challenge-feedback"
          >
            <p>{feedbackByGuess[guess].body}</p>
          </DiscoveryHighlight>
        )}
      </ProgressiveReveal>

      <SceneContinue
        label={sceneMeta.continueLabel ?? 'بیایید در عمل امتحانش کنیم'}
        variant={guess ? 'primary' : 'subtle'}
        promptText={
          <span>
            در صحنه بعد، رویداد <strong className="text-amber-300">{preset.ratioLabelFa}</strong> را به شکل تلاش‌های واقعی روی میز می‌چینیم.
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

export default Ch3InfChallengeScene;
