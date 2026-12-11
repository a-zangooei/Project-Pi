import React, { useMemo } from 'react';
import { AlertCircle, Check, HelpCircle, RotateCcw } from 'lucide-react';
import type { SceneComponentProps } from '../../../experience/types';
import { STORY_BEAT } from '../../../experience/storyFlow';
import { usePiDigits } from '../../../data/usePiDigits';
import {
  buildNonNormalIrrationalDigits,
  buildRepeatingDigitSequence,
  PI_OPENING_DIGITS,
} from '../../../lib/investigationLab';
import { findAllMatchIndices } from '../../../lib/piSearch';
import { formatFaNumber } from '../../../lib/persianFormat';
import {
  ExperimentBox,
  StoryScene,
  type ChoiceOption,
} from '../../stage';

type NormalityGuess =
  | 'suspected-unproven'
  | 'irrational-guarantees'
  | 'fixed-means-no';

type SequenceKindId = 'repeating' | 'irrational-non-normal' | 'pi';

interface Ch5NormalityState {
  guess: NormalityGuess | null;
  activeExample: SequenceKindId;
  probeDigit: string;
  beat: number;
}

const GUESS_OPTIONS: readonly ChoiceOption<NormalityGuess>[] = [
  {
    id: 'suspected-unproven',
    label: 'احتمالاً بله و شواهد زیادی هست، اما هنوز در ریاضیات اثبات نشده است',
  },
  {
    id: 'irrational-guarantees',
    label: 'بله — چون π گنگ و بی‌پایان است، پس حتماً همهٔ رشته‌های محدود را دارد',
  },
  {
    id: 'fixed-means-no',
    label: 'نه — چون π عدد ثابتی است هیچ‌وقت همهٔ رشته‌های ممکن را نمی‌سازد',
  },
];

const PROBE_CHOICES = ['7', '2', '0', '101', '123'] as const;

const EXAMPLE_META: ReadonlyArray<{
  id: SequenceKindId;
  title: string;
  prefix: string;
  irrationalLabel: string;
  normalLabel: string;
  summary: string;
}> = [
  {
    id: 'repeating',
    title: '۱. گویا و تکراری',
    prefix: '0.',
    irrationalLabel: 'گنگ نیست (تکراری)',
    normalLabel: 'نرمال نیست',
    summary: 'بی‌پایان است، اما فقط شش رقم ۱، ۴، ۲، ۸، ۵ و ۷ مدام تکرار می‌شوند.',
  },
  {
    id: 'irrational-non-normal',
    title: '۲. گنگِ غیرنرمال',
    prefix: '0.',
    irrationalLabel: 'گنگ است (بی‌پایان و غیرتکراری)',
    normalLabel: 'نرمال نیست!',
    summary:
      'با اینکه هرگز تکرار نمی‌شود و تمام نمی‌شود، فقط از ۰ و ۱ ساخته شده و هرگز رقم ۲ یا ۷ ندارد!',
  },
  {
    id: 'pi',
    title: '۳. عدد π',
    prefix: '3.',
    irrationalLabel: 'گنگ است (اثبات‌شده)',
    normalLabel: 'نرمال‌بودن اثبات نشده',
    summary:
      'می‌دانیم پایان و دورهٔ تناوب ندارد؛ شواهد نشان می‌دهد بسیار متوازن است، اما وجود همهٔ رشته‌ها هنوز ثابت نشده.',
  },
];

