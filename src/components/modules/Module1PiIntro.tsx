import React, { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';

interface Module1PiIntroProps {
  onCompleteStep: () => void;
}

export const Module1PiIntro: React.FC<Module1PiIntroProps> = ({ onCompleteStep }) => {
  const [diameter, setDiameter] = useState<number>(64);
  const [unrollProgress, setUnrollProgress] = useState<number>(100);
  const [isAnimating, setIsAnimating] = useState<boolean>(false);

  useEffect(() => {
    onCompleteStep();
  }, [onCompleteStep]);

  useEffect(() => {
    if (!isAnimating) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setUnrollProgress(100);
      setIsAnimating(false);
      return;
    }

    const timer = window.setInterval(() => {
      setUnrollProgress((prev) => {
        if (prev >= 100) {
          setIsAnimating(false);
          return 100;
        }
        return Math.min(100, prev + 2);
      });
    }, 35);

    return () => window.clearInterval(timer);
  }, [isAnimating]);

  const circumference = diameter * Math.PI;
  const ratio = circumference / diameter;

  // SVG coordinate space (fixed, cleanly scaled for diameter 40..100)
  const svgWidth = 620;
  const svgHeight = 220;
  const rulerY = 165;
  const startX = 75;
  const pxPerUnit = 1.45;
  const circleRadius = (diameter * pxPerUnit) / 2;
  const maxTravelPx = circumference * pxPerUnit;
  const travelPx = (unrollProgress / 100) * maxTravelPx;
  const circleCenterX = startX + travelPx;
  const circleCenterY = rulerY - circleRadius;
  const rotationDeg = (unrollProgress / 100) * 360;

  const dPx = diameter * pxPerUnit;

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <div className="text-xs text-slate-400 flex flex-wrap items-center gap-2">
          <span className="text-sky-400 font-medium">بخش اول</span>
          <span aria-hidden="true">·</span>
          <span>مفهوم بنیادی پی و گنگ بودن</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-50 leading-snug text-balance">
          راز عدد پی: وقتی دایره در خط‌کشِ بی‌نهایت باز می‌شود
        </h1>
        <p className="text-slate-300 text-base leading-relaxed max-w-3xl">
          اگر دور هر دایره‌ای را اندازه بگیرید و آن را بر قطر همان دایره تقسیم کنید، چه دایره به‌اندازه یک سکه باشد و چه به‌اندازه یک سیاره، همیشه به یک عدد ثابت می‌رسید: <strong className="text-slate-100">عدد پی (π)</strong>.
        </p>
      </div>

      {/* Display of Pi digits */}
      <div className="rounded-xl border border-slate-800 bg-[#111A2E] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span>نمایش آغاز دنباله اعشاری عدد پی</span>
          <span className="tabular-nums">ادامه بدون پایان و بدون تکرار دوره‌ای</span>
        </div>
        <div
          dir="ltr"
          className="font-mono text-lg sm:text-2xl tracking-wider text-sky-300 overflow-x-auto whitespace-nowrap py-1"
        >
          <span className="text-slate-100 font-bold">π = 3.</span>
          <span>14159</span>{' '}
          <span className="text-indigo-300">26535</span>{' '}
          <span>89793</span>{' '}
          <span className="text-indigo-300">23846</span>{' '}
          <span>26433</span>{' '}
          <span className="text-indigo-300">83279</span>
          <span className="text-slate-500">...</span>
        </div>
      </div>

      {/* Interactive Unrolling Circle Laboratory */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 rounded-xl border border-slate-800 bg-[#0E1629] p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span className="font-medium text-slate-200">آزمایشگاه بصری بازشدن محیط دایره</span>
            <span dir="ltr" className="font-mono text-sky-300 tabular-nums">
              C / d = {circumference.toFixed(2)} / {diameter.toFixed(0)} = {ratio.toFixed(5)}
            </span>
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              className="w-full h-auto min-w-[440px]"
              role="img"
              aria-label="نمودار تعاملی باز شدن محیط دایره روی خط‌کش برحسب قطر"
            >
              {/* Subtle coordinate grid lines */}
              {[1, 2, 3].map((mult) => {
                const gx = startX + mult * dPx;
                return (
                  <g key={mult}>
                    <line
                      x1={gx}
                      y1={30}
                      x2={gx}
                      y2={rulerY + 18}
                      stroke="#1E293B"
                      strokeDasharray="4 4"
                      strokeWidth="1"
                    />
                    <text
                      x={gx}
                      y={rulerY + 34}
                      textAnchor="middle"
                      fill="#94A3B8"
                      fontSize="12"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {mult}d
                    </text>
                  </g>
                );
              })}

              {/* Pi marker */}
              <line
                x1={startX + Math.PI * dPx}
                y1={24}
                x2={startX + Math.PI * dPx}
                y2={rulerY + 20}
                stroke="#38BDF8"
                strokeDasharray="3 3"
                strokeWidth="1.5"
              />
              <text
                x={startX + Math.PI * dPx}
                y={rulerY + 36}
                textAnchor="middle"
                fill="#38BDF8"
                fontSize="12"
                fontWeight="700"
                fontFamily="JetBrains Mono, monospace"
              >
                π·d (3.14159d)
              </text>

              {/* Base ruler */}
              <line
                x1={startX}
                y1={rulerY}
                x2={svgWidth - 20}
                y2={rulerY}
                stroke="#475569"
                strokeWidth="2"
              />
              <circle cx={startX} cy={rulerY} r="4" fill="#94A3B8" />
              <text
                x={startX}
                y={rulerY + 34}
                textAnchor="middle"
                fill="#94A3B8"
                fontSize="12"
                fontFamily="JetBrains Mono, monospace"
              >
                0
              </text>

              {/* Unrolled circumference trace */}
              <line
                x1={startX}
                y1={rulerY}
                x2={startX + travelPx}
                y2={rulerY}
                stroke="#818CF8"
                strokeWidth="5"
                strokeLinecap="round"
              />

              {/* Rolling circle */}
              <g transform={`translate(${circleCenterX}, ${circleCenterY})`}>
                {/* Remaining arc on circle */}
                <circle
                  cx={0}
                  cy={0}
                  r={circleRadius}
                  fill="#131C31"
                  stroke="#38BDF8"
                  strokeWidth="2.5"
                />
                {/* Diameter line inside circle */}
                <g transform={`rotate(${rotationDeg})`}>
                  <line
                    x1={-circleRadius}
                    y1={0}
                    x2={circleRadius}
                    y2={0}
                    stroke="#64748B"
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                  />
                  {/* Marker dot showing contact point */}
                  <circle cx={0} cy={circleRadius} r="4.5" fill="#F59E0B" />
                </g>
              </g>
            </svg>
          </div>
        </div>

        {/* Control Deck */}
        <div className="lg:col-span-4 rounded-xl border border-slate-800 bg-[#111A2E] p-5 flex flex-col justify-between gap-5">
          <div className="space-y-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <label htmlFor="pi-diameter-slider" className="font-medium text-slate-200">
                  قطر دایره (d)
                </label>
                <span className="text-sky-300 tabular-nums">
                  <span className="ltr-inline font-mono">{diameter}</span> واحد
                </span>
              </div>
              <input
                id="pi-diameter-slider"
                type="range"
                min={40}
                max={96}
                step={2}
                value={diameter}
                onChange={(e) => setDiameter(Number(e.target.value))}
                className="w-full accent-sky-400 cursor-pointer"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <label htmlFor="pi-unroll-slider" className="font-medium text-slate-200">
                  باز شدن محیط دایره
                </label>
                <span className="ltr-inline font-mono text-indigo-300 tabular-nums">
                  {unrollProgress}%
                </span>
              </div>
              <input
                id="pi-unroll-slider"
                type="range"
                min={0}
                max={100}
                step={1}
                value={unrollProgress}
                onChange={(e) => {
                  setIsAnimating(false);
                  setUnrollProgress(Number(e.target.value));
                }}
                className="w-full accent-indigo-400 cursor-pointer"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  if (unrollProgress >= 100) setUnrollProgress(0);
                  setIsAnimating((prev) => !prev);
                }}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-medium text-white hover:bg-indigo-500 transition-colors min-h-[40px]"
              >
                {isAnimating ? (
                  <>
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>توقف</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>پخش حرکت</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsAnimating(false);
                  setUnrollProgress(0);
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors min-h-[40px]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>از ابتدا</span>
              </button>
            </div>
          </div>

          <div className="border-t border-slate-800 pt-4 space-y-2 text-xs text-slate-300 leading-relaxed">
            <div className="flex justify-between">
              <span className="text-slate-400">محیط بازشده کامل:</span>
              <span className="text-slate-100 tabular-nums">
                <span className="ltr-inline font-mono">{circumference.toFixed(2)}</span> واحد
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">نسبت محیط به قطر:</span>
              <span className="ltr-inline font-mono text-sky-300 tabular-nums">
                3.14159...
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Explanatory Pillars & Central Question */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-xl border border-slate-800/90 bg-[#111A2E] p-5 space-y-2">
          <h2 className="text-sm font-semibold text-sky-300">۱. ارقام بی‌انتها</h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            ارقام اعشاری عدد پی هیچ‌جا تمام نمی‌شوند. هر چقدر دقیق‌تر اندازه بگیریم، همیشه ارقام تازه‌ای بعد از ممیز وجود دارد.
          </p>
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-[#111A2E] p-5 space-y-2">
          <h2 className="text-sm font-semibold text-indigo-300">۲. بدون چرخه تکراری</h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            برخلاف کسرهایی مثل <span dir="ltr" className="font-mono">1/3 = 0.333...</span>، عدد پی یک عدد گنگ است؛ یعنی ارقام آن هرگز در یک الگوی تکراری ثابت قفل نمی‌شوند.
          </p>
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-[#111A2E] p-5 space-y-2">
          <h2 className="text-sm font-semibold text-slate-100">۳. پرسش محوری آزمایشگاه</h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            «اگر این دنباله رقم تا بی‌نهایت ادامه داشته باشد، چه نوع الگوهای عددی ممکنی — از جمله تاریخ تولد یا شماره تلفن ما — ممکن است درون آن ظاهر شوند؟»
          </p>
        </div>
      </div>
    </div>
  );
};
