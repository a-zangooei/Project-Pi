import React, { useMemo, useState } from 'react';
import { buildIndependentTrialsCurve } from '../../lib/coinToss';
import { formatFaNumber, formatPercentFa } from '../../lib/persianFormat';
import { LearnMore } from '../LearnMore';

interface Lesson3WhatInfinityChangesProps {
  onCompleteStep: () => void;
}

const SINGLE_EVENT_OPTIONS = [
  { id: '10', label: 'یک رقم مشخص (۱ در ۱۰)', p: 0.1 },
  { id: '32', label: '۵ بار شیر پیاپی (۱ در ۳۲)', p: 1 / 32 },
  { id: '100', label: 'الگوی ۲ رقمی (۱ در ۱۰۰)', p: 0.01 },
  { id: '1000', label: 'الگوی ۳ رقمی (۱ در ۱٬۰۰۰)', p: 0.001 },
] as const;

export const Lesson3WhatInfinityChanges: React.FC<Lesson3WhatInfinityChangesProps> = ({
  onCompleteStep,
}) => {
  const [selectedEventId, setSelectedEventId] = useState<'10' | '32' | '100' | '1000'>('32');
  const [trials, setTrials] = useState<number>(120);

  const selectedEvent =
    SINGLE_EVENT_OPTIONS.find((e) => e.id === selectedEventId) ?? SINGLE_EVENT_OPTIONS[1];
  const p = selectedEvent.p;
  const maxSliderTrials = selectedEventId === '1000' ? 6000 : selectedEventId === '100' ? 600 : 250;
  const clampedTrials = Math.min(maxSliderTrials, Math.max(1, trials));

  const probFailOnce = 1 - p;
  const probFailAll = Math.exp(clampedTrials * Math.log1p(-p));
  const probAtLeastOnce = Math.min(1, Math.max(0, 1 - probFailAll));

  const curve = useMemo(
    () => buildIndependentTrialsCurve(p, maxSliderTrials, 48),
    [p, maxSliderTrials]
  );

  const chartW = 380;
  const chartH = 210;
  const padL = 52;
  const padR = 22;
  const padT = 18;
  const padB = 38;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const xForN = (n: number) => padL + ((n - 1) / Math.max(1, maxSliderTrials - 1)) * plotW;
  const yForP = (val: number) => padT + (1 - Math.max(0, Math.min(1, val))) * plotH;

  const pathD = curve
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xForN(pt.trials).toFixed(1)} ${yForP(pt.probability).toFixed(1)}`)
    .join(' ');

  const midTick = Math.round(maxSliderTrials / 2);

  return (
    <article className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-50 leading-snug text-balance">
          اگر بی‌وقفه ادامه دهیم و هیچ‌وقت متوقف نشویم، آیا اتفاقی با شانس کوچکِ مثبت می‌تواند تا ابد رخ ندهد؟
        </h1>
        <p className="text-base text-slate-200 leading-relaxed">
          این مهم‌ترین پرسش کل این سایت است. قبل از اینکه حتی یک فرمول ببینیم، بیایید خودِ ایده را به سه قدمِ کاملاً روشن بشکنیم.
        </p>
      </header>

      {/* Pick single-trial event + n slider */}
      <section className="rounded-xl border border-slate-800 bg-[#10182B] p-4 sm:p-6 space-y-5">
        <div className="space-y-2">
          <span className="block text-xs font-medium text-slate-300">
            یک اتفاق با شانسِ مثبت اما کوچک انتخاب کنید:
          </span>
          <div className="flex flex-wrap gap-2">
            {SINGLE_EVENT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setSelectedEventId(opt.id);
                  setTrials(opt.id === '1000' ? 1500 : opt.id === '100' ? 150 : 60);
                  onCompleteStep();
                }}
                className={`rounded-lg border px-3 py-2 text-xs sm:text-sm font-medium transition-colors min-h-[40px] ${
                  selectedEventId === opt.id
                    ? 'border-sky-400 bg-sky-500/20 text-white'
                    : 'border-slate-700 bg-[#0B1120] text-slate-200 hover:border-slate-500'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs sm:text-sm">
            <label htmlFor="inf-trials-slider" className="font-medium text-slate-100">
              تعداد تلاش‌های مستقل (<span dir="ltr" className="font-mono text-sky-300">n</span>)
            </label>
            <span className="font-bold text-sky-300 tabular-nums">
              {formatFaNumber(clampedTrials)} تلاش
            </span>
          </div>
          <input
            id="inf-trials-slider"
            type="range"
            dir="ltr"
            min={1}
            max={maxSliderTrials}
            step={1}
            value={clampedTrials}
            onChange={(e) => {
              setTrials(Number(e.target.value));
              onCompleteStep();
            }}
            className="w-full accent-sky-400 cursor-pointer"
          />
        </div>

        {/* 3 Plain-Persian Steps BEFORE formula */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-4 space-y-1.5">
            <div className="text-xs font-semibold text-slate-300">۱. شانسِ «نشدن» در یک بار</div>
            <div className="text-2xl font-bold text-slate-100 tabular-nums">
              {formatPercentFa(probFailOnce, 2)}
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              اگر شانس رخ دادنِ یک بار برابر <span dir="ltr" className="font-mono text-sky-300">p</span> باشد، شانس اینکه در آن یک تلاش رخ ندهد می‌شود <span dir="ltr" className="font-mono">1 - p</span>.
            </p>
          </div>

          <div className="rounded-xl border border-amber-500/30 bg-[#0B1120] p-4 space-y-1.5">
            <div className="text-xs font-semibold text-amber-300">
              ۲. شانسِ نشدن در هر {formatFaNumber(clampedTrials)} بار
            </div>
            <div className="text-2xl font-bold text-amber-300 tabular-nums">
              {formatPercentFa(probFailAll, 2)}
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              هر بار باید شانسِ شکستِ قبلی دوباره در <span dir="ltr" className="font-mono">1 - p</span> ضرب شود. با بزرگ شدن <span dir="ltr" className="font-mono">n</span>، این حاصل‌ضرب کوچک و کوچک‌تر می‌شود.
            </p>
          </div>

          <div className="rounded-xl border border-emerald-500/35 bg-[#0B1120] p-4 space-y-1.5">
            <div className="text-xs font-semibold text-emerald-300">
              ۳. شانسِ «دست‌کم یک بار دیدن»
            </div>
            <div className="text-2xl font-bold text-emerald-300 tabular-nums">
              {formatPercentFa(probAtLeastOnce, 2)}
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              کافی است حالتِ «هیچ‌وقت رخ ندهد» را از کل (<span dir="ltr" className="font-mono">1</span>) کم کنیم!
            </p>
          </div>
        </div>

        {/* Formula clearly readable AFTER the 3 everyday steps */}
        <div className="rounded-lg border border-slate-800 bg-[#080D1A] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm">
          <span className="text-slate-200">
            حالا همان سه قدم را کنار هم بنویسیم:
          </span>
          <div dir="ltr" className="font-mono text-sky-300 font-semibold">
            P(at least once in n trials) = 1 - (1 - p)^n = {(probAtLeastOnce * 100).toFixed(2)}%
          </div>
        </div>
      </section>

      {/* Chart + Finite vs Unlimited Comparison */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-6 rounded-xl border border-slate-800 bg-[#0E1629] p-4 space-y-3">
          <div className="text-xs sm:text-sm font-medium text-slate-200">
            رشد احتمال موفقیت با افزایش تعداد تلاش‌ها (<span dir="ltr" className="font-mono text-sky-300">n</span>)
          </div>
          <div dir="ltr">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full h-auto"
              role="img"
              aria-label="نمودار رسیدن احتمال یک ناقص به صد درصد با افزایش تعداد آزمایش‌ها"
            >
              {[0, 0.5, 1].map((tick) => {
                const y = yForP(tick);
                return (
                  <g key={tick}>
                    <line x1={padL} y1={y} x2={chartW - padR} y2={y} stroke="#1E293B" strokeWidth="1" />
                    <text x={padL - 8} y={y + 5} textAnchor="end" fill="#CBD5E1" fontSize="14">
                      {formatFaNumber(Math.round(tick * 100))}٪
                    </text>
                  </g>
                );
              })}
              {[1, midTick, maxSliderTrials].map((nTick) => (
                <text
                  key={nTick}
                  x={xForN(nTick)}
                  y={chartH - 12}
                  textAnchor="middle"
                  fill="#CBD5E1"
                  fontSize="13"
                >
                  {formatFaNumber(nTick)}
                </text>
              ))}
              <path d={pathD} fill="none" stroke="#38BDF8" strokeWidth="2.5" strokeLinejoin="round" />
              <circle
                cx={xForN(clampedTrials)}
                cy={yForP(probAtLeastOnce)}
                r="5.5"
                fill="#10B981"
                stroke="#0B1120"
                strokeWidth="2"
              />
            </svg>
          </div>
        </div>

        {/* Contrast: Huge finite vs Unlimited + Almost Surely */}
        <div className="lg:col-span-6 space-y-3.5">
          <div className="rounded-xl border border-slate-800 bg-[#10182B] p-4 space-y-1.5">
            <h2 className="text-sm sm:text-base font-bold text-slate-100">
              یک میلیون بار آزمایش هنوز «متناهی» است
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              در هیچ عدد محدودی — حتی یک میلیارد یا یک تریلیون بار — مقدار <span dir="ltr" className="font-mono text-amber-300">(1 - p)^n</span> کاملاً صفر نمی‌شود. پس در هر آزمایش محدود، همیشه یک شانس بسیار ریز برای شکست باقی می‌ماند.
            </p>
          </div>

          <div className="rounded-xl border border-sky-500/35 bg-[#10182B] p-4 space-y-2">
            <h2 className="text-sm sm:text-base font-bold text-sky-300">
              معنای «تقریباً به‌طور قطع» در بی‌نهایت چیست؟
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              وقتی آزمایش‌ها واقعاً هیچ‌جا تمام نشوند، احتمال شکستِ همیشگی برابر <strong className="text-slate-50">صفر</strong> و احتمال رخ دادن برابر <strong className="text-emerald-300">۱ (یا ۱۰۰٪)</strong> می‌شود. ریاضیدان‌ها به این می‌گویند «تقریباً به‌طور قطع»: نه به این معنا که رخ ندادنِ همیشگی از نظر منطقی محال است (مثلاً آوردن خط پشت‌سرهم تا ابد روی کاغذ غیرممکن منطقی نیست)، بلکه شانسش دقیقاً صفر است.
            </p>
          </div>
        </div>
      </section>

      <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-3.5 text-sm text-slate-100 leading-relaxed">
        <strong className="text-sky-300">برداشت این بخش: </strong>
        بی‌نهایت یعنی پایان نداشتنِ فرصت‌ها؛ در تلاش‌های محدود هیچ‌وقت قطعیت کامل نیست، اما با ادامه بی‌وقفه، احتمال رخ ندادن به صفر می‌رسد.
      </div>

      <LearnMore title="یک نکته ظریف: چرا احتمال ۱ دقیقاً برابر «اجبار منطقی» نیست؟">
        <p>
          روی کاغذ می‌توانید دنباله‌ای بنویسید که تا ابد فقط عدد <span dir="ltr" className="font-mono">7</span> یا فقط «خط» باشد و هرگز الگوی شما در آن نیاید. چنین دنباله‌ای از نظر منطقی وجود دارد؛ اما در میان تمام دنباله‌های تصادفی بی‌نهایت، سهمِ چنین دنباله‌های استثنایی دقیقاً صفر است. به همین دلیل در نظریه احتمال به‌جای «قطعاً»، عبارت دقیق‌تر «تقریباً به‌طور قطع» را به کار می‌برند.
        </p>
      </LearnMore>
    </article>
  );
};
