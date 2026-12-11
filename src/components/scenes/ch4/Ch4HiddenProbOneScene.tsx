import React, { useState } from 'react';
import { ArrowLeft, Check, Search, ShieldAlert } from 'lucide-react';
import type { SceneComponentProps } from '../../../experience/types';
import { DEFAULT_STREAM_TARGET_PATTERN } from '../../../lib/infinityLab';
import {
  ChoiceGroup,
  DiscoveryHighlight,
  NarrativePrompt,
  OptionalDeepDive,
  ProgressiveReveal,
  type ChoiceOption,
} from '../../stage';

type ProbOneGuess = 'logical-impossibility' | 'prob-zero-not-impossible';

interface Ch4ProbOneState {
  guess: ProbOneGuess | null;
  selectedCase: 'typical' | 'exception';
}

const GUESS_OPTIONS: readonly ChoiceOption<ProbOneGuess>[] = [
  {
    id: 'logical-impossibility',
    label: 'بله — احتمال یک یعنی هیچ دنبالهٔ استثنایی اصلاً وجود ندارد',
  },
  {
    id: 'prob-zero-not-impossible',
    label: 'نه — احتمالِ ندیدن برابر صفر است، اما استثناها از نظر منطقی هنوز قابل تصورند',
  },
];

const Ch4HiddenProbOneScene: React.FC<SceneComponentProps<Ch4ProbOneState>> = ({
  sceneMeta,
  experiment,
  experimentActions,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
  reducedMotion,
}) => {
  const guess = sceneState?.guess ?? null;
  const selectedCase = sceneState?.selectedCase ?? 'exception';
  const [inspectedCase, setInspectedCase] = useState(false);

  const carriedPattern =
    experiment.streamTargetPattern && experiment.streamTargetPattern.length > 0
      ? experiment.streamTargetPattern
      : DEFAULT_STREAM_TARGET_PATTERN;

  const chooseGuess = (picked: ProbOneGuess) => {
    markCompleted();
    setSceneState({ guess: picked, selectedCase });
  };

  const selectCase = (nextCase: 'typical' | 'exception') => {
    setInspectedCase(true);
    markCompleted();
    setSceneState({ guess: guess ?? 'prob-zero-not-impossible', selectedCase: nextCase });
  };

  const showDiscovery = guess !== null || inspectedCase;

  return (
    <article data-testid="scene-ch4-hidden-prob-one" className="space-y-7">
      <NarrativePrompt
        eyebrow="فصل ۴ · یک ظرافتِ طلایی"
        title="آیا احتمال یک یعنی قطعیت؟"
        lead="شاید با خودت بگویی: «اگر در دنبالهٔ تصادفیِ بی‌نهایت همه الگوهای محدود با احتمالِ ۱ می‌آیند، پس هیچ‌وقت نمی‌شود یک الگو ظاهر نشود!» آیا واقعاً همین‌طور است؟"
      />

      <section aria-label="پیش‌بینی درباره معنای احتمال یک" className="space-y-3">
        <p className="type-prompt">
          احتمال یک یعنی از نظر منطقی هیچ حالت دیگری ممکن نیست؟
        </p>
        <ChoiceGroup
          label="احتمال یک در برابر قطعیت منطقی"
          columns={1}
          selectedId={guess}
          onSelect={chooseGuess}
          options={GUESS_OPTIONS.map((opt) => ({
            ...opt,
            state:
              guess === null
                ? 'neutral'
                : opt.id === 'prob-zero-not-impossible'
                ? 'correct'
                : guess === opt.id
                ? 'incorrect'
                : 'neutral',
          }))}
        />
      </section>

      <ProgressiveReveal show={guess !== null} reducedMotion={reducedMotion}>
        <section
          aria-label="مقایسه دنباله نوعی و دنباله استثنایی"
          className="rounded-2xl border border-slate-800/85 bg-[#111726]/70 p-4 sm:p-6 space-y-5"
        >
          <p className="text-xs sm:text-sm text-[#C7CDD8]">
            دو دنبالهٔ بی‌نهایت زیر را مقایسه کن (روی هرکدام کلیک کن):
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              aria-pressed={selectedCase === 'exception'}
              onClick={() => selectCase('exception')}
              className={`rounded-xl border p-4 text-right space-y-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 ${
                selectedCase === 'exception'
                  ? 'border-rose-400/70 bg-rose-500/10'
                  : 'border-slate-800 bg-[#070A12] hover:border-slate-600'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-300">
                  <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                  <span>یک دنبالهٔ استثنایی معتبر</span>
                </span>
                <span className="text-[11px] text-[#939CAD]">احتمال رخ دادنش = ۰</span>
              </div>
              <p dir="ltr" className="font-mono text-base font-bold text-[#F4F1EA] tracking-wider">
                222222222222…
              </p>
              <p className="text-xs text-[#C7CDD8] leading-relaxed">
                این رشته هیچ <span dir="ltr" className="font-mono">7</span> یا{' '}
                <span dir="ltr" className="font-mono">123</span> ندارد — پس چنین استثنایی از نظر
                منطقی کاملاً قابل تصور است.
              </p>
            </button>

            <button
              type="button"
              aria-pressed={selectedCase === 'typical'}
              onClick={() => selectCase('typical')}
              className={`rounded-xl border p-4 text-right space-y-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                selectedCase === 'typical'
                  ? 'border-emerald-400/70 bg-emerald-500/10'
                  : 'border-slate-800 bg-[#070A12] hover:border-slate-600'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>دنباله‌های تصادفیِ نوعی</span>
                </span>
                <span className="text-[11px] text-[#939CAD]">احتمال رخ دادن = ۱</span>
              </div>
              <p dir="ltr" className="font-mono text-base font-bold text-amber-300 tracking-wider">
                492701238519…
              </p>
              <p className="text-xs text-[#C7CDD8] leading-relaxed">
                در انتخابِ تصادفیِ مستقل و یکنواخت، تقریباً همهٔ مسیرها سرانجام همهٔ الگوهای محدود
                را می‌بینند.
              </p>
            </button>
          </div>

          <DiscoveryHighlight
            tone="discovery"
            title="جمع‌بندی ساده و دقیق"
            testId="ch4-prob-one-takeaway"
          >
            <p>
              «احتمالِ ۱» یعنی احتمالِ ظاهر نشدن در این مدل تصادفی برابر <strong>صفر</strong> است؛
              اما به معنای ناممکن بودنِ منطقیِ استثناها (مثل{' '}
              <span dir="ltr" className="font-mono text-[#F4F1EA]">222222…</span>) نیست.
            </p>
          </DiscoveryHighlight>

          {/* Deeper formal mathematics strictly tucked inside collapsed OptionalDeepDive */}
          <OptionalDeepDive label="بیشتر بدانیم: چرا در مدل تصادفی یکنواخت، احتمالِ ظاهر شدنِ همهٔ الگوهای محدود ۱ می‌شود؟">
            <div className="space-y-3 text-xs sm:text-sm text-[#C7CDD8] leading-relaxed">
              <div>
                <p className="font-semibold text-[#F4F1EA]">۱. شانس در یک جایگاهِ ثابت</p>
                <p>
                  در انتخابِ مستقل و یکنواختِ ارقام{' '}
                  <span dir="ltr" className="font-mono text-sky-300">0–9</span>، یک الگوی مشخص به
                  طول <span dir="ltr" className="font-mono text-sky-300">k</span> در هر جایگاهِ ثابت
                  شانس دقیقِ{' '}
                  <span dir="ltr" className="font-mono text-sky-300">10^-k</span> دارد.
                </p>
              </div>
              <div>
                <p className="font-semibold text-[#F4F1EA]">۲. بلوک‌های مستقلِ غیرهم‌پوشان</p>
                <p>
                  اگر دنباله را به{' '}
                  <span dir="ltr" className="font-mono text-sky-300">m</span> بلوکِ جداگانه و بدون
                  هم‌پوشانیِ <span dir="ltr" className="font-mono text-sky-300">k</span>رقمی تقسیم
                  کنیم، احتمالِ اینکه الگو در هیچ‌یک از این{' '}
                  <span dir="ltr" className="font-mono text-sky-300">m</span> بلوک ظاهر نشود برابر{' '}
                  <span dir="ltr" className="font-mono text-sky-300">(1 - 10^-k)^m</span> است که با
                  رفتنِ <span dir="ltr" className="font-mono text-sky-300">m → ∞</span> به صفر میل
                  می‌کند. پس احتمالِ رخ دادنِ آن الگوی خاص برابر ۱ است.
                </p>
              </div>
              <div>
                <p className="font-semibold text-[#F4F1EA]">۳. همهٔ الگوهای محدود کنار هم</p>
                <p>
                  مجموعهٔ همهٔ رشته‌های محدود از ارقام{' '}
                  <span dir="ltr" className="font-mono text-sky-300">0–9</span> شمارش‌پذیر است.
                  اجتماعِ شمارش‌پذیرِ رویدادهای با احتمال صفر (رخ ندادنِ هر رشتهٔ محدود) هنوز
                  احتمال صفر دارد؛ بنابراین در این مدل تصادفی، ظاهر شدنِ هم‌زمانِ همهٔ الگوهای محدود
                  هم احتمالِ ۱ دارد — در حالی که خودِ استثناهای صفر-احتمالی (مثل{' '}
                  <span dir="ltr" className="font-mono">222…</span>) از نظر منطقی هنوز وجود دارند.
                </p>
              </div>
            </div>
          </OptionalDeepDive>
        </section>
      </ProgressiveReveal>

      {/* Bridge to Chapter 5 (Pi) */}
      <ProgressiveReveal show={showDiscovery} reducedMotion={reducedMotion}>
        <section
          aria-label="پرسش پیوند به بخش عدد پی"
          data-testid="ch4-pi-bridge"
          className="rounded-2xl border border-amber-400/30 bg-[#111726]/70 px-5 py-7 sm:px-8 sm:py-8 text-center space-y-4"
        >
          <p className="text-xs font-medium text-amber-300">یک پرسش باز برای فصل بعد</p>
          <h2 className="text-xl sm:text-2xl font-bold text-[#F4F1EA] leading-relaxed text-balance max-w-2xl mx-auto">
            این خاصیت مربوط به دنباله‌های تصادفیِ یکنواخت بود؛ دربارهٔ عدد π چطور؟
          </h2>
          <p className="text-sm text-[#939CAD] max-w-lg mx-auto leading-relaxed">
            عدد π با قرعه‌کشی ساخته نشده و ثابت هم نشده که همه الگوها را دارد — اما می‌توانیم
            خودمان ۱۰۰٬۰۰۰ رقم اولش را جستجو کنیم.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                markCompleted();
                goNext();
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-400 px-6 py-3.5 text-sm sm:text-base font-semibold text-slate-950 hover:bg-sky-300 transition-colors min-h-[48px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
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
                جستجوی <span className="type-mono-num text-amber-300 mx-0.5">{carriedPattern}</span>{' '}
                در عدد π
              </span>
            </button>
          </div>
        </section>
      </ProgressiveReveal>
    </article>
  );
};

export default Ch4HiddenProbOneScene;
