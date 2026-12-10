import React, { useMemo, useState } from 'react';
import { buildIndependentTrialsCurve } from '../../lib/coinToss';
import { formatFaNumber, formatPercentFa } from '../../lib/persianFormat';
import { LearnMore } from '../LearnMore';

interface Lesson3WhatInfinityChangesProps {
  onCompleteStep: () => void;
}

const SINGLE_EVENT_OPTIONS = [
  { id: '10', label: 'یک رقم مشخص (۱ از ۱۰)', p: 0.1, maxN: 120 },
  { id: '32', label: '۵ شیرِ پیاپی (۱ از ۳۲)', p: 1 / 32, maxN: 240 },
  { id: '100', label: 'دو رقم مشخص (۱ از ۱۰۰)', p: 0.01, maxN: 600 },
  { id: '1000', label: 'سه رقم مشخص (۱ از ۱٬۰۰۰)', p: 0.001, maxN: 5000 },
] as const;

export const Lesson3WhatInfinityChanges: React.FC<Lesson3WhatInfinityChangesProps> = ({
  onCompleteStep,
}) => {
  const [selectedEventId, setSelectedEventId] = useState<'10' | '32' | '100' | '1000'>('32');
  const [trials, setTrials] = useState<number>(30);

  const selectedEvent =
    SINGLE_EVENT_OPTIONS.find((e) => e.id === selectedEventId) ?? SINGLE_EVENT_OPTIONS[1];
  const p = selectedEvent.p;
  const maxN = selectedEvent.maxN;
  const clampedTrials = Math.min(maxN, Math.max(1, trials));

  const probFailAll = Math.exp(clampedTrials * Math.log1p(-p));
  const probAtLeastOnce = Math.min(1, Math.max(0, 1 - probFailAll));

  // Visual opportunity tiles (capped at 120 visible dots cleanly scaled)
  const visibleTileCount = Math.min(100, clampedTrials);

  const curve = useMemo(() => buildIndependentTrialsCurve(p, maxN, 40), [p, maxN]);
  const chartW = 360;
  const chartH = 180;
  const padL = 48;
  const padR = 20;
  const padT = 16;
  const padB = 34;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;
  const xForN = (n: number) => padL + ((n - 1) / Math.max(1, maxN - 1)) * plotW;
  const yForP = (val: number) => padT + (1 - Math.max(0, Math.min(1, val))) * plotH;
  const pathD = curve
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xForN(pt.trials).toFixed(1)} ${yForP(pt.probability).toFixed(1)}`)
    .join(' ');

  return (
    <article className="space-y-7">
      <header className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-50 leading-snug text-balance">
          وقتی تعداد فرصت‌ها همین‌طور بیشتر می‌شود چه اتفاقی می‌افتد؟
        </h1>
        <p className="text-base text-slate-200 leading-relaxed">
          فرض کن هر تلاشِ تکی شانس بسیار کمی دارد. اما به‌جای یک بار تلاش، فرصت‌های تازه را کنار هم می‌چینیم.
        </p>
      </header>

      {/* Main Visual Opportunity Stage */}
      <section className="rounded-2xl border border-slate-800 bg-[#080D1A] p-4 sm:p-6 space-y-6">
        <div className="space-y-2">
          <span className="block text-xs font-medium text-slate-300">شانسِ یک تلاشِ تنها چقدر است؟</span>
          <div className="flex flex-wrap gap-2">
            {SINGLE_EVENT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setSelectedEventId(opt.id);
                  setTrials(opt.id === '1000' ? 500 : opt.id === '100' ? 80 : 30);
                  onCompleteStep();
                }}
                className={`rounded-xl border px-3 py-2 text-xs sm:text-sm font-medium transition-colors min-h-[40px] ${
                  selectedEventId === opt.id
                    ? 'border-sky-400 bg-sky-500/20 text-white'
                    : 'border-slate-700 bg-[#10182B] text-slate-200 hover:border-slate-500'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Control + Quick Step Multipliers */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <label htmlFor="inf-trials-slider" className="font-medium text-slate-100">
              تعداد فرصت‌های مستقل:
            </label>
            <div className="flex items-center gap-2">
              <strong className="text-sky-300 text-lg tabular-nums">
                {formatFaNumber(clampedTrials)} بار
              </strong>
              <button
                type="button"
                onClick={() => {
                  setTrials((prev) => Math.min(maxN, Math.max(1, prev * 2)));
                  onCompleteStep();
                }}
                className="rounded-lg border border-sky-500/40 bg-sky-500/15 px-2.5 py-1 text-xs font-medium text-sky-200 hover:bg-sky-500/25 min-h-[34px]"
              >
                ۲ برابر کن
              </button>
            </div>
          </div>

          <input
            id="inf-trials-slider"
            type="range"
            dir="ltr"
            min={1}
            max={maxN}
            step={1}
            value={clampedTrials}
            onChange={(e) => {
              setTrials(Number(e.target.value));
              onCompleteStep();
            }}
            className="w-full accent-sky-400 cursor-pointer"
          />
        </div>

        {/* Visual Split Bar: Chance Found vs Still Missed */}
        <div className="rounded-xl border border-slate-800 bg-[#0D1528] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="text-emerald-300 font-bold tabular-nums">
              شانس دست‌کم یک بار دیدن: {formatPercentFa(probAtLeastOnce, 2)}
            </span>
            <span className="text-amber-300 font-medium tabular-nums">
              شانس اینکه هیچ‌وقت رخ ندهد: {formatPercentFa(probFailAll, 2)}
            </span>
          </div>

          <div className="h-5 w-full overflow-hidden rounded-full bg-amber-500/30 border border-slate-700 flex">
            <div
              className="h-full bg-emerald-400 transition-all duration-200"
              style={{ width: `${Math.max(1, probAtLeastOnce * 100)}%` }}
            />
          </div>

          {/* Opportunity Grid Metaphor */}
          <div className="space-y-1.5 pt-2">
            <div className="text-xs text-slate-400">
              هر خانه = یک شانس تازه ({clampedTrials > 100 ? `نمایش ۱۰۰ خانه از ${formatFaNumber(clampedTrials)} تلاش` : `${formatFaNumber(clampedTrials)} خانه`}):
            </div>
            <div className="flex flex-wrap gap-1" aria-hidden="true">
              {Array.from({ length: visibleTileCount }).map((_, idx) => (
                <span
                  key={idx}
                  className="h-3 w-3 rounded-xs bg-sky-400/75"
                />
              ))}
            </div>
          </div>
        </div>

        {/* Clear Finite vs Infinite Boundary Explanation AFTER interaction */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-slate-800 bg-[#10182B] p-4 space-y-1.5">
            <h2 className="text-sm sm:text-base font-bold text-amber-200">
              در تلاشِ محدود، نوارِ زرد کاملاً ناپدید نمی‌شود
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              هر چقدر عدد تلاش را بالا ببری — حتی یک میلیون یا یک میلیارد بار — هنوز بخشِ خیلی کوچکی برای «اصلاً اتفاق نیفتادن» باقی می‌ماند. عدد بزرگ، بی‌نهایت نیست.
            </p>
          </div>

          <div className="rounded-xl border border-sky-500/35 bg-[#10182B] p-4 space-y-1.5">
            <h2 className="text-sm sm:text-base font-bold text-sky-300">
              اما وقتی هیچ‌وقت متوقف نشویم چه؟
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              در ریاضی به حالتی که آزمایش بدون پایان ادامه پیدا کند می‌گویند «تقریباً به‌طور قطع» رخ می‌دهد: سهمِ نرسیدن صفر می‌شود، با این حال در هیچ لحظه متناهی تضمینی وجود ندارد.
            </p>
          </div>
        </div>
      </section>

      {/* Optional Deeper Layer */}
      <LearnMore title="پشت صحنه ریاضی: فرمول ۱ - (۱ - p)^n و نمودار رشد">
        <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
          اگر شانس رخ دادنِ یک تلاش برابر <span dir="ltr" className="font-mono text-sky-300">p</span> باشد، شانسِ <strong className="text-white">رخ ندادن</strong> در یک تلاش برابر <span dir="ltr" className="font-mono">1 - p</span> است. برای اینکه در <span dir="ltr" className="font-mono">n</span> تلاشِ مستقل هیچ‌کدام موفق نشوند، این عدد را <span dir="ltr" className="font-mono">n</span> بار در خودش ضرب می‌کنیم (<span dir="ltr" className="font-mono text-amber-300">(1 - p)^n</span>). پس احتمال دست‌کم یک بار دیدن می‌شود:
        </p>
        <div dir="ltr" className="rounded-lg bg-[#080D1A] border border-slate-800 px-3 py-2 text-center font-mono text-sm text-sky-300">
          P(at least once in {clampedTrials} trials) = 1 - (1 - {p.toFixed(4)})^{clampedTrials} = {(probAtLeastOnce * 100).toFixed(2)}%
        </div>
        <div dir="ltr" className="pt-2">
          <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-auto max-w-md mx-auto" role="img" aria-label="منحنی صعودی احتمال">
            {[0, 0.5, 1].map((tick) => {
              const y = yForP(tick);
              return (
                <g key={tick}>
                  <line x1={padL} y1={y} x2={chartW - padR} y2={y} stroke="#1E293B" strokeWidth="1" />
                  <text x={padL - 8} y={y + 4} textAnchor="end" fill="#CBD5E1" fontSize="13">
                    {formatFaNumber(Math.round(tick * 100))}٪
                  </text>
                </g>
              );
            })}
            <path d={pathD} fill="none" stroke="#38BDF8" strokeWidth="2.5" strokeLinejoin="round" />
            <circle cx={xForN(clampedTrials)} cy={yForP(probAtLeastOnce)} r="5" fill="#10B981" stroke="#0B1120" strokeWidth="2" />
          </svg>
        </div>
      </LearnMore>
    </article>
  );
};
