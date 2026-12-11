import React from 'react';
import type { SceneComponentProps } from '../../../experience/types';
import { STORY_BEAT } from '../../../experience/storyFlow';
import { ChoiceGroup, StoryScene, type ChoiceOption } from '../../stage';

type WrapChoice = 'no' | 'yes' | 'only-two';

interface Ch1WrapState {
  selected: WrapChoice | null;
  beat: number;
}

const FEEDBACK: Record<
  WrapChoice,
  { tone: 'correct' | 'active'; title: string; body: string }
> = {
  no: {
    tone: 'correct',
    title: 'دقیقاً همین‌طور است!',
    body: 'یک دنباله می‌تواند تا ابد ادامه پیدا کند (مثل 111111... یا 101010...) و باز هم بسیاری از الگوهای ساده را هرگز نسازد. برای اینکه الگوهای متنوع سر و کله‌شان پیدا شود، به چیزی بیش از بی‌نهایت بودن نیاز داریم.',
  },
  yes: {
    tone: 'active',
    title: 'این یک خطای شهودیِ خیلی رایج است',
    body: 'بیشتر آدم‌ها در نگاه اول همین فکر را می‌کنند؛ اما خودت دیدی که دنبالهٔ 111111... بی‌نهایت است و با این حال هرگز حتی یک «0» هم در آن ظاهر نمی‌شود. پس بی‌نهایت بودن به‌تنهایی کافی نیست.',
  },
  'only-two': {
    tone: 'active',
    title: 'نزدیک شدی، اما هنوز کافی نیست',
    body: 'دنبالهٔ 101010... دو رقمِ متفاوت دارد و بی‌نهایت هم هست؛ با این حال چون قانونش خشک و تکراری است، هیچ‌وقت «00» یا «11» یا «2» را نمی‌سازد. پس فقط تعداد رقم‌ها یا طول بی‌نهایت کافی نیست.',
  },
};

const Ch1ChapterWrapScene: React.FC<SceneComponentProps<Ch1WrapState>> = ({
  sceneMeta,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
  reducedMotion,
}) => {
  const selected = sceneState?.selected ?? null;
  const beat = sceneState?.beat ?? STORY_BEAT.EXPERIMENT;

  const options: ChoiceOption<WrapChoice>[] = [
    {
      id: 'no',
      label: 'نه، بی‌نهایت بودن به‌تنهایی کافی نیست',
      state: selected === null ? 'neutral' : selected === 'no' ? 'correct' : 'neutral',
    },
    {
      id: 'yes',
      label: 'آره، اگر تا ابد ادامه یابد همه‌چیز پیدا می‌شود',
      state: selected === 'yes' ? 'incorrect' : 'neutral',
    },
    {
      id: 'only-two',
      label: 'فقط اگر دو رقم متفاوت (0 و 1) داشته باشد کافی است',
      state: selected === 'only-two' ? 'incorrect' : 'neutral',
    },
  ];

  const handleSelect = (choice: WrapChoice) => {
    setSceneState({
      selected: choice,
      beat: STORY_BEAT.DISCOVERY,
    });
    markCompleted();
  };

  const feedback = selected ? FEEDBACK[selected] : null;

  return (
    <StoryScene
      eyebrow="پایان فصل ۱ · یک سؤال کوتاه"
      question="پس برای اینکه همهٔ الگوها در یک دنباله پیدا شوند، فقط بی‌نهایت بودن کافی است؟"
      lead="پیش از رفتن به فصل بعد، نتیجهٔ آزمایش‌های این فصل را در یک انتخاب جمع‌بندی کن."
      beat={beat}
      onBeatChange={(nextBeat) =>
        setSceneState((prev) => ({ selected: prev?.selected ?? null, beat: nextBeat }))
      }
      experimentHeading={null}
      experiment={
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-800/80 bg-[#070A12] p-3.5 text-center font-mono text-sm sm:text-base tabular-nums" dir="ltr">
            <span className="text-[#F4F1EA]">111111111111...</span>
            <span className="text-sky-300">101010101010...</span>
          </div>
          <ChoiceGroup
            label="پس برای اینکه همه الگوها در یک دنباله پیدا شوند، فقط بی‌نهایت بودن کافی است؟"
            options={options}
            selectedId={selected}
            onSelect={handleSelect}
            columns={1}
          />
        </div>
      }
      result={null}
      discoveryTitle={feedback?.title ?? 'نتیجه'}
      discoveryTone={feedback?.tone ?? 'active'}
      discovery={feedback ? <p>{feedback.body}</p> : undefined}
      onContinue={() => {
        markCompleted();
        goNext();
      }}
      continueLabel={sceneMeta.continueLabel ?? 'فصل ۲: پس چه چیزی الگو می‌سازد؟'}
      continuePrompt="حالا به‌جای تکرارِ خشک، تصادف را وارد بازی می‌کنیم."
      reducedMotion={reducedMotion}
      testId="scene-ch1-chapter-wrap"
    />
  );
};

export default Ch1ChapterWrapScene;
