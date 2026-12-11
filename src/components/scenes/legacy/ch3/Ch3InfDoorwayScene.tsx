import React from 'react';
import { ArrowLeft } from 'lucide-react';
import type { SceneComponentProps } from '../../../../experience/types';

const HORIZON_STEPS = ['۱', '۱۰', '۱٬۰۰۰', '۱٬۰۰۰٬۰۰۰', '۱٬۰۰۰٬۰۰۰٬۰۰۰'];

const Ch3InfDoorwayScene: React.FC<SceneComponentProps<undefined>> = ({
  sceneMeta,
  markCompleted,
  goNext,
}) => {
  const handleStepThrough = () => {
    markCompleted();
    goNext();
  };

  return (
    <article className="flex flex-col items-center text-center py-6 sm:py-12 space-y-8">
      <p className="type-scene-eyebrow">آستانهٔ بی‌نهایت</p>

      {/* Restrained geometric horizon transitioning from discrete finite steps toward ∞ */}
      <div
        className="w-full max-w-xl py-4"
        aria-hidden="true"
      >
        <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs text-[#939CAD] tabular-nums mb-3 px-1">
          {HORIZON_STEPS.map((label, idx) => (
            <span
              key={label}
              style={{ opacity: Math.max(0.38, 1 - idx * 0.14) }}
              className="whitespace-nowrap"
            >
              {label}
            </span>
          ))}
          <span className="text-sky-300 text-lg sm:text-xl font-mono leading-none">∞</span>
        </div>

        <svg
          viewBox="0 0 520 36"
          className="w-full h-9 overflow-visible"
        >
          <defs>
            <linearGradient id="ch3HorizonGrad" x1="100%" y1="0%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#94A3B8" stopOpacity="0.35" />
              <stop offset="70%" stopColor="#38BDF8" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.08" />
            </linearGradient>
          </defs>
          <line
            x1="12"
            y1="18"
            x2="508"
            y2="18"
            stroke="url(#ch3HorizonGrad)"
            strokeWidth="1.5"
          />
          <circle cx="496" cy="18" r="3" fill="#94A3B8" opacity="0.6" />
          <circle cx="412" cy="18" r="3.2" fill="#94A3B8" opacity="0.72" />
          <circle cx="318" cy="18" r="3.5" fill="#C7CDD8" opacity="0.82" />
          <circle cx="216" cy="18" r="3.8" fill="#38BDF8" opacity="0.88" />
          <circle cx="118" cy="18" r="4" fill="#38BDF8" opacity="0.95" />
          <line
            x1="12"
            y1="18"
            x2="74"
            y2="18"
            stroke="#38BDF8"
            strokeWidth="2"
            strokeDasharray="3 6"
          />
        </svg>
      </div>

      <div className="space-y-4 max-w-xl">
        <p className="type-narrative mx-auto">
          تا اینجا، هرچقدر تعداد تلاش‌ها را بزرگ کردیم، باز هم یک‌جا ایستادیم و نتیجه را شمردیم.
        </p>

        <h1 className="text-2xl sm:text-4xl font-bold leading-snug text-[#F4F1EA] text-balance">
          چه می‌شود اگر آزمایش هیچ‌وقت متوقف نشود؟
        </h1>

        <p className="text-sm sm:text-base text-[#939CAD] leading-relaxed max-w-md mx-auto">
          بیایید درِ بخش بعد را باز کنیم و این‌بار روبه‌روی جریانی پیوسته از رقم‌های تصادفیِ <span className="type-mono-num text-[#C7CDD8]">0–9</span> بنشینیم.
        </p>
      </div>

      <button
        type="button"
        onClick={handleStepThrough}
        className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-sky-400 px-6 py-3.5 text-sm sm:text-base font-semibold text-slate-950 hover:bg-sky-300 transition-colors min-h-[48px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0E17]"
      >
        <span>{sceneMeta.continueLabel ?? 'باز کردن جریانِ رقم‌های تصادفی'}</span>
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      </button>
    </article>
  );
};

export default Ch3InfDoorwayScene;
