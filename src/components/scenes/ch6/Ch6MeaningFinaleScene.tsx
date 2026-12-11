import React from 'react';
import { Home, Search } from 'lucide-react';
import type { SceneComponentProps } from '../../../experience/types';
import {
  NarrativePrompt,
  OptionalDeepDive,
  ScenePrompt,
} from '../../stage/NarrativeBlock';
import {
  ChoiceGroup,
  DiscoveryHighlight,
  type ChoiceOption,
} from '../../stage/InteractionPrimitives';
import { ProgressiveReveal } from '../../stage/ProgressiveReveal';

type FinaleVerdict = 'measured' | 'proof-leap' | 'intent-leap' | 'dismiss-all';

interface Ch6FinaleState {
  verdict: FinaleVerdict | null;
}

const VERDICT_OPTIONS: readonly ChoiceOption<FinaleVerdict>[] = [
  {
    id: 'measured',
    label:
      'پیدا شدنِ عدد یک مشاهدهٔ واقعی است؛ اما بدون دانستنِ اندازهٔ جستجو، تعداد قالب‌ها و شواهد مستقل، نه پیامِ عمدی را ثابت می‌کند و نه نشان می‌دهد هر الگوی دیگری هم در π هست.',
  },
  {
    id: 'proof-leap',
    label:
      'این نتیجه یک اثباتِ ریاضی است که نشان می‌دهد نامِ همهٔ انسان‌ها و متنِ همهٔ کتاب‌ها درون عدد π ذخیره شده است.',
  },
  {
    id: 'intent-leap',
    label:
      'چون خودِ نام معنای مشخصی دارد و پیدا شدنش نادر به نظر می‌رسد، همان مشاهده برای اثباتِ رمزگذاریِ عمدی کافی است.',
  },
  {
    id: 'dismiss-all',
    label:
      'چنین ادعایی حتماً ساختگی است، چون الگوهای آشنا اصلاً نمی‌توانند در رقم‌های عدد π رخ دهند.',
  },
];

const VERDICT_FEEDBACK: Record<
  FinaleVerdict,
  { tone: 'correct' | 'active'; title: string; body: string }
> = {
  measured: {
    tone: 'correct',
    title: 'داوری دقیق و متعادل',
    body: 'در این پاسخ، همهٔ مرزها سر جای خودشان مانده‌اند: خودِ پیدا شدن را به‌عنوان یک «مشاهده» می‌پذیریم، شگفت‌زدگی را با «شواهد آماری» و اندازهٔ فضای جستجو می‌سنجیم، آن را با «اثبات ریاضیِ» نرمال بودن اشتباه نمی‌گیریم، و برای ادعای پیامِ پنهان دنبالِ «شواهد مستقلِ ارتباط عمدی» می‌رویم.',
  },
  'proof-leap': {
    tone: 'active',
    title: 'یک قدمِ اضافه از «مشاهده» تا «اثبات ریاضی»',
    body: 'پیدا شدنِ یک الگو در چند میلیون رقم فقط یک مشاهدهٔ متناهی است. ایدهٔ اینکه هر الگوی محدودی در π ظاهر شود یک «فرضیهٔ» جدی است (مرتبط با نرمال بودنِ π)، اما هنوز به‌عنوان اثباتِ ریاضی قطعی نشده است.',
  },
  'intent-leap': {
    tone: 'active',
    title: 'فاصلهٔ بین «معنای شخصی» و «قصدِ ارتباطی»',
    body: 'یک عدد ممکن است برای ما بسیار مهم باشد و حتی در نگاه اول نادر به نظر برسد؛ اما وقتی روش تبدیل حروف به عدد و میلیون‌ها جایگاهِ ممکن را کنار هم بگذاریم، بدون شواهد مستقل نمی‌توان از وجودِ یک الگو به «ارتباطِ عمدی» رسید.',
  },
  'dismiss-all': {
    tone: 'active',
    title: 'تردید در «پیام»، به معنای انکارِ «مشاهده» نیست',
    body: 'در میلیون‌ها رقمِ واقعیِ عدد π، الگوهای آشنای کوتاه و میانی واقعاً دیده می‌شوند (خودمان چند مورد را در همین ۱۰۰٬۰۰۰ رقم اول دیدیم). نکتهٔ علمی این است که وقوعِ یک الگو لزوماً پیامِ پنهان نیست — نه اینکه رخ دادنش غیرممکن باشد.',
  },
};

