import React from 'react';
import type { SceneComponentProps } from '../../../../experience/types';
import { normalizeDigitInput } from '../../../../lib/piSearch';
import { NarrativePrompt, ScenePrompt } from '../../../stage/NarrativeBlock';
import {
  ChoiceGroup,
  DiscoveryHighlight,
  SceneContinue,
  type ChoiceOption,
} from '../../../stage/InteractionPrimitives';
import { ProgressiveReveal } from '../../../stage/ProgressiveReveal';

type SurpriseReaction = 'very' | 'somewhat' | 'not-at-all';

interface Ch6FamiliarState {
  reaction: SurpriseReaction | null;
}

const REACTION_OPTIONS: readonly ChoiceOption<SurpriseReaction>[] = [
  {
    id: 'very',
    label: 'خیلی غافلگیر می‌شوم',
    hint: 'در نگاه اول شبیه یک نشانهٔ خاص به نظر می‌آید',
  },
  {
    id: 'somewhat',
    label: 'کمی جالب است',
    hint: 'لبخند می‌زنم ولی احتمالاً پای تصادف می‌گذارم',
  },
  {
    id: 'not-at-all',
    label: 'اصلاً غافلگیر نمی‌شوم',
    hint: 'در رشته‌ای این‌قدر بلند انتظار چیزهای آشنا را دارم',
  },
];

const REACTION_FOLLOWUP: Record<SurpriseReaction, { title: string; lead: string }> = {
  very: {
    title: 'این واکنش کاملاً انسانی است',
    lead: 'وقتی عددی که سال‌ها برایت خاطره و هویت ساخته ناگهان میان هزاران رقمِ غریبه روشن می‌شود، ذهن ما تقریباً به‌طور خودکار دنبالِ «دلیل» می‌گردد.',
  },
  somewhat: {
    title: 'تعادلِ جالبی بین حس و کنجکاوی',
    lead: 'هم لحظهٔ آشنا بودنِ عدد را حس می‌کنی و هم حدس می‌زنی شاید مقیاسِ بزرگِ جستجو این هم‌زمانی را ممکن کرده باشد.',
  },
  'not-at-all': {
    title: 'نگاهِ خونسردی به مقیاسِ عددها',
    lead: 'با این حال، همین احساسِ «چقدر آشنا!» دلیلِ اصلی است که در زندگی روزمره بسیاری از هم‌زمانی‌ها — از تاریخ تولد تا تبدیلِ اسم به عدد — بیش از حد واقعی عجیب به نظر می‌رسند.',
  },
};

const Ch6MeaningFamiliarScene: React.FC<SceneComponentProps<Ch6FamiliarState>> = ({
  experiment,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
  reducedMotion,
}) => {
  const reaction = sceneState?.reaction ?? null;
  const cleanQuery = normalizeDigitInput(experiment.piSearchQuery);
  const displayPattern =
    /^[0-9]+$/.test(cleanQuery) && cleanQuery.length >= 3 && cleanQuery.length <= 10
      ? cleanQuery
      : '800102';

  const handleSelect = (choice: SurpriseReaction) => {
    setSceneState({ reaction: choice });
    markCompleted();
  };

  return (
    <div className="space-y-7">
      <NarrativePrompt
        eyebrow="آغازِ پرسش معنا"
        title="تصور کن تاریخ تولدت را وسط رقم‌های عدد π پیدا کرده‌ای"
        lead="تاریخ تولد، سالِ یک خاطره، شمارهٔ خانه یا حتی حروفِ اسمت وقتی به عدد تبدیل شوند، یک ویژگی مشترک دارند: برای ما سرشار از معنا هستند — حتی اگر خودِ رقم‌ها هیچ شناختی از ما نداشته باشند."
      />

      {/* Minimal illustrative spotlight (clearly hypothetical, never a fabricated Pi offset) */}
      <div className="rounded-2xl stage-well px-4 py-5 text-center space-y-2">
        <div
          dir="ltr"
          className="inline-flex items-center justify-center gap-2 sm:gap-3 font-mono text-lg sm:text-2xl tracking-[0.22em]"
          aria-label={`نمونه تصوری الگوی آشنا: ${displayPattern}`}
        >
          <span className="text-slate-700 select-none" aria-hidden="true">
            • • •
          </span>
          <span className="rounded-lg bg-amber-400/18 border border-amber-400/60 px-3 py-1 font-bold text-amber-300">
            {displayPattern}
          </span>
          <span className="text-slate-700 select-none" aria-hidden="true">
            • • •
          </span>
        </div>
        <p className="text-xs text-[#939CAD]">
          فقط یک تصویرِ ذهنی — پاسخ درست یا غلطی در کار نیست
        </p>
      </div>

      <div className="space-y-3">
        <ScenePrompt>در همان لحظه، چقدر غافلگیرت می‌کرد؟</ScenePrompt>
        <ChoiceGroup
          label="میزان غافلگیری از پیدا شدن تاریخ تولد در عدد پی"
          options={REACTION_OPTIONS.map((opt) => ({
            ...opt,
            state: reaction === opt.id ? 'selected' : 'neutral',
          }))}
          selectedId={reaction}
          onSelect={handleSelect}
          columns={3}
        />
      </div>

      <ProgressiveReveal
        show={reaction !== null}
        reducedMotion={reducedMotion}
        className="space-y-5"
      >
        {reaction && (
          <DiscoveryHighlight
            tone="active"
            title={REACTION_FOLLOWUP[reaction].title}
            testId="ch6-familiar-followup"
          >
            <p>{REACTION_FOLLOWUP[reaction].lead}</p>
            <p className="mt-2 text-[#C7CDD8]">
              برای اینکه بسنجیم یک پیدا شدن واقعاً چقدر «غیرمنتظره» است، احساس لحظه‌ای کافی نیست. اولین نکتهٔ پنهان این است: آیا واقعاً فقط <strong>یک</strong> چیز خاص برایمان جذاب بوده است؟
            </p>
          </DiscoveryHighlight>
        )}

        <SceneContinue
          label="واقعاً دنبال چند چیز می‌گردیم؟"
          onContinue={() => goNext()}
        />
      </ProgressiveReveal>
    </div>
  );
};

export default Ch6MeaningFamiliarScene;
