import React, { useEffect, useMemo } from 'react';
import { Pause, Play, RefreshCw, SkipForward } from 'lucide-react';
import { get111Vs123PuzzleStats } from '../../../lib/piChallenge';
import { runSeededSimulations } from '../../../lib/probability';
import { formatFaNumber, formatPercentFa } from '../../../lib/persianFormat';
import type { SceneComponentProps } from '../../../experience/types';
import {
  InstructionHint,
  NarrativeText,
  OptionalDeepDive,
  ScenePrompt,
  SceneTitle,
  ScientificBoundaryNote,
} from '../../stage/NarrativeBlock';
import { ProgressiveReveal } from '../../stage/ProgressiveReveal';
import {
  ChoiceGroup,
  DiscoveryHighlight,
  SceneContinue,
  VisualComparison,
  type ChoiceOption,
} from '../../stage/InteractionPrimitives';

type PuzzleChoice = '123' | '111' | 'equal';

interface Ch2OverlapState {
  choice: PuzzleChoice | null;
  demoStep: number;
  isPlayingDemo: boolean;
  verifyRun: number;
  hasVerified: boolean;
}

const TRACK_123_DIGITS = '9412385012374';
const TRACK_111_DIGITS = '9411115072111';

const PUZZLE_OPTIONS: readonly ChoiceOption<PuzzleChoice>[] = [
  { id: '123', label: '123 بیشتر پیدا می‌شود' },
  { id: '111', label: '111 بیشتر پیدا می‌شود' },
  { id: 'equal', label: 'شانس هر دو دقیقاً برابر است' },
];