const FIVE_TERMS: readonly { term: string; def: string }[] = [
  { term: 'مشاهده', def: 'چیزی که در بخشِ متناهی و بررسی‌شدهٔ داده واقعاً دیده‌ایم.' },
  { term: 'فرضیه', def: 'حدسی علمی بر پایهٔ شواهد (مثل نرمال بودنِ عدد π) که هنوز ثابت نشده است.' },
  { term: 'شواهد آماری', def: 'سنجشِ میزانِ غیرمنتظره بودنِ یک رخداد با لحاظ کردنِ اندازهٔ جستجو و تعداد الگوها.' },
  { term: 'اثبات ریاضی', def: 'استدلالی قطعی که برای بی‌نهایت مورد معتبر است (مثل اثباتِ گنگ بودنِ π).' },
  { term: 'شواهد ارتباط عمدی', def: 'قرینه‌های مستقل از فرستنده، قصد و رمزگذاریِ از پیش تعیین‌شده.' },
];

const Ch6MeaningFinaleScene: React.FC<SceneComponentProps<Ch6FinaleState>> = ({
  sceneState,
  setSceneState,
  markCompleted,
  goToScene,
  reducedMotion,
}) => {
  const verdict = sceneState?.verdict ?? null;

  const handleSelect = (choice: FinaleVerdict) => {
    setSceneState({ verdict: choice });
    markCompleted();
  };

  return (
    <div className="space-y-7">
      <NarrativePrompt
        eyebrow="پروندهٔ پایانی"
        title="چطور دربارهٔ یک ادعای واقعی قضاوت کنیم؟"
        lead="فرض کن کسی می‌گوید حروفِ اسمش را به عدد تبدیل کرده و در چند میلیون رقم اولِ عدد π پیدایش کرده است — پس معتقد است پیامی شخصی و معنادار درونِ π پنهان شده است."
      />

      <div className="space-y-3">
        <ScenePrompt>کدام نتیجه‌گیری دقیق‌تر است؟</ScenePrompt>
        <ChoiceGroup
          label="انتخاب دقیق‌ترین نتیجه‌گیری برای پرونده پایانی"
          options={VERDICT_OPTIONS.map((opt) => ({
            ...opt,
            state:
              verdict === null
                ? 'neutral'
                : opt.id === verdict
                ? opt.id === 'measured'
                  ? 'correct'
                  : 'selected'
                : 'neutral',
          }))}
          selectedId={verdict}
          onSelect={handleSelect}
          columns={1}
        />
      </div>

      <ProgressiveReveal
        show={verdict !== null}
        reducedMotion={reducedMotion}
        className="space-y-6"
      >
        {verdict && (
          <DiscoveryHighlight
            tone={VERDICT_FEEDBACK[verdict].tone}
            title={VERDICT_FEEDBACK[verdict].title}
            testId="ch6-finale-feedback"
          >
            {VERDICT_FEEDBACK[verdict].body}
          </DiscoveryHighlight>
        )}

        {/* Memorable closing statement */}
        <blockquote className="rounded-2xl border border-amber-400/35 bg-gradient-to-b from-amber-400/10 to-transparent px-6 py-6 text-center space-y-2">
          <p className="text-lg sm:text-2xl font-bold leading-relaxed text-[#F4F1EA] text-balance">
            «پیدا شدن یک الگو به ما می‌گوید آن الگو آنجاست؛ اما به‌تنهایی نمی‌گوید چرا آنجاست.»
          </p>
        </blockquote>

        <OptionalDeepDive label="مرور کوتاهِ پنج مفهوم کلیدی این سفر">
          <dl className="space-y-2 pt-1">
            {FIVE_TERMS.map((item) => (
              <div key={item.term} className="text-xs sm:text-sm">
                <dt className="inline font-semibold text-[#F4F1EA]">{item.term}: </dt>
                <dd className="inline text-[#C7CDD8]">{item.def}</dd>
              </div>
            ))}
          </dl>
        </OptionalDeepDive>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 border-t border-slate-800/70 pt-5">
          <button
            type="button"
            onClick={() => goToScene('ch5-pi-choose')}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-400 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-sky-300 transition-colors min-h-[46px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>جستجوی یک الگوی تازه در عدد π</span>
          </button>
          <button
            type="button"
            onClick={() => goToScene('ch0-opening-main')}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-[#111726] px-5 py-3 text-sm font-medium text-[#F4F1EA] hover:border-slate-500 transition-colors min-h-[46px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <Home className="h-4 w-4 text-sky-400" aria-hidden="true" />
            <span>بازگشت به آغازِ سفر</span>
          </button>
        </div>
      </ProgressiveReveal>
    </div>
  );
};

export default Ch6MeaningFinaleScene;