const Ch5PiNormalityQuestionScene: React.FC<SceneComponentProps<Ch5NormalityState>> = ({
  sceneMeta,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
  reducedMotion,
}) => {
  const guess = sceneState?.guess ?? null;
  const activeExample = sceneState?.activeExample ?? 'irrational-non-normal';
  const probeDigit = sceneState?.probeDigit ?? '7';
  const beat = sceneState?.beat ?? STORY_BEAT.PREDICT;

  const { digits: loadedPiDigits, isLoading, error, retry } = usePiDigits({ enabled: true });
  const piSample1000 = loadedPiDigits ? loadedPiDigits.slice(0, 1000) : null;

  const sampleSequences = useMemo<{
    repeating: string;
    'irrational-non-normal': string;
    pi: string | null;
  }>(
    () => ({
      repeating: buildRepeatingDigitSequence('142857', 1000),
      'irrational-non-normal': buildNonNormalIrrationalDigits(1000),
      pi: piSample1000,
    }),
    [piSample1000]
  );

  const probeResults = useMemo(() => {
    const out: Record<SequenceKindId, { count: number; firstPos1: number | null } | null> = {
      repeating: null,
      'irrational-non-normal': null,
      pi: null,
    };

    for (const id of ['repeating', 'irrational-non-normal', 'pi'] as const) {
      const seq = sampleSequences[id];
      if (!seq) continue;
      const matches = findAllMatchIndices(seq, probeDigit);
      out[id] = {
        count: matches.length,
        firstPos1: matches.length > 0 ? matches[0] + 1 : null,
      };
    }
    return out;
  }, [sampleSequences, probeDigit]);

  const updateState = (partial: Partial<Ch5NormalityState>, markDone = false) => {
    if (markDone) markCompleted();
    setSceneState({
      guess: partial.guess !== undefined ? partial.guess : guess,
      activeExample: partial.activeExample ?? activeExample,
      probeDigit: partial.probeDigit ?? probeDigit,
      beat: partial.beat ?? beat,
    });
  };

  const visual = (
    <div className="space-y-4">
      {/* Simple definition banner for "Normal number in base 10" */}
      <div className="rounded-xl border border-sky-400/35 bg-sky-500/8 p-4 space-y-1.5">
        <p className="text-xs sm:text-sm font-semibold text-sky-300">
          اسم علمی این پرسش: «عدد نرمال در مبنای ۱۰»
        </p>
        <p className="text-xs sm:text-sm text-[#F4F1EA] leading-relaxed">
          اگر در ارقام بعد از ممیز یک عدد، هر رقم (۰ تا ۹) در درازمدت سهم برابر (۱۰٪)، هر دوتایی
          سهم برابر (۱٪)، و به‌طور کلی <strong>هر الگوی محدودِ هم‌طول با فراوانی یکسان</strong> ظاهر
          شود، می‌گوییم آن عدد در مبنای ۱۰ <strong>نرمال</strong> است.
        </p>
      </div>

      {error && !loadedPiDigits && (
        <div
          role="alert"
          className="rounded-xl border border-rose-400/35 bg-rose-500/10 p-3 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-100"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={retry}
            className="inline-flex items-center gap-1 rounded-lg bg-rose-400 px-3 py-1.5 font-semibold text-slate-950"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>تلاش دوباره</span>
          </button>
        </div>
      )}

      {/* 3-card interactive comparison separating irrational vs normal */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {EXAMPLE_META.map((item) => {
          const selected = activeExample === item.id;
          const res = probeResults[item.id];
          const seq = sampleSequences[item.id];
          const sampleSlice = (seq ?? PI_OPENING_DIGITS).slice(0, 28);

          return (
            <button
              key={item.id}
              type="button"
              data-testid={`ch5-normality-card-${item.id}`}
              aria-pressed={selected}
              onClick={() =>
                updateState(
                  {
                    activeExample: item.id,
                    guess: guess ?? 'suspected-unproven',
                    beat: Math.max(beat, STORY_BEAT.DISCOVERY),
                  },
                  true
                )
              }
              className={`rounded-xl border p-4 text-right space-y-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                selected
                  ? 'border-sky-400/80 bg-sky-500/10'
                  : 'border-slate-800 bg-[#070A12] hover:border-slate-600'
              }`}
            >
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#F4F1EA]">{item.title}</p>
                <p dir="ltr" className="font-mono text-xs text-amber-300 tracking-wider truncate">
                  {item.prefix}
                  {sampleSlice}…
                </p>
              </div>

              <div className="space-y-1 text-[11px] text-[#939CAD]">
                <p className="flex items-center gap-1.5">
                  {item.id === 'repeating' ? (
                    <AlertCircle className="h-3.5 w-3.5 text-rose-300 shrink-0" aria-hidden="true" />
                  ) : (
                    <Check className="h-3.5 w-3.5 text-emerald-300 shrink-0" aria-hidden="true" />
                  )}
                  <span className="text-[#C7CDD8]">{item.irrationalLabel}</span>
                </p>
                <p className="flex items-center gap-1.5">
                  {item.id === 'pi' ? (
                    <HelpCircle className="h-3.5 w-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="h-3.5 w-3.5 text-rose-300 shrink-0" aria-hidden="true" />
                  )}
                  <span className="text-[#C7CDD8]">{item.normalLabel}</span>
                </p>
              </div>

              <div className="border-t border-slate-800/80 pt-2 text-xs tabular-nums">
                {seq && res ? (
                  <>
                    <span className="text-[#939CAD]">
                      در {formatFaNumber(seq.length)} رقم اول{' '}
                      <span dir="ltr" className="font-mono text-[#F4F1EA]">
                        {probeDigit}
                      </span>
                      :{' '}
                    </span>
                    <strong className={res.count > 0 ? 'text-emerald-300' : 'text-rose-300'}>
                      {res.count > 0 ? `${formatFaNumber(res.count)} بار` : '۰ بار (نیست!)'}
                    </strong>
                  </>
                ) : (
                  <span className="text-[#939CAD]">
                    {isLoading ? 'در حال بارگذاری ۱٬۰۰۰ رقم π…' : 'دادهٔ ۱٬۰۰۰ رقمی π در دسترس نیست'}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected example explanation */}
      {(() => {
        const selectedMeta = EXAMPLE_META.find((e) => e.id === activeExample) ?? EXAMPLE_META[1];
        return (
          <div className="rounded-xl border border-slate-800 bg-[#070A12] px-4 py-3 text-xs sm:text-sm text-[#C7CDD8] leading-relaxed">
            <strong className="text-[#F4F1EA]">{selectedMeta.title}: </strong>
            {selectedMeta.summary}
          </div>
        );
      })()}
    </div>
  );

  const controls = (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs text-[#939CAD]">یک الگو را در هر سه عدد امتحان کن:</span>
      {PROBE_CHOICES.map((choice) => {
        const active = probeDigit === choice;
        return (
          <button
            key={choice}
            type="button"
            data-testid={`ch5-normality-probe-${choice}`}
            aria-pressed={active}
            onClick={() =>
              updateState(
                {
                  probeDigit: choice,
                  guess: guess ?? 'suspected-unproven',
                  beat: Math.max(beat, STORY_BEAT.DISCOVERY),
                },
                true
              )
            }
            className={`rounded-lg border px-3.5 py-2 font-mono text-xs sm:text-sm tabular-nums transition-colors min-h-[42px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
              active
                ? 'border-amber-400 bg-amber-400/18 text-amber-200 font-bold'
                : 'border-slate-700 bg-[#070A12] text-[#C7CDD8] hover:border-slate-500'
            }`}
          >
            {choice}
          </button>
        );
      })}
    </div>
  );

  const nonNormalMissingDigit =
    (probeResults['irrational-non-normal']?.count ?? 0) === 0;

  return (
    <StoryScene
      eyebrow="فصل ۵ · پرسش بزرگ"
      question="یک سؤال بزرگ‌تر"
      lead="اگر به ارقام بی‌شمارِ π نگاه کنیم، دیگر فقط دربارهٔ «۱۲۳۴۵» یا «۷۷۷۷۷۷» نمی‌پرسیم — سؤال اصلی این است: آیا همهٔ رشته‌های محدود در π حضور دارند؟"
      beat={beat}
      onBeatChange={(nextBeat) =>
        setSceneState((prev) => ({
          guess: prev?.guess ?? null,
          activeExample: prev?.activeExample ?? 'irrational-non-normal',
          probeDigit: prev?.probeDigit ?? '7',
          beat: nextBeat,
        }))
      }
      prediction={{
        heading: 'آیا ممکن است تمام رشته‌های محدود ارقام، در π وجود داشته باشند؟',
        options: GUESS_OPTIONS.map((opt) => ({
          ...opt,
          state:
            guess === null
              ? 'neutral'
              : opt.id === 'suspected-unproven'
              ? 'correct'
              : guess === opt.id
              ? 'incorrect'
              : 'neutral',
        })),
        selectedId: guess,
        advanceOnSelect: false,
        onSelect: (picked) =>
          updateState({
            guess: picked,
            beat: Math.max(beat, STORY_BEAT.EXPERIMENT),
          }),
        columns: 1,
      }}
      experimentHeading={null}
      experiment={
        <ExperimentBox
          goal="مقایسهٔ سه عددِ بی‌پایان: چرا «گنگ‌بودن» به‌معنای داشتنِ همه‌چیز نیست؟"
          prompt="به عدد دوم (۰٫۱۰۱۰۰۱۰۰۰۱…) نگاه کن: بی‌پایان و غیرتکراری (گنگ) است، اما هیچ‌وقت رقم ۷ یا ۲ ندارد!"
          visual={visual}
          controls={controls}
          result={
            nonNormalMissingDigit ? (
              <span>
                دیدی؟ عدد <span dir="ltr" className="font-mono text-[#F4F1EA]">0.1010010001…</span>{' '}
                هم بی‌پایان و هم غیرتکراری (گنگ) است — ولی الگوی{' '}
                <span dir="ltr" className="font-mono text-rose-300 font-bold">
                  {probeDigit}
                </span>{' '}
                <strong>هرگز</strong> در آن ظاهر نمی‌شود! پس گنگ‌بودنِ π نرمال‌بودنش را ثابت
                نمی‌کند.
              </span>
            ) : (
              <span>
                الگوی <span dir="ltr" className="font-mono text-amber-300">{probeDigit}</span> فقط با
                ۰ و ۱ ساخته شده و در عدد گنگِ دوم آمد؛ حالا <span dir="ltr" className="font-mono text-amber-300">7</span>{' '}
                یا <span dir="ltr" className="font-mono text-amber-300">2</span> را بزن تا ببینی چطور
                هیچ‌وقت ظاهر نمی‌شوند.
              </span>
            )
          }
          resultTone={nonNormalMissingDigit ? 'discovery' : 'active'}
        />
      }
      result={null}
      discoveryTitle="مرزِ دقیقِ علم تا امروز"
      discoveryTone="discovery"
      discovery={
        <div className="space-y-1.5">
          <p>
            <strong>۱. گنگ‌بودن ≠ نرمال‌بودن:</strong> ثابت شده که π گنگ است، اما مثال‌های زیادی از
            اعداد گنگ داریم که حتی یک‌بار هم رقم ۷ را نمی‌بینند.
          </p>
          <p>
            <strong>۲. نرمال‌بودن π اثبات نشده است:</strong> ریاضی‌دان‌ها به دنبال شواهد زیادی حدس
            می‌زنند π در مبنای ۱۰ نرمال باشد، اما تا امروز هنوز هیچ‌کس نتوانسته آن را ثابت کند.
          </p>
        </div>
      }
      deepDive={
        <div className="space-y-2 text-xs sm:text-sm text-[#C7CDD8] leading-relaxed">
          <p>
            به‌طور دقیق‌تر، یک عدد حقیقی در مبنای <span dir="ltr" className="font-mono">10</span>{' '}
            «نرمال» نامیده می‌شود اگر برای هر طول <span dir="ltr" className="font-mono">k ≥ 1</span>{' '}
            و هر رشتهٔ <span dir="ltr" className="font-mono">k</span>رقمی{' '}
            <span dir="ltr" className="font-mono">w</span>، سهم حضور{' '}
            <span dir="ltr" className="font-mono">w</span> در <span dir="ltr" className="font-mono">N</span>{' '}
            رقمِ اولِ بعد از ممیز با رشدِ <span dir="ltr" className="font-mono">N → ∞</span> به{' '}
            <span dir="ltr" className="font-mono text-sky-300">10^-k</span> میل کند.
          </p>
          <p>
            چنین عددی لزوماً هر رشتهٔ محدودی را بی‌نهایت بار در خود دارد — اما برای عدد{' '}
            <span dir="ltr" className="font-mono">π</span> هنوز این حد اثبات نشده است.
          </p>
        </div>
      }
      onContinue={() => {
        markCompleted();
        goNext();
      }}
      continueLabel={sceneMeta.continueLabel ?? 'مقایسهٔ بصری و آماری با دنبالهٔ تصادفی'}
      reducedMotion={reducedMotion}
      testId="scene-ch5-pi-normality-question"
    />
  );
};

export default Ch5PiNormalityQuestionScene;
