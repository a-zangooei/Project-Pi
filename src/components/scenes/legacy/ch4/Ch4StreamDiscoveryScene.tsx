import React from 'react';
import { ArrowLeft, Search } from 'lucide-react';
import type { SceneComponentProps } from '../../../../experience/types';
import { DEFAULT_STREAM_TARGET_PATTERN } from '../../../../lib/infinityLab';
import {
  NarrativeText,
  ScenePrompt,
  SceneTitle,
} from '../../../stage/NarrativeBlock';
import { ProgressiveReveal } from '../../../stage/ProgressiveReveal';
import {
  ChoiceGroup,
  type ChoiceOption,
} from '../../../stage/InteractionPrimitives';

type FiniteAnswer = 'guaranteed' | 'possible-not-guaranteed';
type InfiniteAnswer = 'almost-sure' | 'no-exception-imaginable';

interface Ch4DiscoveryState {
  finiteAnswer: FiniteAnswer | null;
  infiniteAnswer: InfiniteAnswer | null;
}

const FINITE_OPTIONS: readonly ChoiceOption<FiniteAnswer>[] = [
  {
    id: 'guaranteed',
    label: 'بله، حتماً دست‌کم یک بار ظاهر می‌شود',
  },
  {
    id: 'possible-not-guaranteed',
    label: 'ممکن است ظاهر شود و ممکن است نشود',
  },
];

const INFINITE_OPTIONS: readonly ChoiceOption<InfiniteAnswer>[] = [
  {
    id: 'almost-sure',
    label: 'با احتمالِ ۱ («تقریباً به‌طور قطع») ظاهر می‌شود',
  },
  {
    id: 'no-exception-imaginable',
    label: 'هیچ دنباله بی‌نهایتی بدون آن حتی قابل تصور نیست',
  },
];

