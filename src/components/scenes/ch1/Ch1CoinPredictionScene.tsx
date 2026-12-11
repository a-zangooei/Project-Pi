import React from 'react';
import { singleCoinStreakProbability } from '../../../lib/coinToss';
import { formatFaNumber, formatPercentFa } from '../../../lib/persianFormat';
import type { SceneComponentProps } from '../../../experience/types';
import {
  InstructionHint,
  NarrativeText,
  OptionalDeepDive,
  ScenePrompt,
  SceneTitle,
} from '../../stage/NarrativeBlock';
import { ProgressiveReveal } from '../../stage/ProgressiveReveal';
import {
  ChoiceGroup,
  DiscoveryHighlight,
  SceneContinue,
  type ChoiceOption,
} from '../../stage/InteractionPrimitives';

type CoinGuess = 'fast' | 'many' | 'impossible';

interface Ch1PredictionState {
  guess: CoinGuess | null;
}

const GUESS_OPTIONS: readonly ChoiceOption<CoinGuess>[] = [
  {
    id: 'fast',
    label: 'احتمالاً با همین ۵ تا ۱۰ پرتاب می‌آید',
  },
  {
    id: 'many',
    label: 'شانسش کم است، ولی با تلاش بیشتر می‌آید',
  },
  {
    id: 'impossible',
    label: 'تقریباً غیرممکن است',
  },
];

const GUESS_REPLIES: Record<
  CoinGuess,
  { title: string; body: string; tone: 'active' | 'discovery' | 'correct' }
> = {
  fast: {
    title: 'انگیزه‌ات عالی است — بیایید امتحانش کنیم!',
    body: 'در ۵ پرتابِ تکی، ۳۲ ترکیبِ مختلف ممکن است بسازی و فقط یکی از آن‌ها پنج «شیر» پشت‌هم است. اما اگر پرتاب را ادامه دهیم چطور؟',
    tone: 'discovery',
  },
  many: {
    title: 'حسِ بسیار دقیقی داری.',
    body: 'در هر دستِ ۵تایی فقط ۱ شانس از ۳۲ شانس وجود دارد. کمیاب است، اما با چند برابر کردنِ تلاش، زمینِ بازی عوض می‌شود.',
    tone: 'correct',
  },
  impossible: {
    title: 'خیلی‌ها همین حس را دارند!',
    body: 'اما «یک بار در ۳۲ حالت» خیلی فرق دارد با «هیچ‌وقت». قرار است همین الان سکه را دستمان بگیریم و ببینیم چطور از پسش برمی‌آید.',
    tone: 'active',
  },
};

