import React, { useMemo } from 'react';
import { RefreshCw } from 'lucide-react';
import type { SceneComponentProps } from '../../../experience/types';
import { STORY_BEAT } from '../../../experience/storyFlow';
import { generateFairBinarySequence } from '../../../lib/infinityFoundations';
import { ChoiceGroup, StoryScene, type ChoiceOption } from '../../stage';

type SequenceChoice = 'constant' | 'repeating' | 'random';

interface Ch2WrapState {
  selected: SequenceChoice | null;
  sampleRun: number;
  beat: number;
}

const FEEDBACK: Record<
  SequenceChoice,
  { tone: 'correct' | 'active'; title: string; lead: string }
> = {
  random: {
    tone: 'correct',
    title: 'درست انتخاب کردی!',
    lead: 'در مدلِ تصادفیِ مستقل با شانس برابر برای 0 و 1، هر الگوی محدود با احتمالِ یک ظاهر می‌شود (البته نه به‌عنوان تضمین منطقی برای هر دنبالهٔ قابل‌تصور).',
  },
  constant: {
    tone: 'active',
    title: 'دنبالهٔ ثابت بیش از حد بسته است',
    lead: 'در «111111...» فقط رقم 1 وجود دارد؛ حتی تا بی‌نهایت هم هیچ 0 یا الگوی دیگری در آن پیدا نمی‌شود. تنها در مدل تصادفیِ مستقل با شانس برابر است که هر الگوی محدود با احتمالِ یک ظاهر می‌شود.',
  },
  repeating: {
    tone: 'active',
    title: 'دنبالهٔ تکراری هنوز گیرِ الگوی خودش است',
    lead: 'در «010101...» هر دو رقم 0 و 1 هستند، اما هرگز «00» یا «11» کنار هم نمی‌آیند. تنها در مدل تصادفیِ مستقل با شانس برابر است که هر الگوی محدود با احتمالِ یک ظاهر می‌شود.',
  },
};

const Ch2ChapterWrapScene: React.FC<SceneComponentProps<Ch2WrapState>> = ({
  sceneMeta,
  experiment,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
  reducedMotion,
}) => {
  const selected = sceneState?.selected ?? null;
  const sampleRun = sceneState?.sampleRun ?? 1;
  const beat = sceneState?.beat ?? STORY_BEAT.EXPERIMENT;

  const randomSample = useMemo(
    () =>
      generateFairBinarySequence({
        seed: experiment.seed,
        length: 14,
        runNumber: sampleRun,
        streamPrefix: 'ch2-wrap-sample',
      }),
    [experiment.seed, sampleRun]
  );

  const cards: readonly {
    id: SequenceChoice;
    title: string;
    sequence: string;
    accent: string;
    isRandom?: boolean;
  }[] = [
    {
      id: 'constant',
      title: '۱. دنبالهٔ ثابت',
      sequence: '11111111111111...',
      accent: 'text-[#F4F1EA]',
    },
    {
      id: 'repeating',
      title: '۲. دنبالهٔ تکراری',
      sequence: '01010101010101...',
      accent: 'text-sky-300',
    },
    {
      id: 'random',
      title: '۳. دنبالهٔ تصادفی',
      sequence: `${randomSample}...`,
      accent: 'text-amber-300',
      isRandom: true,
    },
  ];

  const options: ChoiceOption<SequenceChoice>[] = [
    {
      id: 'constant',
      label: '۱. دنبالهٔ ثابت (111111...)',
      state: selected === 'constant' ? 'incorrect' : 'neutral',
    },
    {
      id: 'repeating',
      label: '۲. دنبالهٔ تکراری (010101...)',
      state: selected === 'repeating' ? 'incorrect' : 'neutral',
    },
    {
      id: 'random',
      label: '۳. دنبالهٔ تصادفی (شانس برابر 0 و 1)',
      state: selected === 'random' ? 'correct' : 'neutral',
    },
  ];

  const handleSelect = (choice: SequenceChoice) => {
    setSceneState({
      selected: choice,
      sampleRun,
      beat: STORY_BEAT.DISCOVERY,
    });
    markCompleted();
  };

  const feedback = selected ? FEEDBACK[selected] : null;

  return (
    <StoryScene
      eyebrow="پایان فصل ۲ · جمع‌بندی تعاملی"
      question="کدام‌یک ممکن است همهٔ الگوهای محدود را در خود داشته باشد؟"
      lead="این سه دنبالهٔ بی‌پایان را کنار هم بگذار و با توجه به آزمایش‌های فصل ۱ و ۲ انتخاب کن."
      beat={beat}
      onBeatChange={(nextBeat) =>
        setSceneState((prev) => ({
          selected: prev?.selected ?? null,
          sampleRun: prev?.sampleRun ?? 1,
          beat: nextBeat,
        }))
      }
      experimentHeading={null}
      experiment={
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {cards.map((card) => (
              <div
                key={card.id}
                className="rounded-xl border border-slate-800/90 bg-[#0B101D] p-4 space-y-2.5 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-[#F4F1EA]">{card.title}</h3>
                  <p
                    dir="ltr"
                    className={`rounded-lg bg-[#070A12] border border-slate-800/80 px-3 py-2.5 text-center font-mono text-sm tabular-nums overflow-hidden text-ellipsis whitespace-nowrap ${card.accent}`}
                  >
                    {card.sequence}
                  </p>
                </div>
                {card.isRandom ? (
                  <button
                    type="button"
                    onClick={() =>
                      setSceneState({ selected, sampleRun: sampleRun + 1, beat })
                    }
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-[#070A12] px-3 py-1.5 text-xs text-[#C7CDD8] hover:border-amber-400/50 hover:text-[#F4F1EA] transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                  >
                    <RefreshCw className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                    <span>نمونهٔ تصادفیِ تازه</span>
                  </button>
                ) : (
                  <p className="text-xs text-[#939CAD] min-h-[20px]">
                    {card.id === 'constant' ? 'قانون: همیشه 1' : 'قانون: 0 و 1 یکی‌درمیان'}
                  </p>
                )}
              </div>
            ))}
          </div>

          <ChoiceGroup
            label="کدام دنباله ممکن است همه الگوهای محدود را در خود داشته باشد؟"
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
      discovery={
        feedback ? (
          <div className="space-y-2">
            <p>{feedback.lead}</p>
            <p className="text-sm text-[#C7CDD8]">
              <strong className="text-amber-300">مرز مهم:</strong> ما هنوز{' '}
              <strong className="text-[#F4F1EA]">هیچ چیز دربارهٔ عدد پی (π) ثابت نکرده‌ایم</strong>.
              نتایج بالا دربارهٔ یک مدلِ تصادفیِ مستقل بودند، نه یک عدد ریاضی مشخص مثل π.
            </p>
          </div>
        ) : undefined
      }
      onContinue={() => {
        markCompleted();
        goNext();
      }}
      continueLabel={sceneMeta.continueLabel ?? 'ادامه به فصل ۳: معنای بی‌نهایت'}
      reducedMotion={reducedMotion}
      testId="scene-ch2-chapter-wrap"
    />
  );
};

export default Ch2ChapterWrapScene;
