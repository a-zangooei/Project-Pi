import React, { useState } from 'react';
import { ArrowLeft, MessageCircleQuestion } from 'lucide-react';
import { LearnMore } from '../LearnMore';

interface Lesson0OpeningQuestionProps {
  onCompleteStep: () => void;
  onStartJourney: () => void;
}

type IntuitionChoice = 'impossible' | 'maybe-long' | 'inevitable';

const INTUITION_RESPONSES: Record<IntuitionChoice, { title: string; body: string }> = {
  impossible: {
    title: 'حس خیلی رایجی است.',
    body: 'در نگاه اول عجیب به نظر می‌رسد که یک رشته عدد تصادفی دقیقاً تاریخ تولد ما را بسازد. در دو بخش بعدی با آزمایش‌های واقعی می‌بینیم چه زمانی این حس درست است و کجا ممکن است غافلگیرمان کند.',
  },
  'maybe-long': {
    title: 'حدس دقیقی درباره نقش «طول» زدید.',
    body: 'در دنباله‌های کوتاه شانس خیلی کم است، اما با بلندتر شدن دنباله همه‌چیز تغییر می‌کند. دقیقاً همین تفاوت بین دنباله کوتاه، دنباله بسیار بزرگ، و دنباله بی‌پایان را مرحله‌به‌مرحله آزمایش می‌کنیم.',
  },
  inevitable: {
    title: 'این پرسش دقیقاً به قلب موضوع می‌رود.',
    body: 'اما آیا واقعاً در هر دنباله‌ای حتماً پیدا می‌شود یا شرط‌های مهمی دارد؟ در طول آزمایش‌ها دقیقاً می‌بینیم کجا شانس نزدیک به صددرصد است و کجا نباید قطعیت فرض کنیم.',
  },
};

