import React, { useEffect, useMemo } from 'react';
import { AlertCircle, Check, HelpCircle } from 'lucide-react';
import { usePiDigits } from '../../../data/usePiDigits';
import type { SceneComponentProps } from '../../../experience/types';
import { STORY_BEAT } from '../../../experience/storyFlow';
import {
  encodeLatinTextToDigits,
  estimateBookScaleMetrics,
  searchPiWithinScope,
} from '../../../lib/investigationLab';
import { formatFaNumber, formatPercentFa, formatScientificProbability } from '../../../lib/persianFormat';
import { ScientificBoundaryNote, StoryScene, type ChoiceOption } from '../../stage';

type BookGuess = 'possible-in-theory-not-local' | 'definitely-inside-now' | 'impossible-to-encode';
type SampleExcerptId = 'title-word' | 'two-word-title' | 'sentence-excerpt';

interface Ch6BookState {
  guess: BookGuess | null;
  excerptId: SampleExcerptId;
  wordCount: number;
  beat: number;
}

const BOOK_OPTIONS: readonly ChoiceOption<BookGuess>[] = [
  {
    id: 'possible-in-theory-not-local',
    label: 'تبدیلش ممکن است، اما جستجوی آن به دلیل طول بسیار زیاد در داده‌های محدود ما شدنی نیست و وجودش در کل π هم قطعی ثابت نشده',
  },
  {
    id: 'definitely-inside-now',
    label: 'حتماً همین حالا در چند صد هزار رقمِ اول π پیدایش می‌کنیم',
  },
  {
    id: 'impossible-to-encode',
    label: 'یک کتاب را اصلاً نمی‌توان به رشتهٔ عددی محدود تبدیل کرد',
  },
];

const SAMPLE_EXCERPTS: readonly { id: SampleExcerptId; label: string; text: string }[] = [
  { id: 'title-word', label: 'نمونه فرضی · یک کلمه از عنوان', text: 'DOG' },
  { id: 'two-word-title', label: 'نمونه فرضی · عنوان دوکلمه‌ای', text: 'ONE CAR' },
  { id: 'sentence-excerpt', label: 'متن آزمایشی · یک جمله', text: 'WHY DO WE WIN?' },
];

const WORD_COUNT_PRESETS = [100, 1_000, 10_000, 50_000, 100_000] as const;