const Ch4StreamDiscoveryScene: React.FC<SceneComponentProps<Ch4DiscoveryState>> = ({
  sceneMeta,
  experiment,
  experimentActions,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
  reducedMotion,
}) => {
  const finiteAnswer = sceneState?.finiteAnswer ?? null;
  const infiniteAnswer = sceneState?.infiniteAnswer ?? null;
  const bothAnswered = finiteAnswer !== null && infiniteAnswer !== null;

  const carriedPattern =
    experiment.streamTargetPattern && experiment.streamTargetPattern.length > 0
      ? experiment.streamTargetPattern
      : DEFAULT_STREAM_TARGET_PATTERN;

  const answerFinite = (val: FiniteAnswer) => {
    if (infiniteAnswer !== null) markCompleted();
    setSceneState({ finiteAnswer: val, infiniteAnswer });
  };

  const answerInfinite = (val: InfiniteAnswer) => {
    markCompleted();
    setSceneState({ finiteAnswer, infiniteAnswer: val });
  };

  return (
    <article className="space-y-7">
      <header className="space-y-2.5">
        <SceneTitle eyebrow="جمع‌بندی و پل به عدد پی">
          متناهی در برابر بی‌نهایت
        </SceneTitle>
        <NarrativeText>
          قبل از آنکه سراغ عدد π برویم، این دو جمله کوتاه را محک بزن تا ببینیم مرزِ بین «خیلی بلند» و «بی‌نهایت» کاملاً جا افتاده یا نه.
        </NarrativeText>
      </header>

      {/* Lightweight 2-question understanding check */}
      <section aria-label="بررسی درک تفاوت متناهی و بی‌نهایت" className="rounded-2xl stage-well p-4 sm:p-6 space-y-6">
        <div className="space-y-3">
          <ScenePrompt>
            ۱. در یک دنباله تصادفیِ <span className="text-sky-300">۱۰۰٬۰۰۰ رقمی (متناهی)</span>، آیا الگوی{' '}
            <span className="type-mono-num text-amber-300">800102</span> حتماً ظاهر می‌شود؟
          </ScenePrompt>
          <ChoiceGroup
            label="پرسش درباره دنباله متناهی"
            columns={2}
            selectedId={finiteAnswer}
            onSelect={answerFinite}
            options={FINITE_OPTIONS.map((opt) => ({
              ...opt,
              state:
                finiteAnswer === null
                  ? 'neutral'
                  : opt.id === 'possible-not-guaranteed'
                  ? 'correct'
                  : finiteAnswer === opt.id
                  ? 'incorrect'
                  : 'neutral',
            }))}
          />
          {finiteAnswer !== null && (
            <p className="text-xs sm:text-sm text-[#C7CDD8] leading-relaxed animate-soft-reveal">
              {finiteAnswer === 'possible-not-guaranteed'
                ? 'دقیقاً. در هر طول متناهی — حتی یک میلیارد رقم — احتمالِ پیدا نشدن هنوز اکیداً بزرگ‌تر از صفر است.'
                : 'نه کاملاً! در هر دنباله متناهی، هرچقدر هم بلند باشد، ممکن است یک الگوی مشخص هنوز رخ نداده باشد.'}
            </p>
          )}
        </div>

        <div className="border-t border-slate-800/70 pt-5 space-y-3">
          <ScenePrompt>
            ۲. در یک دنباله <span className="text-amber-300">بی‌نهایت</span> از رقم‌های تصادفیِ مستقل و هم‌شانس، کدام جمله دقیق‌تر است؟
          </ScenePrompt>
          <ChoiceGroup
            label="پرسش درباره دنباله بی‌نهایت"
            columns={2}
            selectedId={infiniteAnswer}
            onSelect={answerInfinite}
            options={INFINITE_OPTIONS.map((opt) => ({
              ...opt,
              state:
                infiniteAnswer === null
                  ? 'neutral'
                  : opt.id === 'almost-sure'
                  ? 'correct'
                  : infiniteAnswer === opt.id
                  ? 'incorrect'
                  : 'neutral',
            }))}
          />
          {infiniteAnswer !== null && (
            <p className="text-xs sm:text-sm text-[#C7CDD8] leading-relaxed animate-soft-reveal">
              {infiniteAnswer === 'almost-sure' ? (
                'درست است. با احتمالِ ۱ («تقریباً به‌طور قطع») ظاهر می‌شود — با وجود اینکه دنباله‌های استثنایی مثل تکرارِ بی‌نهایتِ رقم ۲ از نظر منطقی قابل تصورند.'
              ) : (
                <>
                  ظرافت مهم همین‌جاست: دنباله بی‌نهایتِ{' '}
                  <span className="type-mono-num text-amber-300">222222…</span>{' '}
                  از نظر منطقی قابل تصور است و هیچ ۷ یا ۸ ندارد، اما احتمالِ ساخته شدنش در انتخابِ تصادفیِ مستقل دقیقاً صفر است.
                </>
              )}
            </p>
          )}
        </div>

        {/* Concise side-by-side comparison summary */}
        <div className="border-t border-slate-800/70 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm leading-relaxed">
          <div className="space-y-1">
            <h3 className="font-semibold text-sky-300">دنباله تصادفیِ متناهی</h3>
            <p className="text-[#C7CDD8]">
              هرچقدر بلندتر شود، احتمالِ دیدنِ الگو بالاتر می‌رود؛ اما احتمالِ ندیدن هیچ‌وقت دقیقاً صفر نمی‌شود.
            </p>
          </div>
          <div className="space-y-1 sm:border-r sm:border-slate-800/70 sm:pr-4">
            <h3 className="font-semibold text-amber-300">دنباله تصادفیِ بی‌نهایت (مستقل و یکنواخت)</h3>
            <p className="text-[#C7CDD8]">
              هر الگوی محدودِ مشخص با <strong>احتمالِ ۱</strong> («تقریباً به‌طور قطع») ظاهر می‌شود.
            </p>
          </div>
        </div>
      </section>

      {/* Unanswered bridge curiosity question to Chapter 5 (Pi) */}
      <ProgressiveReveal show={true} reducedMotion={reducedMotion}>
        <section
          aria-label="پرسش پیوند به بخش عدد پی"
          data-testid="ch4-pi-bridge"
          className="rounded-2xl border border-amber-400/30 bg-[#111726]/70 px-5 py-7 sm:px-8 sm:py-9 text-center space-y-5"
        >
          <p className="text-xs font-medium text-amber-300">یک علامت سؤالِ مهم برای بخش بعد</p>
          <h2 className="text-xl sm:text-2xl font-bold text-[#F4F1EA] leading-relaxed text-balance max-w-2xl mx-auto">
            اگر این نتیجه برای دنباله‌های تصادفیِ بی‌نهایت درست است، آیا خودکار می‌توانیم همین حرف را درباره رقم‌های عدد π هم بزنیم؟
          </h2>
          <p className="text-sm text-[#939CAD] max-w-lg mx-auto leading-relaxed">
            یادت باشد رقم‌های عدد π با پرتاب تاس یا قرعه‌کشی تولید نمی‌شوند — هر رقمش از یک تعریفِ دقیقِ هندسی و ریاضی بیرون می‌آید.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                markCompleted();
                goNext();
              }}
              className={`inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm sm:text-base font-semibold transition-colors min-h-[48px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                bothAnswered
                  ? 'bg-sky-400 text-slate-950 hover:bg-sky-300'
                  : 'border border-sky-400/60 bg-sky-500/15 text-[#F4F1EA] hover:bg-sky-500/25'
              }`}
            >
              <span>{sceneMeta.continueLabel ?? 'حالا نوبت بررسی عدد π است'}</span>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => {
                markCompleted();
                experimentActions.investigatePatternInPi(carriedPattern);
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-[#0A0E17] px-4 py-3 text-xs sm:text-sm font-medium text-[#C7CDD8] hover:border-amber-400/60 hover:text-[#F4F1EA] transition-colors whitespace-nowrap min-h-[48px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <Search className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              <span>
                بررسی <span className="type-mono-num text-amber-300 mx-0.5">{carriedPattern}</span> در عدد π
              </span>
            </button>
          </div>
        </section>
      </ProgressiveReveal>
    </article>
  );
};

export default Ch4StreamDiscoveryScene;