export const Lesson0OpeningQuestion: React.FC<Lesson0OpeningQuestionProps> = ({
  onCompleteStep,
  onStartJourney,
}) => {
  const [intuition, setIntuition] = useState<IntuitionChoice | null>(null);

  const handleSelectIntuition = (choice: IntuitionChoice) => {
    setIntuition(choice);
    onCompleteStep();
  };

  return (
    <article className="space-y-7">
      <header className="space-y-3">
        <p className="text-xs font-medium text-sky-300">
          نقطه شروع · بدون فرمول و پیش‌نیاز
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-50 leading-snug text-balance">
          آیا ممکن است تاریخ تولد شما جایی وسط یک مشت عدد تصادفی پیدا شود؟
        </h1>
        <p className="text-base text-slate-200 leading-relaxed">
          تصور کنید یک نفر پشت سر هم عددهای تک‌رقمیِ کاملاً اتفاقی می‌نویسد، یا یک سکه را ده‌ها بار پرتاب می‌کند. قبل از آنکه سراغ عدد پی برویم، بیایید سه اتفاق کاملاً ساده را با هم مقایسه کنیم:
        </p>
      </header>

      {/* Three concrete everyday examples */}
      <section aria-label="سه مثال روزمره" className="divide-y divide-slate-800/90 rounded-xl border border-slate-800 bg-[#10182B]">
        <div className="p-4 sm:p-5 flex items-start gap-3.5">
          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-800 text-xs font-bold text-sky-300">
            ۱
          </span>
          <div className="space-y-1">
            <h2 className="text-sm sm:text-base font-semibold text-slate-100">
              پنج بار «شیر» پشت‌سرهم با یک سکه معمولی
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              اگر فقط ۵ بار سکه بیندازید، خیلی بعید است هر ۵ بارش شیر بیاید. اما اگر تمام بعدازظهر را سکه بیندازید چطور؟
            </p>
          </div>
        </div>

        <div className="p-4 sm:p-5 flex items-start gap-3.5">
          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-800 text-xs font-bold text-sky-300">
            ۲
          </span>
          <div className="space-y-1">
            <h2 className="text-sm sm:text-base font-semibold text-slate-100">
              ظاهر شدن عدد <span dir="ltr" className="font-mono text-sky-300">123</span> یا{' '}
              <span dir="ltr" className="font-mono text-amber-300">777</span> در ارقام تصادفی
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              بین هزار رقم درهم‌برهم، آیا احتمال آمدنِ این دو عددِ سه‌رقمی با هم برابر است یا یکی از آن‌ها بیشتر دیده می‌شود؟
            </p>
          </div>
        </div>

        <div className="p-4 sm:p-5 flex items-start gap-3.5">
          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-800 text-xs font-bold text-sky-300">
            ۳
          </span>
          <div className="space-y-1">
            <h2 className="text-sm sm:text-base font-semibold text-slate-100">
              تاریخ تولدی مثل <span dir="ltr" className="font-mono text-sky-300">800102</span> در یک رشته بی‌پایان
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              اگر این عددنویسی هیچ‌وقت متوقف نشود، آیا تاریخ تولد شما بالاخره جایی ظاهر می‌شود؟ و اگر پیدا شد، یعنی پیامی در کار بوده؟
            </p>
          </div>
        </div>
      </section>

      {/* Non-spoiling intuition check */}
      <section aria-label="حدس اولیه شما" className="rounded-xl border border-slate-800 bg-[#0E1629] p-4 sm:p-6 space-y-4">
        <div className="flex items-start gap-2.5">
          <MessageCircleQuestion className="h-5 w-5 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="text-sm sm:text-base font-semibold text-slate-100">
              الان، بدون هیچ فرمولی، حس شهودی خودتان چیست؟
            </h2>
            <p className="text-xs sm:text-sm text-slate-300">
              اگر تولید عددهای تصادفی را همین‌طور بدون توقف ادامه دهیم، به نظر شما هر عدد مشخصی بالاخره دیده می‌شود؟
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {[
            { id: 'impossible' as const, label: 'بعید است، تقریباً محال به نظر می‌رسد' },
            { id: 'maybe-long' as const, label: 'در رشته کوتاه نه، ولی با ادامه دادن شاید' },
            { id: 'inevitable' as const, label: 'بله، بالاخره یک جا پیدا می‌شود' },
          ].map((opt) => {
            const active = intuition === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleSelectIntuition(opt.id)}
                className={`text-right rounded-lg border px-3.5 py-3 text-xs sm:text-sm font-medium transition-colors min-h-[48px] ${
                  active
                    ? 'border-sky-400 bg-sky-500/15 text-white'
                    : 'border-slate-700 bg-[#0B1120] text-slate-200 hover:border-slate-500'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {intuition && (
          <div
            data-testid="lesson0-intuition-reply"
            className="rounded-lg border border-sky-500/30 bg-[#0B1120] p-4 space-y-1.5 text-sm text-slate-200 leading-relaxed"
          >
            <div className="font-semibold text-sky-300">
              {INTUITION_RESPONSES[intuition].title}
            </div>
            <p>{INTUITION_RESPONSES[intuition].body}</p>
          </div>
        )}
      </section>

      {/* Core guiding question & start action */}
      <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-sky-300">پرسش اصلی این مسیر</div>
          <p className="text-sm sm:text-base text-slate-100 leading-relaxed">
            اگر یک دنباله تصادفی را تا بی‌نهایت ادامه دهیم، آیا هر الگوی محدودی بالاخره جایی ظاهر می‌شود؟ و آیا درباره عدد پی هم همین‌طور است؟
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            onCompleteStep();
            onStartJourney();
          }}
          className="shrink-0 inline-flex items-center justify-center gap-2 rounded-lg bg-sky-500 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-sky-400 transition-colors min-h-[44px]"
        >
          <span>بیایید با سکه آزمایش کنیم</span>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <LearnMore title="در این ۷ بخش قرار است چه چیزهایی را خودتان امتحان کنید؟">
        <p>
          اول از یک پرتاب سکه ساده شروع می‌کنیم تا فرق «یک اتفاق نادر» و «تکرار فرصت‌ها» را ببینیم. بعد سراغ عددهای تصادفی و نقش بی‌نهایت می‌رویم، سپس سراغ ارقام واقعی عدد پی می‌رویم و در پایان می‌بینیم چرا پیدا شدن یک تاریخ آشنا نشانه پیام پنهان نیست.
        </p>
      </LearnMore>
    </article>
  );
};