const Ch2DigitsOverlapScene: React.FC<SceneComponentProps<Ch2OverlapState>> = ({
  sceneMeta,
  experiment,
  experimentActions,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
  goToScene,
  reducedMotion,
}) => {
  const choice = sceneState?.choice ?? null;
  const demoStep = sceneState?.demoStep ?? 0;
  const isPlayingDemo = sceneState?.isPlayingDemo ?? false;
  const verifyRun = sceneState?.verifyRun ?? 1;
  const hasVerified = sceneState?.hasVerified ?? false;

  const stats = useMemo(() => get111Vs123PuzzleStats(1000), []);

  // Live deterministic 500-sequence comparison when learner runs verification
  const liveCompare = useMemo(() => {
    if (!hasVerified) return null;
    const res123 = runSeededSimulations({
      seed: experiment.seed,
      pattern: '123',
      sequenceLength: 1000,
      numSimulations: 500,
      runNumber: verifyRun,
      streamName: 'overlap-verify-123',
      maxInspectableSamples: 1,
    });
    const res111 = runSeededSimulations({
      seed: experiment.seed,
      pattern: '111',
      sequenceLength: 1000,
      numSimulations: 500,
      runNumber: verifyRun,
      streamName: 'overlap-verify-111',
      maxInspectableSamples: 1,
    });
    return { res123, res111 };
  }, [hasVerified, experiment.seed, verifyRun]);

  useEffect(() => {
    if (!isPlayingDemo) return;
    if (reducedMotion) {
      setSceneState((prev) => ({
        choice: prev?.choice ?? null,
        demoStep: 3,
        isPlayingDemo: false,
        verifyRun: prev?.verifyRun ?? 1,
        hasVerified: prev?.hasVerified ?? false,
      }));
      return;
    }

    const timer = window.setInterval(() => {
      setSceneState((prev) => {
        const cur = prev?.demoStep ?? 0;
        if (cur >= 3) {
          return {
            choice: prev?.choice ?? null,
            demoStep: 3,
            isPlayingDemo: false,
            verifyRun: prev?.verifyRun ?? 1,
            hasVerified: prev?.hasVerified ?? false,
          };
        }
        return {
          choice: prev?.choice ?? null,
          demoStep: cur + 1,
          isPlayingDemo: true,
          verifyRun: prev?.verifyRun ?? 1,
          hasVerified: prev?.hasVerified ?? false,
        };
      });
    }, 950);

    return () => window.clearInterval(timer);
  }, [isPlayingDemo, reducedMotion, setSceneState]);

  const handleGuess = (picked: PuzzleChoice) => {
    markCompleted();
    setSceneState((prev) => ({
      choice: picked,
      demoStep: reducedMotion ? 3 : 1,
      isPlayingDemo: !reducedMotion,
      verifyRun: prev?.verifyRun ?? 1,
      hasVerified: prev?.hasVerified ?? false,
    }));
  };

  const isCorrect = choice === '123';

  return (
    <article className="space-y-7">
      <header className="space-y-3">
        <SceneTitle eyebrow="بخش ۳ · معمای پنجره‌های لغزان">
          بین <span className="type-mono-num text-sky-300">123</span> و{' '}
          <span className="type-mono-num text-amber-300">111</span> کدام برنده می‌شود؟
        </SceneTitle>
        <NarrativeText>
          در یک جایگاهِ تکی، شانسِ دیدن{' '}
          <span className="type-mono-num text-sky-300 font-semibold">123</span> و{' '}
          <span className="type-mono-num text-amber-300 font-semibold">111</span> دقیقاً برابر و{' '}
          <strong className="text-[#F4F1EA]">۱ در ۱٬۰۰۰</strong> است. حالا در صدها رشته ۱٬۰۰۰ رقمیِ تصادفی، کدام‌یک در رشته‌های بیشتری ظاهر می‌شود؟
        </NarrativeText>
      </header>

      {/* Prediction Step */}
      <section aria-label="حدس درباره ۱۱۱ و ۱۲۳" className="space-y-4">
        <div className="space-y-1">
          <ScenePrompt>پیش از دیدن جواب، کدام گزینه را انتخاب می‌کنی؟</ScenePrompt>
          <InstructionHint>
            دقت کن که هر دو الگو سه رقمی هستند و رقم‌ها مستقل انتخاب می‌شوند.
          </InstructionHint>
        </div>

        <ChoiceGroup
          label="انتخاب بین ۱۲۳ و ۱۱۱"
          options={PUZZLE_OPTIONS.map((opt) => ({
            ...opt,
            state:
              choice === null
                ? 'neutral'
                : opt.id === '123'
                ? choice === '123'
                  ? 'correct'
                  : 'neutral'
                : choice === opt.id
                ? 'incorrect'
                : 'neutral',
          }))}
          selectedId={choice}
          onSelect={handleGuess}
          columns={3}
        />
      </section>

      {/* Visual Reveal & Interactive Overlap Proof */}
      <ProgressiveReveal show={choice !== null} reducedMotion={reducedMotion}>
        <div data-testid="overlap-puzzle-reveal" className="space-y-5">
          <DiscoveryHighlight
            tone={isCorrect ? 'correct' : 'discovery'}
            title={
              isCorrect
                ? 'آفرین! 123 واقعاً شانس بیشتری دارد.'
                : 'غافلگیرکننده است: 123 در رشته‌های بیشتری پیدا می‌شود!'
            }
          >
            <p>
              در رشته‌های ۱٬۰۰۰ رقمی، <span className="type-mono-num text-sky-300 font-semibold">123</span> حدود{' '}
              <strong>{formatPercentFa(stats.prob123, 1)}</strong> اوقات دست‌کم یک بار ظاهر می‌شود، اما{' '}
              <span className="type-mono-num text-amber-300 font-semibold">111</span> فقط{' '}
              <strong>{formatPercentFa(stats.prob111, 1)}</strong> اوقات! دلیلش هم‌نشینی و{' '}
              <strong>هم‌پوشانی با خودش</strong> است.
            </p>
          </DiscoveryHighlight>

          {/* Animated Side-by-Side Comparison Tracks */}
          <section
            aria-label="مقایسه بصری هم‌پوشانی"
            className="rounded-2xl stage-well p-4 sm:p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-medium text-[#F4F1EA]">
                ببین چرا <span className="type-mono-num text-amber-300">111</span> با خودش گره می‌خورد:
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSceneState((prev) => ({
                      choice: prev?.choice ?? '123',
                      demoStep: (prev?.demoStep ?? 0) >= 3 ? 0 : (prev?.demoStep ?? 0),
                      isPlayingDemo: !(prev?.isPlayingDemo ?? false),
                      verifyRun: prev?.verifyRun ?? 1,
                      hasVerified: prev?.hasVerified ?? false,
                    }));
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-400 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-300 min-h-[38px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
                >
                  {isPlayingDemo ? (
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{isPlayingDemo ? 'توقف' : 'پخش انیمیشن'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSceneState((prev) => ({
                      choice: prev?.choice ?? '123',
                      demoStep: ((prev?.demoStep ?? 0) + 1) % 4,
                      isPlayingDemo: false,
                      verifyRun: prev?.verifyRun ?? 1,
                      hasVerified: prev?.hasVerified ?? false,
                    }));
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#111726] px-3 py-1.5 text-xs text-[#F4F1EA] hover:border-slate-500 min-h-[38px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                >
                  <SkipForward className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                  <span>قدم بعدی ({formatFaNumber(demoStep)} از ۳)</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {/* Track 123 */}
              <div className="rounded-xl border border-sky-400/30 bg-[#0A0E17] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="type-mono-num font-bold text-sky-300 text-sm">
                    123
                  </span>
                  <span className="text-sky-300 font-bold tabular-nums">
                    {formatPercentFa(stats.prob123, 1)}
                  </span>
                </div>
                <div dir="ltr" className="flex items-center justify-center gap-0.5 font-mono text-sm">
                  {TRACK_123_DIGITS.split('').map((d, idx) => {
                    const hit1 = demoStep >= 1 && idx >= 2 && idx <= 4;
                    const hit2 = demoStep >= 3 && idx >= 8 && idx <= 10;
                    const isWindow = hit1 || hit2;
                    return (
                      <span
                        key={idx}
                        className={`inline-flex h-7 w-6 items-center justify-center rounded transition-colors ${
                          isWindow
                            ? 'bg-sky-400 text-slate-950 font-bold'
                            : 'bg-[#111726] text-[#939CAD]'
                        }`}
                      >
                        {d}
                      </span>
                    );
                  })}
                </div>
                <p className="text-xs text-[#C7CDD8] leading-relaxed">
                  {demoStep >= 2 ? (
                    <>
                      بعد از <span className="type-mono-num text-sky-300">3</span>، هیچ{' '}
                      <span className="type-mono-num text-sky-300">123</span> تازه‌ای نمی‌تواند از وسطِ قبلی شروع شود؛ پس رخدادها بین رشته‌های بیشتری پخش می‌شوند.
                    </>
                  ) : (
                    <>
                      روی رقم <span className="type-mono-num text-sky-300">3</span> تمام می‌شود و با خودش هم‌پوشانی نمی‌سازد.
                    </>
                  )}
                </p>
              </div>

              {/* Track 111 */}
              <div className="rounded-xl border border-amber-400/30 bg-[#0A0E17] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="type-mono-num font-bold text-amber-300 text-sm">
                    111
                  </span>
                  <span className="text-amber-300 font-bold tabular-nums">
                    {formatPercentFa(stats.prob111, 1)}
                  </span>
                </div>
                <div dir="ltr" className="flex items-center justify-center gap-0.5 font-mono text-sm">
                  {TRACK_111_DIGITS.split('').map((d, idx) => {
                    const hit1 = demoStep >= 1 && idx >= 2 && idx <= 4;
                    const hit2Overlap = demoStep >= 2 && idx >= 3 && idx <= 5;
                    const hit3 = demoStep >= 3 && idx >= 10 && idx <= 12;
                    return (
                      <span
                        key={idx}
                        className={`inline-flex h-7 w-6 items-center justify-center rounded transition-colors ${
                          hit2Overlap && hit1
                            ? 'bg-amber-300 text-slate-950 font-bold ring-2 ring-[#F4F1EA]'
                            : hit1 || hit2Overlap || hit3
                            ? 'bg-amber-400 text-slate-950 font-bold'
                            : 'bg-[#111726] text-[#939CAD]'
                        }`}
                      >
                        {d}
                      </span>
                    );
                  })}
                </div>
                <p className="text-xs text-[#C7CDD8] leading-relaxed">
                  {demoStep >= 2 ? (
                    <>
                      نگاه کن! در <span className="type-mono-num text-amber-300">1111</span> دو بار{' '}
                      <span className="type-mono-num text-amber-300">111</span> روی هم می‌افتند. رخدادها خوشه‌ای می‌شوند، پس رشته‌های بیشتری بی‌نصیب می‌مانند!
                    </>
                  ) : (
                    <>
                      وقتی <span className="type-mono-num text-amber-300">111</span> می‌آید، اگر رقم بعدی هم{' '}
                      <span className="type-mono-num text-amber-300">1</span> باشد فوراً یک{' '}
                      <span className="type-mono-num text-amber-300">111</span> دیگر بغل دستش ساخته می‌شود.
                    </>
                  )}
                </p>
              </div>
            </div>

            {/* Optional Live 500-Trial Monte Carlo Verification */}
            <div className="border-t border-slate-800/70 pt-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-[#C7CDD8]">
                  می‌خواهی در عمل هم ببینی؟ هر دو را جداگانه در ۵۰۰ رشته ۱٬۰۰۰ رقمی امتحان کن:
                </span>
                <button
                  type="button"
                  onClick={() => {
                    markCompleted();
                    setSceneState((prev) => ({
                      choice: prev?.choice ?? '123',
                      demoStep: prev?.demoStep ?? 3,
                      isPlayingDemo: false,
                      verifyRun: hasVerified ? (prev?.verifyRun ?? 1) + 1 : 1,
                      hasVerified: true,
                    }));
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/14 px-3.5 py-2 text-xs font-medium text-emerald-200 hover:bg-emerald-500/24 min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {hasVerified
                      ? `آزمایش تازه با ۵۰۰ رشته (نوبت ${formatFaNumber(verifyRun)})`
                      : 'آزمایش واقعی با ۵۰۰ رشته'}
                  </span>
                </button>
              </div>

              {liveCompare && (
                <div className="rounded-xl stage-surface p-4 animate-soft-reveal">
                  <VisualComparison
                    title={`نتیجه واقعی در ۵۰۰ رشته ۱٬۰۰۰ رقمی (نوبت ${formatFaNumber(verifyRun)}):`}
                    rows={[
                      {
                        id: 'sim-123',
                        label: 'رشته‌های حاوی 123 (نظری: ۶۳٫۲٪)',
                        valueLabel: `${formatFaNumber(liveCompare.res123.successCount)} از ۵۰۰ (${formatPercentFa(
                          liveCompare.res123.observedFrequency,
                          1
                        )})`,
                        percent: liveCompare.res123.observedFrequency * 100,
                        tone: 'active',
                      },
                      {
                        id: 'sim-111',
                        label: 'رشته‌های حاوی 111 (نظری: ۵۹٫۴٪)',
                        valueLabel: `${formatFaNumber(liveCompare.res111.successCount)} از ۵۰۰ (${formatPercentFa(
                          liveCompare.res111.observedFrequency,
                          1
                        )})`,
                        percent: liveCompare.res111.observedFrequency * 100,
                        tone: 'discovery',
                      },
                    ]}
                  />
                </div>
              )}
            </div>
          </section>

          <OptionalDeepDive label="پشت صحنه ریاضی: چرا فرمول ساده اینجا خطا می‌زند؟">
            <p>
              اگر فرض کنیم ۹۹۸ پنجره سه‌رقمی از هم مستقل‌اند، فرمول{' '}
              <span className="type-mono-num text-sky-300">1 - (1 - 1/1000)^998</span> برای هر دو حدود{' '}
              <strong className="text-[#F4F1EA]">{formatPercentFa(stats.naiveApprox, 2)}</strong>{' '}
              می‌دهد. اما پنجره‌های کنار هم مستقل نیستند؛ وقتی دو رقم آخرِ پنجره قبلی{' '}
              <span className="type-mono-num">11</span> باشد، پنجره بعدی از نیمه‌راه آماده است.
            </p>
            <p>
              توجه کن که <strong>میانگین تعداد دفعاتِ رخداد</strong> برای هر دو یکسان است (حدود{' '}
              <strong className="text-[#F4F1EA]">۰٫۹۹۸</strong> بار در ۱٬۰۰۰ رقم)؛ تفاوت فقط در این است که{' '}
              <span className="type-mono-num text-amber-300">111</span> تمایل دارد خوشه‌ای کنار هم بیفتد و در نتیجه رشته‌های کمتری را لمس کند.
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  experimentActions.setActiveDigitPattern('123');
                  experimentActions.setProbConfig({
                    ...experiment.probConfig,
                    patternLength: 3,
                    sequenceLength: 1000,
                  });
                  goToScene('ch2-digits-scale');
                }}
                className="rounded-lg border border-sky-400/40 bg-sky-500/14 px-3 py-1.5 text-xs font-medium text-sky-200 hover:bg-sky-500/24 min-h-[38px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                امتحان <span className="type-mono-num mx-0.5">123</span> در آزمایشگاه قبلی
              </button>
              <button
                type="button"
                onClick={() => {
                  experimentActions.setActiveDigitPattern('111');
                  experimentActions.setProbConfig({
                    ...experiment.probConfig,
                    patternLength: 3,
                    sequenceLength: 1000,
                  });
                  goToScene('ch2-digits-scale');
                }}
                className="rounded-lg border border-amber-400/40 bg-amber-400/14 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-400/24 min-h-[38px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                امتحان <span className="type-mono-num mx-0.5">111</span> در آزمایشگاه قبلی
              </button>
            </div>
          </OptionalDeepDive>
        </div>
      </ProgressiveReveal>

      <ScientificBoundaryNote title="مرزِ رشته‌های متناهی">
        <p>
          چه با سکه و چه با ده رقم، حتی در ۱۰٬۰۰۰ یا ۱٬۰۰۰٬۰۰۰ رقم هم احتمالِ پیدا نشدن هرگز دقیقاً صفر نمی‌شود. تا وقتی رشته متناهی است، تضمینِ ۱۰۰٪ وجود ندارد.
        </p>
      </ScientificBoundaryNote>

      <SceneContinue
        label={sceneMeta.continueLabel ?? 'حالا بی‌نهایت را وارد کنیم'}
        variant={choice ? 'primary' : 'subtle'}
        promptText={
          <span>
            پس کی مرزِ احتمال به یک قاعده تازه می‌رسد؟ وقت آن است ببینیم{' '}
            <strong className="text-sky-300">بی‌نهایت</strong> دقیقاً چه چیزی را عوض می‌کند.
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

export default Ch2DigitsOverlapScene;
