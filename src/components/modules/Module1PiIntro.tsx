import React, { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { formatFaNumber } from '../../lib/persianFormat';
import { LearnMore } from '../LearnMore';

interface Module1PiIntroProps {
  onCompleteStep: () => void;
}

export const Module1PiIntro: React.FC<Module1PiIntroProps> = ({ onCompleteStep }) => {
  const [diameter, setDiameter] = useState<number>(64);
  const [unrollProgress, setUnrollProgress] = useState<number>(100);
  const [isAnimating, setIsAnimating] = useState<boolean>(false);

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

  // SVG coordinate space (scales cleanly across 390px mobile and desktop)
  const svgWidth = 620;
  const svgHeight = 236;
  const rulerY = 184;
  const startX = 82;
  const pxPerUnit = 1.42;
  const circleRadius = (diameter * pxPerUnit) / 2;
  const maxTravelPx = circumference * pxPerUnit;
  const travelPx = (unrollProgress / 100) * maxTravelPx;
  const circleCenterX = startX + travelPx;
  const circleCenterY = rulerY - circleRadius;
  const rotationDeg = (unrollProgress / 100) * 360;

  const dPx = diameter * pxPerUnit;
  const piMarkerX = startX + Math.PI * dPx;

  return (
    <div className="space-y-5">
      {/* 1. Short question */}
      <div className="space-y-1.5">
        <div className="text-xs font-medium text-sky-300">بخش ۱ از ۸ · راز عدد پی</div>
        <h1 className="text-xl sm:text-3xl font-bold text-slate-50 leading-snug text-balance">
          اگر دورِ یک دایره را باز کنیم، طولش چند برابر قطرش می‌شود؟
        </h1>
        <p className="text-slate-200 text-sm sm:text-base leading-relaxed">
          لغزنده زیر را از چپ به راست بکشید یا «پخش حرکت» را بزنید تا بازشدن محیط دایره را ببینید.
        </p>
      </div>

      {/* 2. Main interaction */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-8 rounded-xl border border-slate-800 bg-[#0B1120] p-3.5 sm:p-5 flex flex-col justify-between gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-200">
            <span className="font-medium">آزمایشگاه بازشدن محیط دایره</span>
            <span dir="ltr" className="font-mono text-sky-300">
              C / d = {circumference.toFixed(2)} / {diameter} = {ratio.toFixed(5)}
            </span>
          </div>

          <div className="w-full">
            <svg
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              className="w-full h-auto block"
              role="img"
              aria-label="نمودار تعاملی باز شدن محیط دایره روی خط‌کش برحسب قطر"
            >
              {[1, 2, 3].map((mult) => {
                const gx = startX + mult * dPx;
                return (
                  <g key={mult}>
                    <line
                      x1={gx}
                      y1={42}
                      x2={gx}
                      y2={rulerY + 14}
                      stroke="#1E293B"
                      strokeDasharray="4 4"
                      strokeWidth="1"
                    />
                    <text
                      x={gx}
                      y={rulerY + 34}
                      textAnchor="middle"
                      fill="#CBD5E1"
                      fontSize="15"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {mult}d
                    </text>
                  </g>
                );
              })}

              {/* Pi marker placed cleanly above guide line */}
              <line
                x1={piMarkerX}
                y1={32}
                x2={piMarkerX}
                y2={rulerY + 14}
                stroke="#38BDF8"
                strokeDasharray="3 3"
                strokeWidth="1.5"
              />
              <text
                x={Math.min(svgWidth - 72, piMarkerX)}
                y={22}
                textAnchor="middle"
                fill="#38BDF8"
                fontSize="15"
                fontWeight="700"
                fontFamily="JetBrains Mono, monospace"
              >
                π·d (3.14159d)
              </text>

              {/* Base ruler */}
              <line
                x1={startX}
                y1={rulerY}
                x2={svgWidth - 18}
                y2={rulerY}
                stroke="#64748B"
                strokeWidth="2"
              />
              <circle cx={startX} cy={rulerY} r="4" fill="#CBD5E1" />
              <text
                x={startX}
                y={rulerY + 34}
                textAnchor="middle"
                fill="#CBD5E1"
                fontSize="15"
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
                <circle
                  cx={0}
                  cy={0}
                  r={circleRadius}
                  fill="#131C31"
                  stroke="#38BDF8"
                  strokeWidth="2.5"
                />
                <g transform={`rotate(${rotationDeg})`}>
                  <line
                    x1={-circleRadius}
                    y1={0}
                    x2={circleRadius}
                    y2={0}
                    stroke="#94A3B8"
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                  />
                  <circle cx={0} cy={circleRadius} r="4.5" fill="#F59E0B" />
                </g>
              </g>
            </svg>
          </div>
        </div>

        {/* Control Deck */}
        <div className="lg:col-span-4 rounded-xl border border-slate-800 bg-[#111A2E] p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs sm:text-sm">
                <label htmlFor="pi-unroll-slider" className="font-medium text-slate-100">
                  باز شدن محیط (از چپ به راست)
                </label>
                <span className="text-indigo-300 font-semibold">
                  {formatFaNumber(unrollProgress)}٪
                </span>
              </div>
              <input
                id="pi-unroll-slider"
                type="range"
                dir="ltr"
                min={0}
                max={100}
                step={1}
                value={unrollProgress}
                onChange={(e) => {
                  setIsAnimating(false);
                  setUnrollProgress(Number(e.target.value));
                  onCompleteStep();
                }}
                className="w-full accent-indigo-400 cursor-pointer"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs sm:text-sm">
                <label htmlFor="pi-diameter-slider" className="font-medium text-slate-100">
                  قطر دایره
                </label>
                <span className="text-sky-300 font-semibold">
                  {formatFaNumber(diameter)} واحد
                </span>
              </div>
              <input
                id="pi-diameter-slider"
                type="range"
                dir="ltr"
                min={40}
                max={96}
                step={2}
                value={diameter}
                onChange={(e) => {
                  setDiameter(Number(e.target.value));
                  onCompleteStep();
                }}
                className="w-full accent-sky-400 cursor-pointer"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  if (unrollProgress >= 100) setUnrollProgress(0);
                  setIsAnimating((prev) => !prev);
                  onCompleteStep();
                }}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 py-2.5 text-xs sm:text-sm font-medium text-white hover:bg-indigo-500 transition-colors min-h-[44px]"
              >
                {isAnimating ? (
                  <>
                    <Pause className="h-4 w-4" aria-hidden="true" />
                    <span>توقف</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" aria-hidden="true" />
                    <span>پخش حرکت</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsAnimating(false);
                  setUnrollProgress(0);
                  onCompleteStep();
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-xs sm:text-sm font-medium text-slate-100 hover:bg-slate-700 transition-colors min-h-[44px]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>از ابتدا</span>
              </button>
            </div>
          </div>

          <div className="border-t border-slate-800 pt-3 flex items-center justify-between text-xs text-slate-200">
            <span>محیط بازشده:</span>
            <span className="font-semibold text-sky-300">
              {formatFaNumber(circumference, 2)} واحد
            </span>
          </div>
        </div>
      </div>

      {/* 3. One takeaway sentence */}
      <div className="rounded-xl border border-sky-500/35 bg-sky-500/10 px-4 py-3 text-sm text-slate-100 leading-relaxed">
        <strong className="text-sky-300">نکته کلیدی: </strong>
        برای هر دایره‌ای با هر اندازه، دور آن همیشه اندکی بیشتر از سه برابر قطرش است و دنباله اعشاری این نسبت تا بی‌نهایت ادامه دارد.
      </div>

      {/* 4. Deeper details behind LearnMore */}
      <LearnMore title="بیشتر بدانید: چرا ارقام پی بی‌پایان و بدون تکرار هستند؟">
        <div className="rounded-lg border border-slate-800 bg-[#0B1120] p-4 space-y-2">
          <div className="text-xs text-slate-300">آغاز دنباله اعشاری عدد پی:</div>
          <div
            dir="ltr"
            className="font-mono text-base sm:text-xl tracking-wider text-sky-300 overflow-x-auto whitespace-nowrap py-1"
          >
            <span className="text-slate-100 font-bold">π = 3.</span>
            <span>14159</span>{' '}
            <span className="text-indigo-300">26535</span>{' '}
            <span>89793</span>{' '}
            <span className="text-indigo-300">23846</span>{' '}
            <span>26433</span>{' '}
            <span className="text-indigo-300">83279</span>
            <span className="text-slate-300">...</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-lg border border-slate-800 bg-[#0B1120] p-4 space-y-1.5">
            <h2 className="text-sm font-semibold text-sky-300">۱. ارقام بی‌انتها</h2>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              ارقام اعشاری عدد پی هیچ‌جا تمام نمی‌شوند. هر چقدر با محاسبات ریاضی رقم‌های بیشتری را به دست آوریم، همیشه ارقام تازه‌ای بعد از ممیز وجود دارد.
            </p>
          </div>

          <div className="rounded-lg border border-slate-800 bg-[#0B1120] p-4 space-y-1.5">
            <h2 className="text-sm font-semibold text-indigo-300">۲. بدون چرخه تکراری</h2>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              برخلاف کسرهایی مثل <span dir="ltr" className="font-mono text-slate-100">1/3 = 0.333...</span>، عدد پی گنگ است؛ یعنی ارقام آن هرگز در یک الگوی تکراری ثابت قفل نمی‌شوند.
            </p>
          </div>

          <div className="rounded-lg border border-slate-800 bg-[#0B1120] p-4 space-y-1.5">
            <h2 className="text-sm font-semibold text-slate-100">۳. پرسش اصلی ما</h2>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              اگر این دنباله تا بی‌نهایت ادامه داشته باشد، آیا تاریخ تولد یا شماره تلفن ما هم ممکن است جایی درون ارقامش ظاهر شود؟
            </p>
          </div>
        </div>
      </LearnMore>
    </div>
  );
};