const Ch6HiddenBookScene: React.FC<SceneComponentProps<Ch6BookState>> = ({
  sceneMeta,
  sceneState,
  setSceneState,
  isCompleted,
  markCompleted,
  goNext,
  goPrev,
  reducedMotion,
}) => {
  const { digits, isLoading } = usePiDigits({ enabled: true });

  const guess = sceneState?.guess ?? null;
  const excerptId = sceneState?.excerptId ?? 'title-word';
  const wordCount = sceneState?.wordCount ?? 50_000;
  const beat = sceneState?.beat ?? STORY_BEAT.PREDICT;

  const activeExcerpt =
    SAMPLE_EXCERPTS.find((e) => e.id === excerptId) ?? SAMPLE_EXCERPTS[0];

  const realExcerptSearch = useMemo(() => {
    const encoded = encodeLatinTextToDigits(activeExcerpt.text, 64);
    const search =
      digits && encoded.isValid
        ? searchPiWithinScope(digits, encoded.digitString, 100_000)
        : null;
    return { encoded, search };
  }, [activeExcerpt.text, digits]);

  const bookEstimate = useMemo(
    () => estimateBookScaleMetrics(wordCount, 100_000),
    [wordCount]
  );

  useEffect(() => {
    if (beat >= STORY_BEAT.DISCOVERY && !isCompleted) {
      markCompleted();
    }
  }, [beat, isCompleted, markCompleted]);

  const updateState = (partial: Partial<Ch6BookState>) => {
    setSceneState((prev) => ({
      guess: partial.guess !== undefined ? partial.guess : (prev?.guess ?? guess),
      excerptId: partial.excerptId ?? prev?.excerptId ?? excerptId,
      wordCount: partial.wordCount ?? prev?.wordCount ?? wordCount,
      beat: partial.beat ?? prev?.beat ?? beat,
    }));
  };

  const experiment = (controls: { revealDiscovery: () => void }) => (
    <div className="space-y-4">
      {/* Part 1: Real search of tiny excerpt vs title inside 100k */}
      <div className="rounded-2xl stage-surface p-4 sm:p-5 space-y-3">
        <div className="space-y-1">
          <h3 className="text-xs sm:text-sm font-semibold text-[#F4F1EA]">
            ۱. جستجوی واقعیِ نمونهٔ کوچک در ۱۰۰٬۰۰۰ رقم موجود
          </h3>
          <p className="text-xs text-[#939CAD]">
            به‌جای کل کتاب (که جستجویش اینجا ممکن نیست)، ببین از عنوان تا یک جملهٔ کتاب چه می‌شود:
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {SAMPLE_EXCERPTS.map((item) => {
            const active = item.id === activeExcerpt.id;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`ch6-book-excerpt-${item.id}`}
                aria-pressed={active}
                onClick={() => {
                  updateState({
                    excerptId: item.id,
                    beat: Math.max(beat, STORY_BEAT.DISCOVERY),
                  });
                  controls.revealDiscovery();
                }}
                className={`rounded-xl border px-3 py-2 text-right transition-colors min-h-[42px] ${
                  active
                    ? 'border-sky-400 bg-sky-500/15 text-sky-100'
                    : 'border-slate-700 bg-[#0A0E17] text-[#C7CDD8] hover:border-slate-500'
                }`}
              >
                <span dir="ltr" className="block font-mono text-xs font-bold text-[#F4F1EA]">
                  {item.text}
                </span>
                <span className="block text-[11px] text-[#939CAD]">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="rounded-xl stage-well p-3.5 space-y-2 text-xs sm:text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#939CAD]">
            <span>
              کد تبدیل‌شده:{' '}
              <strong dir="ltr" className="font-mono text-amber-300">
                {realExcerptSearch.encoded.digitString}
              </strong>
            </span>
            <span className="tabular-nums">
              طول: {formatFaNumber(realExcerptSearch.encoded.digitLength)} رقم
            </span>
          </div>
          {!isLoading && realExcerptSearch.search && (
            <p
              className={`inline-flex items-start gap-1.5 font-medium ${
                realExcerptSearch.search.found ? 'text-emerald-300' : 'text-amber-200'
              }`}
            >
              {realExcerptSearch.search.found ? (
                <>
                  <Check className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    در جایگاه {formatFaNumber(realExcerptSearch.search.firstPosition1Based ?? 0)} پیدا شد
                    (در ۱۰۰٬۰۰۰ رقم بررسی‌شده).
                  </span>
                </>
              ) : (
                <>
                  <HelpCircle className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    در ۱۰۰٬۰۰۰ رقم اول پیدا نشد — هر کلمهٔ اضافه رشته را خیلی طولانی‌تر می‌کند.
                  </span>
                </>
              )}
            </p>
          )}
        </div>
      </div>

      {/* Part 2: Honest scale estimator for a full book */}
      <div
        data-testid="ch6-book-estimator"
        className="rounded-2xl stage-surface p-4 sm:p-5 space-y-3.5"
      >
        <div className="space-y-1">
          <h3 className="text-xs sm:text-sm font-semibold text-[#F4F1EA]">
            ۲. چرا جستجوی یک کتاب کامل اینجا امکان‌پذیر نیست؟
          </h3>
          <p className="text-xs text-[#939CAD]">
            اندازهٔ یک کتاب فرضی را انتخاب کن تا ببینیم کد عددی‌اش چند رقم می‌شود:
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {WORD_COUNT_PRESETS.map((wc) => {
            const active = wordCount === wc;
            return (
              <button
                key={wc}
                type="button"
                data-testid={`ch6-book-words-${wc}`}
                aria-pressed={active}
                onClick={() => {
                  updateState({
                    wordCount: wc,
                    beat: Math.max(beat, STORY_BEAT.DISCOVERY),
                  });
                  controls.revealDiscovery();
                }}
                className={`rounded-lg border px-3 py-1.5 text-xs tabular-nums transition-colors min-h-[38px] ${
                  active
                    ? 'border-amber-400 bg-amber-400/15 text-amber-200 font-bold'
                    : 'border-slate-700 bg-[#0A0E17] text-[#C7CDD8] hover:border-slate-500'
                }`}
              >
                {formatFaNumber(wc)} کلمه
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div className="rounded-lg bg-[#0A0E17] border border-slate-800 px-3 py-2.5">
            <span className="block text-[11px] text-[#939CAD]">
              نویسه ({formatFaNumber(bookEstimate.charsPerWordAssumption)} نویسه/کلمه، تقریبی)
            </span>
            <strong className="text-sm text-[#F4F1EA] tabular-nums">
              {formatFaNumber(bookEstimate.estimatedCharacters)} نویسه
            </strong>
          </div>
          <div className="rounded-lg bg-[#0A0E17] border border-slate-800 px-3 py-2.5">
            <span className="block text-[11px] text-[#939CAD]">
              طول کد عددی ({formatFaNumber(bookEstimate.digitsPerCharAssumption)} رقم/نویسه)
            </span>
            <strong className="text-sm text-amber-300 tabular-nums">
              {formatFaNumber(bookEstimate.encodedDigits)} رقم
            </strong>
          </div>
          <div className="rounded-lg bg-[#0A0E17] border border-slate-800 px-3 py-2.5">
            <span className="block text-[11px] text-[#939CAD]">دادهٔ محلی ما</span>
            <strong className="text-sm text-sky-300 tabular-nums">
              {formatFaNumber(bookEstimate.availablePiDigits)} رقم
            </strong>
          </div>
        </div>

        <div className="rounded-xl stage-well p-3.5 space-y-1.5 text-xs text-[#C7CDD8] leading-relaxed">
          <p className="font-semibold text-[#F4F1EA]">
            تفکیک دقیق احتمال در برآورد کتاب (مدلِ تقریبی و مستقل):
          </p>
          <ul className="space-y-1">
            <li>
              • احتمالِ تک‌جایگاهی (<span dir="ltr" className="font-mono">10^-L</span>): حدود{' '}
              <span dir="ltr" className="font-mono text-amber-300">
                10^-{formatFaNumber(bookEstimate.encodedDigits)}
              </span>
              {bookEstimate.singlePositionProbability > 0
                ? ` (${formatScientificProbability(bookEstimate.singlePositionProbability)})`
                : ' (بسیار کوچک‌تر از دقت اعداد معمولی)'}
            </li>
            <li>
              • تعداد جایگاه‌های شروعِ ممکن در {formatFaNumber(bookEstimate.availablePiDigits)} رقم (<span dir="ltr" className="font-mono">N − L + 1</span>):{' '}
              <strong className="text-[#F4F1EA] tabular-nums">
                {formatFaNumber(bookEstimate.possibleStartPositions)} پنجره
              </strong>
            </li>
            <li>
              • احتمال کلیِ مدلِ مستقل (<span dir="ltr" className="font-mono">1 − (1 − 10^-L)^(N−L+1)</span>):{' '}
              <strong className="text-sky-300 tabular-nums">
                {bookEstimate.exceedsLocalDataset
                  ? 'دقیقاً ۰ (طول رشته از دادهٔ محلی بزرگ‌تر است)'
                  : formatPercentFa(bookEstimate.approxOccurrenceInLocalDataset, 4)}
              </strong>{' '}
              — متنِ طبیعی زبانِ واقعی ساختار تصادفی مستقل (i.i.d.) ندارد، پس این عدد فقط یک تقریبِ نظری است.
            </li>
          </ul>
        </div>

        <div
          role="status"
          className="rounded-xl border border-amber-400/35 bg-amber-500/8 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-amber-100 leading-relaxed"
        >
          <AlertCircle className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{bookEstimate.cannotSearchReason}</span>
        </div>
      </div>
    </div>
  );

  return (
    <StoryScene<BookGuess>
      testId="scene-ch6-hidden-book"
      eyebrow="فصل ۶ · اوج مقیاس"
      question="اگر یک کتاب را به رشته‌ای از ارقام تبدیل کنیم، آیا ممکن است این رشته در π وجود داشته باشد؟"
      lead="یک کتابِ معمولی حدود ۵۰٬۰۰۰ کلمه دارد. از نظر تبدیل اطلاعات، می‌توانیم کل آن را به یک رشتهٔ عددی محدود تبدیل کنیم — اما این رشته چقدر بزرگ است؟"
      beat={beat}
      onBeatChange={(nextBeat) =>
        setSceneState((prev) => ({
          guess: prev?.guess ?? guess,
          excerptId: prev?.excerptId ?? excerptId,
          wordCount: prev?.wordCount ?? wordCount,
          beat: Math.max(prev?.beat ?? beat, nextBeat),
        }))
      }
      prediction={{
        heading: 'حدس تو چیست؟',
        options: BOOK_OPTIONS,
        selectedId: guess,
        onSelect: (id) =>
          updateState({
            guess: id,
            beat: Math.max(beat, STORY_BEAT.DISCOVERY),
          }),
        columns: 1,
      }}
      experimentHeading="آزمایش واقعی عنوان و برآورد کتاب کامل"
      experiment={experiment}
      discoveryTone="discovery"
      discoveryTitle="تبدیل ممکن است، اما مرزها سر جایشان‌اند"
      discovery={
        <div className="space-y-2 text-xs sm:text-sm leading-relaxed">
          <ul className="space-y-1">
            <li>• هر متن محدود (حتی یک کتاب) با جدول ثابت به یک رشتهٔ عددی محدود تبدیل می‌شود، اما طول رشتهٔ عددی دو برابر تعداد نویسه‌هاست.</li>
            <li>• داده‌های موجود در برنامه فقط <strong>۱۰۰٬۰۰۰ رقم</strong> است؛ پس جستجوی واقعی یک کتاب کامل اینجا امکان‌پذیر نیست و ادعای آن هم صادقانه نخواهد بود.</li>
            <li>• پیدا نشدن در این محدوده به معنای نبودن در کل π نیست؛ و حتی اگر روزی رشته‌ای پیدا شود، به معنای «نوشته شدن عمدی کتاب در π» نیست.</li>
          </ul>
          <ScientificBoundaryNote title="مقیاس واقعی جستجوی کتاب">
            حتی در یک دنبالهٔ تصادفیِ ایده‌آل، انتظارِ دیدنِ یک رشتهٔ {formatFaNumber(bookEstimate.encodedDigits)} رقمی به رقمی نیاز دارد که تعداد صفرهایش {formatFaNumber(bookEstimate.expectedWaitDigitsLog10)} تاست — بسیار بزرگ‌تر از کل اطلاعات ذخیره‌شدهٔ زمین!
          </ScientificBoundaryNote>
        </div>
      }
      deepDiveLabel="آیا حتی با ابررایانه‌ها کسی کتابی را در π پیدا کرده است؟"
      deepDive={
        <p>
          رکوردِ جهانی محاسبهٔ π به <strong>۳۱۴ تریلیون رقم</strong> (<span dir="ltr" className="font-mono">314 × 10¹²</span>، محاسبه‌شده توسط StorageReview و Micron با نرم‌افزار <span dir="ltr" className="font-mono">y-cruncher</span>؛ ثبت گینس در نوامبر ۲۰۲۵ و انتشار عمومی در مارس ۲۰۲۶) رسیده است که باز هم فقط برای رشته‌های کوتاه (در حدود ۱۴ تا ۱۵ رقم) فضای مناسب دارد. هیچ ابررایانه‌ای نمی‌تواند به مقیاس <span dir="ltr" className="font-mono">10^600000</span> برسد؛ ضمن اینکه هیچ رکورد متناهی نمی‌تواند نرمال‌بودن π را ثابت کند.
        </p>
      }
      onContinue={() => goNext()}
      continueLabel={sceneMeta.continueLabel ?? 'سؤال نهایی: پیدا شدن یعنی چه؟'}
      onBack={goPrev}
      backLabel="قبلی: مکالمه چطور؟"
      onReset={() =>
        setSceneState({
          guess: null,
          excerptId: 'title-word',
          wordCount: 50_000,
          beat: STORY_BEAT.PREDICT,
        })
      }
      reducedMotion={reducedMotion}
    />
  );
};

export default Ch6HiddenBookScene;
