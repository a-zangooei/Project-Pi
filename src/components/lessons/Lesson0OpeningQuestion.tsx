import React, { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { PI_DECIMAL_DIGITS } from '../../data/piDigits';

interface Lesson0OpeningQuestionProps {
  onCompleteStep: () => void;
  onStartJourney: () => void;
}

type IntuitionChoice = 'impossible' | 'maybe-long' | 'inevitable';

// Show a real stretch around position 28158 where '800102' naturally drifts into view!
const STREAM_WINDOW_WIDTH = 20;
const HIGHLIGHT_PATTERN = '800102';
const TEASER_STREAM = PI_DECIMAL_DIGITS.slice(28158, 28215);

const INTUITION_REPLIES: Record<IntuitionChoice, { title: string; body: string }> = {
  impossible: {
    title: 'کاملاً قابل درک است.',
    body: 'در نگاه اول عجیب است که یک مشت عددِ تصادفی دقیقاً تاریخ تولد شما را کنار هم بچینند. بیایید با ساده‌ترین مثال آزمایش کنیم و ببینیم چه زمانی این حس درست است و کجا غافلگیر می‌شویم.',
  },
  'maybe-long': {
    title: 'نکته جالبی را حدس زدید.',
    body: 'طول رشته همه‌چیز را عوض می‌کند. اما بین «رشته خیلی بزرگ» و «رشته بی‌نهایت» یک فرق اساسی وجود دارد که همین الان قرار است با چشم ببینیم.',
  },
  inevitable: {
    title: 'حدسِ وسوسه‌انگیزی است!',
    body: 'خیلی‌ها همین‌طور فکر می‌کنند. ولی آیا همیشه و برای هر دنباله‌ای حتماً این اتفاق می‌افتد؟ بیایید شرط‌هایش را یکی‌یکی امتحان کنیم.',
  },
};

export const Lesson0OpeningQuestion: React.FC<Lesson0OpeningQuestionProps> = ({
  onCompleteStep,
  onStartJourney,
}) => {
  const [intuition, setIntuition] = useState<IntuitionChoice | null>(null);
  const [offset, setOffset] = useState<number>(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setOffset(14);
      return;
    }

    const timer = window.setInterval(() => {
      setOffset((prev) => (prev + 1) % Math.max(1, TEASER_STREAM.length - STREAM_WINDOW_WIDTH));
    }, 280);

    return () => window.clearInterval(timer);
  }, []);

  const visibleSlice = TEASER_STREAM.slice(offset, offset + STREAM_WINDOW_WIDTH);
  const matchAt = visibleSlice.indexOf(HIGHLIGHT_PATTERN);

  const handleSelectIntuition = (choice: IntuitionChoice) => {
    setIntuition(choice);
    onCompleteStep();
  };

  return (
    <article className="space-y-7">
      <header className="space-y-3">
        <p className="text-xs font-medium text-sky-300">
          شروع ماجرا · یک پرسش ساده
        </p>
        <h1 className="text-2xl sm:text-4xl font-bold text-slate-50 leading-snug text-balance">
          آیا تاریخ تولد شما ممکن است جایی وسط یک رشته از عددهای تصادفی پیدا شود؟
        </h1>
        <p className="text-base text-slate-200 leading-relaxed max-w-2xl">
          تصور کنید ماشینی بی‌وقفه عددهای صفر تا نه را به صف می‌کند. آیا روزی تاریخ تولد خودتان — مثلاً{' '}
          <span dir="ltr" className="font-mono text-amber-300 font-semibold">800102</span> — از دل این صف بیرون می‌آید؟
        </p>
      </header>

      {/* Live Animated Digit Stream Stage */}
      <section
        aria-label="نوار زنده ارقام در حال عبور"
        className="rounded-2xl border border-slate-800 bg-[#080D1A] p-4 sm:p-6 space-y-3 overflow-hidden"
      >
        <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
          <span>جریانِ فرضی از رقم‌های پی‌درپی</span>
          <span className={matchAt !== -1 ? 'text-amber-300 font-semibold' : 'text-slate-400'}>
            {matchAt !== -1 ? 'الگوی 800102 همین الان از اینجا گذشت!' : 'در حال عبور...'}
          </span>
        </div>

        <div
          dir="ltr"
          className="flex items-center justify-center gap-0.5 sm:gap-1 py-3 px-3 rounded-xl bg-[#0D1528] border border-slate-800/80 font-mono text-sm sm:text-xl tracking-wider overflow-hidden select-none"
        >
          <span className="text-slate-600 text-xs sm:text-sm mr-1 shrink-0">...</span>
          {visibleSlice.split('').map((digit, idx) => {
            const isHighlighted =
              matchAt !== -1 && idx >= matchAt && idx < matchAt + HIGHLIGHT_PATTERN.length;
            return (
              <span
                key={`${offset}-${idx}`}
                className={`inline-flex items-center justify-center w-3.5 sm:w-6 h-7 sm:h-9 rounded transition-colors shrink-0 ${
                  isHighlighted
                    ? 'bg-amber-400 text-slate-950 font-bold shadow-sm'
                    : 'text-slate-300'
                }`}
              >
                {digit}
              </span>
            );
          })}
          <span className="text-slate-600 text-sm ml-1">...</span>
        </div>

        <p className="text-xs text-slate-400 text-center">
          اگر چنین جریانی هیچ‌وقت متوقف نشود، چه چیزهایی در آن ظاهر می‌شوند؟
        </p>
      </section>

      {/* Initial Gut Prediction (Non-spoiling) */}
      <section aria-label="پیش‌بینی اولیه شما" className="rounded-2xl border border-slate-800 bg-[#10182B] p-4 sm:p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-base sm:text-lg font-bold text-slate-50">
            پیش از هر آزمایشی، حس شما چه می‌گوید؟
          </h2>
          <p className="text-sm text-slate-300">
            اگر یک دنباله تصادفی تا بی‌نهایت ادامه پیدا کند، هر عدد مشخصی بالاخره جایی دیده می‌شود؟
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {[
            { id: 'impossible' as const, label: 'بعید است؛ خیلی تصادفی و نادر است' },
            { id: 'maybe-long' as const, label: 'بستگی به طول دنباله دارد' },
            { id: 'inevitable' as const, label: 'بله، بالاخره جایی پیدایش می‌شود' },
          ].map((opt) => {
            const active = intuition === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleSelectIntuition(opt.id)}
                className={`text-right rounded-xl border px-4 py-3 text-sm font-medium transition-colors min-h-[48px] ${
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
            className="animate-soft-reveal rounded-xl border border-sky-500/35 bg-[#0B1120] p-4 space-y-1.5 text-sm text-slate-200 leading-relaxed"
          >
            <div className="font-bold text-sky-300">
              {INTUITION_REPLIES[intuition].title}
            </div>
            <p>{INTUITION_REPLIES[intuition].body}</p>
          </div>
        )}
      </section>

      {/* Focused CTA without spoiling full syllabus */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-sky-500/30 bg-sky-500/10 p-4 sm:p-5">
        <p className="text-sm sm:text-base text-slate-100 leading-relaxed">
          برای فهمیدن جوابِ واقعی، اول از یک <strong className="text-sky-300">سکه معمولی</strong> شروع می‌کنیم.
        </p>
        <button
          type="button"
          onClick={() => {
            onCompleteStep();
            onStartJourney();
          }}
          className="shrink-0 inline-flex items-center justify-center gap-2 rounded-xl bg-sky-500 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-sky-400 transition-colors min-h-[44px]"
        >
          <span>شروع آزمایش اول</span>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
};