const Ch1CoinPredictionScene: React.FC<SceneComponentProps<Ch1PredictionState>> = ({
  sceneMeta,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
  reducedMotion,
}) => {
  const guess = sceneState?.guess ?? null;
  const singleProb = singleCoinStreakProbability(5);

  const handleSelect = (picked: CoinGuess) => {
    setSceneState({ guess: picked });
    markCompleted();
  };

  const handleContinue = () => {
    markCompleted();
    goNext();
  };

  const reply = guess ? GUESS_REPLIES[guess] : null;

  return (
    <article className="space-y-8">
      <header className="space-y-3.5">
        <SceneTitle eyebrow="بخش ۲ · آزمایش اول با سکه">
          چالش سکه: می‌توانی ۵ بار پشت‌سرهم «شیر» بیاوری؟
        </SceneTitle>
        <NarrativeText>
          قبل از اینکه سراغ دنباله‌های هزاررقمی برویم، همه‌چیز را با یک سکه سالم امتحان می‌کنیم. هر پرتاب یا «شیر» می‌شود یا «خط»؛ نه بیشتر، نه کمتر.
        </NarrativeText>
      </header>

      {/* Visual Target Row: 5 Heads */}
      <section aria-label="هدف آزمایش" className="space-y-2.5">
        <div className="flex items-center justify-between text-xs text-[#939CAD]">
          <span>هدف این چالش</span>
          <span>پنج شیرِ دقیقاً پشت‌سرهم</span>
        </div>
        <div
          dir="ltr"
          className="rounded-xl stage-well py-4 px-3 flex items-center justify-center gap-2 sm:gap-3"
        >
          {[1, 2, 3, 4, 5].map((slot) => (
            <div
              key={slot}
              className="h-11 w-11 sm:h-12 sm:w-12 rounded-full border-2 border-amber-400/75 bg-amber-400/15 text-amber-200 flex items-center justify-center text-sm sm:text-base font-bold select-none"
            >
              شیر
            </div>
          ))}
        </div>
      </section>

      {/* Prediction Beat */}
      <section aria-label="پیش‌بینی شما" className="space-y-4">
        <div className="space-y-1">
          <ScenePrompt>قبل از پرتاب کردن، حدس بزن چه اتفاقی می‌افتد؟</ScenePrompt>
          <InstructionHint>
            اگر یک سکه معمولی را پرتاب کنی، رسیدن به ۵ شیرِ پیاپی چقدر سخت است؟
          </InstructionHint>
        </div>

        <ChoiceGroup
          label="حدس شما درباره ۵ شیر پیاپی"
          options={GUESS_OPTIONS}
          selectedId={guess}
          onSelect={handleSelect}
          columns={3}
        />

        <ProgressiveReveal show={Boolean(reply)} reducedMotion={reducedMotion}>
          {reply && (
            <div className="space-y-4">
              <DiscoveryHighlight
                tone={reply.tone}
                title={reply.title}
                testId="ch1-prediction-reply"
              >
                <p>{reply.body}</p>
              </DiscoveryHighlight>

              {/* Visual 32-case grid showing 1 winning case out of 32 */}
              <div className="rounded-xl stage-surface p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                  <span className="text-[#C7CDD8]">
                    تمام حالت‌های ممکن در ۵ پرتابِ تکی ({formatFaNumber(32)} حالت):
                  </span>
                  <span className="text-amber-300 font-semibold tabular-nums">
                    فقط ۱ حالت برنده ({formatPercentFa(singleProb, 1)})
                  </span>
                </div>

                <div
                  dir="ltr"
                  aria-label="۱ خانه برنده از میان ۳۲ حالت ممکن"
                  className="grid grid-cols-8 sm:grid-cols-16 gap-1.5"
                >
                  {Array.from({ length: 32 }, (_, idx) => {
                    const isWinner = idx === 0;
                    return (
                      <div
                        key={idx}
                        title={isWinner ? 'HHHHH (۵ شیر پیاپی)' : `حالت ${idx + 1}`}
                        className={`h-6 rounded-md flex items-center justify-center text-[11px] font-mono ${
                          isWinner
                            ? 'bg-amber-400 text-slate-950 font-bold'
                            : 'bg-[#070A12] border border-slate-800/80 text-slate-600'
                        }`}
                      >
                        {isWinner ? '۵ش' : '·'}
                      </div>
                    );
                  })}
                </div>

                <OptionalDeepDive label="چرا دقیقاً ۳۲ حالت داریم؟">
                  <p>
                    هر پرتاب ۲ حالت دارد (شیر یا خط) و هیچ پرتابی نتیجه قبلی را یادش نمی‌ماند. پس در ۵ پرتاب مستقل، تعداد کل مسیرهای ممکن برابر{' '}
                    <span className="type-mono-num text-sky-300">2 × 2 × 2 × 2 × 2 = 32</span>{' '}
                    است و تنها یکی از آن‌ها ۵ شیرِ پی‌درپی می‌سازد.
                  </p>
                </OptionalDeepDive>
              </div>
            </div>
          )}
        </ProgressiveReveal>
      </section>

      <SceneContinue
        label={sceneMeta.continueLabel ?? 'سکه را دستت بگیر'}
        variant={guess ? 'primary' : 'subtle'}
        promptText={
          <span>
            وقتِ آن است که خودت سکه را پرتاب کنی و ببینی این زنجیره چطور ساخته می‌شود یا می‌شکند.
          </span>
        }
        onContinue={handleContinue}
      />
    </article>
  );
};

export default Ch1CoinPredictionScene;
