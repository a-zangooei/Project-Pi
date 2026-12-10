import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  CheckCircle2,
  AlertCircle,
  Info,
  HelpCircle,
  Sparkles,
  Play,
  Pause,
  RotateCcw,
} from 'lucide-react';
import { PI_DECIMAL_DIGITS, PI_DIGITS_COUNT, PI_DATASET_SOURCE } from '../../data/piDigits';
import { findAllMatchIndices, searchPiDigits } from '../../lib/piSearch';
import { getBirthdayOddsSummary } from '../../lib/piChallenge';
import { formatFaNumber, formatPercentFa } from '../../lib/persianFormat';
import { DigitHighlighter } from '../DigitHighlighter';
import { PiDigitMapCanvas } from '../PiDigitMapCanvas';
import { PiOrRandomGame } from '../PiOrRandomGame';
import { LearnMore } from '../LearnMore';

interface Lesson5InvestigatePiProps {
  seed: string;
  query: string;
  resetNonce?: number;
  onChangeQuery: (newQuery: string) => void;
  onCompleteStep: () => void;
}

type BirthdayGuess = 'yes' | 'no' | 'skipped';

const PRESET_PATTERNS = [
  { label: '800102', hint: '۲ فروردین ۱۳۸۰' },
  { label: '1379', hint: '۴ رقمی' },
  { label: '999999', hint: 'شش ۹ پیاپی' },
  { label: '20001231', hint: '۸ رقمی' },
];

