import React from 'react';
import { Check, Eye, X } from 'lucide-react';
import type { SceneComponentProps } from '../../../experience/types';
import { STORY_BEAT } from '../../../experience/storyFlow';
import { patternExistsInPeriodicInfinite } from '../../../lib/infinityFoundations';
import { formatFaNumber } from '../../../lib/persianFormat';
import { ExperimentBox, StoryScene } from '../../stage';

interface Ch1DifferenceState {
  revealedPatterns: string[];
  beat: number;
}

const SAMPLE_BLOCKS = ['111', '101', '010', '00', '123'] as const;

const Ch1DiscoverDifferenceScene: React.FC<SceneComponentProps<Ch1DifferenceState>> = ({
  sceneMeta,
  sceneState,
  setSceneState,
  resetSceneState,
  markCompleted,
  goNext,
  reducedMotion,
}) => {
  const revealedPatterns = sceneState?.revealedPatterns ?? [];
  const beat = sceneState?.beat ?? STORY_BEAT.EXPERIMENT;

  const togglePattern = (pattern: string) => {
    const next = revealedPatterns.includes(pattern)
      ? revealedPatterns
      : [...revealedPatterns, pattern];
    const shouldUnlock = next.length >= 2;
    setSceneState({
      revealedPatterns: next,
      beat: shouldUnlock ? STORY_BEAT.DISCOVERY : beat,
    });
    if (shouldUnlock) {
      markCompleted();
    }
  };

  const revealAll = () => {
    setSceneState({
      revealedPatterns: [...SAMPLE_BLOCKS],
      beat: STORY_BEAT.DISCOVERY,
    });
    markCompleted();
  };

  const allRevealed = revealedPatterns.length === SAMPLE_BLOCKS.length;

  const visual = (
    <div className="overflow-x-auto">
      <div className="min-w-[300px] space-y-2">
        <div className="grid grid-cols-12 items-center gap-2 px-3 pb-1 text-xs font-medium text-[#939CAD]">
          <div className="col-span-4">الگو</div>
          <div className="col-span-4 text-center" dir="ltr">
            <span className="font-mono text-[#F4F1EA]">111111...</span>
          </div>
          <div className="col-span-4 text-center" dir="ltr">
            <span className="font-mono text-sky-300">101010...</span>
          </div>
        </div>

        {SAMPLE_BLOCKS.map((pattern) => {
          const isRevealed = revealedPatterns.includes(pattern);
          const inOnes = patternExistsInPeriodicInfinite('all-ones', pattern);
          const inAlt = patternExistsInPeriodicInfinite('alternating-10', pattern);

          return (
            <button
              key={pattern}
              type="button"
              onClick={() => togglePattern(pattern)}
              aria-pressed={isRevealed}
              className={`w-full grid grid-cols-12 items-center gap-2 rounded-xl border px-3 py-3 text-right transition-colors min-h-[52px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                isRevealed
                  ? 'border-slate-700/90 bg-[#0B101D]'
                  : 'border-slate-800/80 bg-[#070A12] hover:border-sky-400/50'
              }`}
            >
              <div className="col-span-4 flex items-center gap-2">
                <span
                  dir="ltr"
                  className="font-mono text-sm sm:text-base font-semibold text-[#F4F1EA] tabular-nums"
                >
                  {pattern}
                </span>
              </div>

              <div className="col-span-4 flex items-center justify-center">
                {isRevealed ? (
                  <span
                    className={`inline-flex items-center gap-1 text-xs sm:text-sm font-medium ${
                      inOnes ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    {inOnes ? (
                      <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <X className="h-4 w-4 shrink-0" aria-hidden="true" />
                    )}
                    <span>{inOnes ? 'هست' : 'نیست'}</span>
                  </span>
                ) : (
                  <span className="text-xs text-[#939CAD]">ببین</span>
                )}
              </div>

              <div className="col-span-4 flex items-center justify-center">
                {isRevealed ? (
                  <span
                    className={`inline-flex items-center gap-1 text-xs sm:text-sm font-medium ${
                      inAlt ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    {inAlt ? (
                      <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <X className="h-4 w-4 shrink-0" aria-hidden="true" />
                    )}
                    <span>{inAlt ? 'هست' : 'نیست'}</span>
                  </span>
                ) : (
                  <span className="text-xs text-[#939CAD]">ببین</span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );

  const controls = !allRevealed ? (
    <button
      type="button"
      onClick={revealAll}
      className="inline-flex items-center justify-center gap-2 rounded-xl border border-sky-400/45 bg-sky-500/10 px-4 py-2.5 text-sm font-medium text-[#F4F1EA] hover:border-sky-300 hover:bg-sky-500/20 transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
    >
      <Eye className="h-4 w-4 text-sky-300" aria-hidden="true" />
      <span>همه را یک‌جا نشان بده</span>
    </button>
  ) : undefined;

  const readout =
    revealedPatterns.length === 0
      ? 'روی دست‌کم دو ردیف بزن (یا همه را یک‌جا باز کن) تا تصویر کامل شود.'
      : revealedPatterns.length === 1
      ? 'خوب است! یک ردیف دیگر را هم باز کن.'
      : `${formatFaNumber(revealedPatterns.length)} از ${formatFaNumber(
          SAMPLE_BLOCKS.length
        )} الگو مقایسه شد — دو دنبالهٔ بی‌نهایت، دو فهرست کاملاً متفاوت.`;

  return (
    <StoryScene
      eyebrow="فصل ۱ · کشف تفاوت"
      question="اگر هر دو بی‌نهایت‌اند، چرا الگوهایشان فرق دارد؟"
      lead="این دو ردیف هیچ‌وقت تمام نمی‌شوند، اما قانونِ ساختِ هرکدام فقط به گروه کوچکی از الگوها اجازهٔ عبور می‌دهد."
      beat={beat}
      onBeatChange={(nextBeat) =>
        setSceneState((prev) => ({
          revealedPatterns: prev?.revealedPatterns ?? [],
          beat: nextBeat,
        }))
      }
      experimentHeading={null}
      experiment={
        <ExperimentBox
          goal="تابلوی مقایسهٔ الگوها"
          prompt="هر ردیف را لمس کن تا ببینی از کدام دنباله عبور می‌کند."
          visual={visual}
          controls={controls}
          result={readout}
          resultTone={revealedPatterns.length >= 2 ? 'discovery' : 'neutral'}
          onReset={revealedPatterns.length > 0 ? resetSceneState : undefined}
          resetLabel="دوباره ببند"
        />
      }
      result={null}
      discoveryTitle="سه نکتهٔ روشن"
      discoveryTone="discovery"
      discovery={
        <div className="space-y-3">
          <ul className="space-y-1.5 list-disc pr-5 text-sm sm:text-base text-[#F4F1EA]">
            <li>هر دو دنباله بی‌نهایت هستند.</li>
            <li>اما الگوهای موجود در آن‌ها یکسان نیستند.</li>
            <li>پس بی‌نهایت بودن به‌تنهایی تضمین نمی‌کند که همهٔ الگوها وجود داشته باشند.</li>
          </ul>
          <p className="text-sm text-[#C7CDD8]">
            اینکه یک دنباله هرگز تمام نشود فقط یعنی «طولش بی‌انتهاست»، نه اینکه «تنوعش کامل است».
          </p>
        </div>
      }
      onContinue={() => {
        markCompleted();
        goNext();
      }}
      continueLabel={sceneMeta.continueLabel ?? 'جمع‌بندی فصل اول'}
      reducedMotion={reducedMotion}
      testId="scene-ch1-discover-difference"
    />
  );
};

export default Ch1DiscoverDifferenceScene;