export const Lesson5InvestigatePi: React.FC<Lesson5InvestigatePiProps> = ({
  seed,
  query,
  resetNonce = 0,
  onChangeQuery,
  onCompleteStep,
}) => {
  // Visual Circle Unroll interactive stage
  const [unrollProgress, setUnrollProgress] = useState<number>(100);
  const [isUnrolling, setIsUnrolling] = useState<boolean>(false);

  // Guess-first + Pi Search + Optional Map
  const [guess, setGuess] = useState<BirthdayGuess | null>(null);
  const [showMap, setShowMap] = useState<boolean>(false);
  const [inspectedPosition, setInspectedPosition] = useState<number | null>(null);

  useEffect(() => {
    if (resetNonce > 0) {
      setGuess(null);
      setInspectedPosition(null);
      setUnrollProgress(100);
      setIsUnrolling(false);
    }
  }, [resetNonce]);

  useEffect(() => {
    if (!isUnrolling) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setUnrollProgress(100);
      setIsUnrolling(false);
      return;
    }
    const timer = window.setInterval(() => {
      setUnrollProgress((prev) => {
        if (prev >= 100) {
          setIsUnrolling(false);
          return 100;
        }
        return Math.min(100, prev + 3);
      });
    }, 35);
    return () => window.clearInterval(timer);
  }, [isUnrolling]);

  const result = useMemo(() => searchPiDigits(PI_DECIMAL_DIGITS, query, 22), [query]);
  const allMatchIndices = useMemo(
    () => (result.isValid && result.query ? findAllMatchIndices(PI_DECIMAL_DIGITS, result.query) : []),
    [result.isValid, result.query]
  );
  const birthdayOdds = useMemo(() => getBirthdayOddsSummary(PI_DIGITS_COUNT), []);

  const handleQueryUpdate = (next: string) => {
    setInspectedPosition(null);
    onChangeQuery(next);
    onCompleteStep();
  };

  const handleGuess = (picked: BirthdayGuess) => {
    setGuess(picked);
    onCompleteStep();
  };

  const isRevealed = guess !== null;

  // Responsive SVG geometry with generous margins so 0, 1d..3d and π·d never clip or overlap on 390px screens
  const svgW = 540;
  const svgH = 185;
  const rulerY = 138;
  const startX = 68;
  const dPx = 112;
  const radius = dPx / 2;
  const travelPx = (unrollProgress / 100) * Math.PI * dPx;
  const circleX = startX + travelPx;
  const circleY = rulerY - radius;
  const piMarkX = startX + Math.PI * dPx;

  return (
    <article className="space-y-7">
      <header className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-50 leading-snug text-balance">
          نوبت عدد پی: آیا در ارقام واقعی <span dir="ltr" className="font-mono text-sky-300">π</span> هم همین اتفاق می‌افتد؟
        </h1>
        <p className="text-base text-slate-200 leading-relaxed">
          تا اینجا درباره ارقام تصادفی حرف زدیم. عدد پی تصادفی نیست — از اندازه یک دایره ساده می‌آید.
        </p>
      </header>

      {/* Beat 1: Visual Circle Circumference-to-Diameter Unroll + Pi Digit Reveal */}
      <section
        aria-label="رابطه دایره با عدد پی و نمایش ارقام آن"
        className="rounded-2xl border border-slate-800 bg-[#080D1A] p-4 sm:p-6 space-y-5"
      >
        <div className="space-y-1">
          <h2 className="text-base sm:text-lg font-bold text-slate-50">
            یک دایره را روی خط‌کش باز کن: همیشه کمی بیشتر از ۳ برابر قطرش است
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            لغزنده را بکش یا حرکت را پخش کن تا ببینی محیط دایره دقیقاً تا کجا باز می‌شود.
          </p>
        </div>

        <div dir="ltr" className="rounded-xl border border-slate-800 bg-[#0D1528] p-2 sm:p-3 overflow-hidden">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full h-auto block"
            role="img"
            aria-label="باز شدن محیط دایره به اندازه عدد پی برابر قطر"
          >
            {/* Diameter reference grid 1d, 2d, 3d */}
            {[1, 2, 3].map((m) => (
              <g key={m}>
                <line
                  x1={startX + m * dPx}
                  y1={36}
                  x2={startX + m * dPx}
                  y2={rulerY + 10}
                  stroke="#1E293B"
                  strokeDasharray="4 4"
                />
                <text
                  x={startX + m * dPx}
                  y={rulerY + 30}
                  textAnchor="middle"
                  fill="#CBD5E1"
                  fontSize="14"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {m}d
                </text>
              </g>
            ))}

            {/* Separated top label for pi*d so it never collides with 3d */}
            <line
              x1={piMarkX}
              y1={28}
              x2={piMarkX}
              y2={rulerY + 10}
              stroke="#38BDF8"
              strokeDasharray="3 3"
              strokeWidth="1.5"
            />
            <text
              x={Math.min(svgW - 64, piMarkX)}
              y={18}
              textAnchor="middle"
              fill="#38BDF8"
              fontSize="14"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
            >
              π·d ≈ 3.14159d
            </text>

            {/* Ruler */}
            <line x1={startX} y1={rulerY} x2={svgW - 20} y2={rulerY} stroke="#64748B" strokeWidth="2" />
            <text
              x={startX}
              y={rulerY + 30}
              textAnchor="middle"
              fill="#CBD5E1"
              fontSize="14"
              fontFamily="JetBrains Mono, monospace"
            >
              0
            </text>

            {/* Unrolled bright line */}
            <line
              x1={startX}
              y1={rulerY}
              x2={startX + travelPx}
              y2={rulerY}
              stroke="#38BDF8"
              strokeWidth="4.5"
              strokeLinecap="round"
            />

            {/* Rolling wheel */}
            <g transform={`translate(${circleX}, ${circleY})`}>
              <circle cx={0} cy={0} r={radius} fill="#10182B" stroke="#38BDF8" strokeWidth="2.5" />
              <g transform={`rotate(${(unrollProgress / 100) * 360})`}>
                <line x1={-radius} y1={0} x2={radius} y2={0} stroke="#94A3B8" strokeDasharray="3 3" />
                <circle cx={0} cy={radius} r="4.5" fill="#F59E0B" />
              </g>
            </g>
          </svg>
        </div>

        {/* Unroll Controls: Slider + Play/Reset */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (unrollProgress >= 100) setUnrollProgress(0);
                setIsUnrolling((p) => !p);
                onCompleteStep();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 min-h-[38px]"
            >
              {isUnrolling ? <Pause className="h-3.5 w-3.5" aria-hidden="true" /> : <Play className="h-3.5 w-3.5" aria-hidden="true" />}
              <span>{isUnrolling ? 'توقف' : 'باز کردن دایره'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsUnrolling(false);
                setUnrollProgress(0);
                onCompleteStep();
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-[#10182B] px-3 py-2 text-xs text-slate-200 hover:border-slate-500 min-h-[38px]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>از ابتدا</span>
            </button>
          </div>
          <div className="flex-1 flex items-center gap-3">
            <input
              aria-label="درصد باز شدن دایره"
              type="range"
              dir="ltr"
              min={0}
              max={100}
              step={1}
              value={unrollProgress}
              onChange={(e) => {
                setIsUnrolling(false);
                setUnrollProgress(Number(e.target.value));
                onCompleteStep();
              }}
              className="w-full accent-sky-400 cursor-pointer"
            />
            <span dir="ltr" className="font-mono text-xs sm:text-sm font-bold text-sky-300 w-24 text-right shrink-0">
              {((unrollProgress / 100) * Math.PI).toFixed(4)}d
            </span>
          </div>
        </div>

        {/* Decimal Digits Reveal */}
        <div className="rounded-xl border border-slate-800 bg-[#10182B] p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-300">شروع دنباله اعشاری عدد پی:</span>
            <span className="text-sky-300 font-medium">ادامه دارد تا بی‌نهایت...</span>
          </div>
          <div dir="ltr" className="font-mono text-base sm:text-xl tracking-wider text-slate-100 break-all leading-relaxed">
            <span className="text-amber-300 font-bold">3.</span>
            <span>{PI_DECIMAL_DIGITS.slice(0, 64)}</span>
            <span className="text-slate-500">...</span>
          </div>
        </div>
      </section>

      {/* Beat 2: Irrational vs Unproven Normality Visual Contrast */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-800 bg-[#10182B] p-4 sm:p-5 space-y-2">
          <div className="text-xs font-bold text-emerald-300">۱. آنچه درباره پی ثابت شده</div>
          <h2 className="text-base font-bold text-slate-50">بی‌پایان است و تکرار دوره‌ای ندارد</h2>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
            عدد پی «گنگ» است؛ یعنی رقم‌هایش هیچ‌وقت تمام نمی‌شوند و هیچ‌وقت وارد یک چرخه تکراری ثابت (مثل <span dir="ltr" className="font-mono">121212...</span>) نمی‌گردند.
          </p>
        </div>

        <div className="rounded-2xl border border-amber-500/35 bg-[#10182B] p-4 sm:p-5 space-y-2">
          <div className="text-xs font-bold text-amber-300">۲. آنچه هنوز ثابت نشده</div>
          <h2 className="text-base font-bold text-slate-50">همه الگوها حتماً داخلش هستند؟</h2>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
            گنگ بودن به‌تنهایی همه رقم‌ها را تضمین نمی‌کند! مثلاً{' '}
            <span dir="ltr" className="font-mono text-sky-300">0.101001000100001...</span> هم بی‌پایان است، اما حتی یک <span dir="ltr" className="font-mono">2</span> ندارد. «نرمال بودن» پی هنوز اثبات نشده است.
          </p>
        </div>
      </section>

      {/* Beat 3: Guess First + Real 100k Pi Search */}
      <section
        aria-label="حدس و جستجو در ۱۰۰ هزار رقم واقعی پی"
        className="rounded-2xl border border-slate-800 bg-[#10182B] p-4 sm:p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-sky-400 shrink-0" aria-hidden="true" />
            <h2 className="text-base font-bold text-slate-50">
              فکر می‌کنی تاریخ تولدت در ۱۰۰٬۰۰۰ رقم اول پی هست؟
            </h2>
          </div>
          {!isRevealed && (
            <button
              type="button"
              onClick={() => handleGuess('skipped')}
              className="text-xs text-slate-300 underline underline-offset-4 hover:text-sky-300 min-h-[32px]"
            >
              رفتن مستقیم به جستجو
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => handleGuess('yes')}
            aria-pressed={guess === 'yes'}
            className={`rounded-xl border px-4 py-2.5 text-xs sm:text-sm font-medium transition-colors min-h-[44px] ${
              guess === 'yes'
                ? 'border-sky-400 bg-sky-500/20 text-white'
                : 'border-slate-700 bg-[#0B1120] text-slate-100 hover:border-sky-400/60'
            }`}
          >
            آره، احتمالاً پیدا می‌شود
          </button>
          <button
            type="button"
            onClick={() => handleGuess('no')}
            aria-pressed={guess === 'no'}
            className={`rounded-xl border px-4 py-2.5 text-xs sm:text-sm font-medium transition-colors min-h-[44px] ${
              guess === 'no'
                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                : 'border-slate-700 bg-[#0B1120] text-slate-100 hover:border-emerald-400/60'
            }`}
          >
            نه، ۱۰۰٬۰۰۰ رقم احتمالاً کافی نیست
          </button>
        </div>

        {isRevealed && (
          <div
            data-testid="birthday-guess-reveal"
            className="animate-soft-reveal rounded-xl border border-slate-700/80 bg-[#0B1120] p-4 space-y-2 text-xs sm:text-sm text-slate-200 leading-relaxed"
          >
            <div className="flex items-center gap-2 font-semibold text-sky-300">
              <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {guess === 'no'
                  ? 'درست حدس زدید!'
                  : guess === 'yes'
                  ? 'نتیجه واقعی غافلگیرکننده است:'
                  : 'برآورد برای ۱۰۰٬۰۰۰ رقم اول:'}
              </span>
            </div>
            <p>
              حتی اگر پی مثل یک دنباله تصادفیِ یکنواخت رفتار کند، یک تاریخ ۶ رقمی مثل{' '}
              <span dir="ltr" className="font-mono text-sky-300">800102</span> تنها{' '}
              <strong className="text-emerald-300">{formatPercentFa(birthdayOdds.prob6DigitIn100k, 1)}</strong>{' '}
              شانس دیدن در ۱۰۰٬۰۰۰ رقم اول دارد و تاریخ ۸ رقمی فقط{' '}
              <strong className="text-amber-300">{formatPercentFa(birthdayOdds.prob8DigitIn100k, 2)}</strong>! بیایید خودمان درون ارقام واقعی بگردیم:
            </p>
          </div>
        )}

        {/* Search Input + Presets */}
        <div className="space-y-3 border-t border-slate-800 pt-4">
          <div className="space-y-1.5">
            <label htmlFor="pi-search-input" className="block text-xs font-medium text-slate-200">
              جستجو در {formatFaNumber(PI_DIGITS_COUNT)} رقم واقعی پس از ممیز (<span dir="ltr" className="font-mono">3.14159...</span>):
            </label>
            <div className="relative flex items-center">
              <Search className="absolute right-3.5 h-4 w-4 text-slate-300 pointer-events-none" aria-hidden="true" />
              <input
                id="pi-search-input"
                type="text"
                dir="ltr"
                inputMode="numeric"
                value={query}
                onChange={(e) => handleQueryUpdate(e.target.value)}
                placeholder="مثلاً 800102 یا 1379"
                className="w-full rounded-xl border border-slate-700 bg-[#0B1120] pr-10 pl-4 py-2.5 text-base font-mono text-sky-200 placeholder-slate-400 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30 min-h-[44px]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-300">نمونه‌ها:</span>
            {PRESET_PATTERNS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  if (!isRevealed) setGuess('skipped');
                  handleQueryUpdate(preset.label);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition-colors min-h-[38px] ${
                  result.query === preset.label
                    ? 'border-sky-400 bg-sky-500/20 text-white'
                    : 'border-slate-700 bg-[#0B1120] text-slate-200 hover:border-slate-500'
                }`}
              >
                <span dir="ltr" className="font-mono font-semibold text-sky-300">{preset.label}</span>
                <span className="text-slate-300">({preset.hint})</span>
              </button>
            ))}
          </div>

          {!isRevealed ? (
            <div className="rounded-xl border border-dashed border-slate-700 bg-[#0B1120] p-4 text-center text-sm text-slate-300">
              برای دیدن نتیجه جستجو، اول یکی از دو گزینه بالا را حدس بزنید.
            </div>
          ) : !result.isValid ? (
            <div role="alert" className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 flex items-center gap-2.5 text-sm text-amber-200">
              <AlertCircle className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
              <span>{result.validationError}</span>
            </div>
          ) : result.found && result.context ? (
            <div className="rounded-xl border border-emerald-500/35 bg-[#0B1120] p-4 space-y-4">
              <div className="flex items-center gap-2 text-sm sm:text-base font-semibold text-emerald-300">
                <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>
                  الگوی <span dir="ltr" className="font-mono text-white mx-1">{result.query}</span> در جایگاه{' '}
                  {formatFaNumber(result.firstPosition1Based!)} پیدا شد ({formatFaNumber(result.totalOccurrences)} بار در این برش).
                </span>
              </div>
              <DigitHighlighter
                digits={`${result.context.before}${result.context.match}${result.context.after}`}
                pattern={result.query}
                matchIndices={[result.context.before.length]}
                startPosition1Based={result.context.startPosition1Based}
              />
            </div>
          ) : (
            <div className="rounded-xl border border-amber-500/35 bg-[#0B1120] p-4 flex items-start gap-3">
              <Info className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1 text-sm text-slate-200 leading-relaxed">
                <div className="font-semibold text-amber-200">
                  ما این الگو (<span dir="ltr" className="font-mono text-white">{result.query}</span>) را در {formatFaNumber(result.searchedDigitsCount)} رقمِ در دسترسِ این آزمایش پیدا نکردیم.
                </div>
                <p className="text-xs sm:text-sm text-slate-300">
                  این فقط یعنی در ۱۰۰٬۰۰۰ رقم اول دیده نشد؛ نه اینکه در ادامه ارقام پی هم وجود ندارد.
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Secondary Collapsible 100k Pi Map */}
      {isRevealed && (
        <section className="rounded-2xl border border-slate-800 bg-[#10182B] p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-sm sm:text-base font-semibold text-slate-100">
                نمای کلی ۱۰۰٬۰۰۰ رقم پی به‌صورت نقشه رنگی (اختیاری)
              </h2>
              <p className="text-xs sm:text-sm text-slate-300">
                هر رقم یک نقطه رنگی است؛ جاهایی که الگوی شما پیدا شده با رنگ طلایی مشخص می‌شوند.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowMap((s) => !s);
                onCompleteStep();
              }}
              className="rounded-xl border border-slate-700 bg-[#0B1120] px-3.5 py-2 text-xs font-medium text-sky-300 hover:border-sky-400/60 min-h-[40px]"
            >
              {showMap ? 'بستن نقشه ۱۰۰٬۰۰۰ رقم' : 'نمایش نقشه ۱۰۰٬۰۰۰ رقم'}
            </button>
          </div>

          {showMap && (
            <div className="space-y-2 pt-1">
              <PiDigitMapCanvas
                query={result.isValid ? result.query : ''}
                matchIndices={allMatchIndices}
                onInspectPosition={(pos) => {
                  setInspectedPosition(pos);
                  onCompleteStep();
                }}
              />
              {inspectedPosition !== null && (
                <div className="text-xs text-slate-300 text-center tabular-nums">
                  نقطه انتخابی روی نقشه: رقم {formatFaNumber(inspectedPosition)}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Visual Test: Pi vs Random */}
      <div className="space-y-2">
        <PiOrRandomGame seed={seed} onCompleteStep={onCompleteStep} />
        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed px-1">
          نکته علمی: اینکه با چشم نتوانیم برش واقعی پی را از ارقام تصادفی تشخیص دهیم نشان می‌دهد پی ظاهری شبیه تصادف دارد، اما این آزمایش چشمی به‌تنهایی اثباتِ نرمال بودن پی نیست.
        </p>
      </div>

      <LearnMore title="منبع ارقام واقعی عدد پی">
        <p className="text-xs sm:text-sm text-slate-300">
          تمامی جستجوها روی <strong className="text-slate-100">{formatFaNumber(PI_DIGITS_COUNT)} رقم تأییدشده واقعی پی</strong> انجام می‌شود: {PI_DATASET_SOURCE}
        </p>
      </LearnMore>
    </article>
  );
};
