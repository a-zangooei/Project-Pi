import React, { useState, useEffect } from 'react';
import { Dices, Copy, Check, RotateCcw, Share2 } from 'lucide-react';
import { normalizeSeed } from '../lib/prng';

interface SeedControlBarProps {
  seed: string;
  onApplySeed: (newSeed: string) => void;
  onGenerateSeed: () => void;
  onResetLab: () => void;
  onShareUrl: () => void;
  copiedShare: boolean;
}

export const SeedControlBar: React.FC<SeedControlBarProps> = ({
  seed,
  onApplySeed,
  onGenerateSeed,
  onResetLab,
  onShareUrl,
  copiedShare,
}) => {
  const [draftSeed, setDraftSeed] = useState(seed);
  const [copiedSeed, setCopiedSeed] = useState(false);

  useEffect(() => {
    setDraftSeed(seed);
  }, [seed]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeSeed(draftSeed);
    setDraftSeed(cleaned);
    onApplySeed(cleaned);
  };

  const handleCopySeed = async () => {
    try {
      await navigator.clipboard.writeText(seed);
      setCopiedSeed(true);
      setTimeout(() => setCopiedSeed(false), 2000);
    } catch {
      // Fallback ignored if clipboard is restricted
    }
  };

  return (
    <section
      aria-label="سامانه بذر تکرارپذیر آزمایش"
      className="rounded-xl border border-slate-800/90 bg-[#111A2E] p-3.5 sm:p-4"
    >
      <div className="flex flex-col gap-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="font-semibold text-sky-400">بذر تکرارپذیر آزمایش</span>
            <span aria-hidden="true">·</span>
            <span>الگوریتم قطعی Mulberry32</span>
          </div>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
            دو کاربر با یک بذر یکسان دقیقاً آزمایش‌های تصادفی مشابهی می‌بینند؛ بذر فقط بر شبیه‌سازی‌ها اثر می‌گذارد و ارقام واقعی پی را تغییر نمی‌دهد.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-wrap items-center gap-2.5 shrink-0"
        >
          <div className="flex items-center gap-2">
            <label htmlFor="lab-seed-input" className="text-xs font-medium text-slate-300 whitespace-nowrap">
              کد بذر:
            </label>
            <input
              id="lab-seed-input"
              type="text"
              dir="ltr"
              value={draftSeed}
              onChange={(e) => setDraftSeed(e.target.value)}
              onBlur={() => {
                const cleaned = normalizeSeed(draftSeed);
                if (cleaned !== seed) {
                  setDraftSeed(cleaned);
                  onApplySeed(cleaned);
                }
              }}
              placeholder="PI2026"
              maxLength={48}
              className="w-32 sm:w-36 rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2 text-sm font-mono text-sky-300 placeholder-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30 min-h-[40px]"
            />
          </div>

          <button
            type="submit"
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-100 hover:bg-slate-700 transition-colors whitespace-nowrap min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            اعمال بذر
          </button>

          <button
            type="button"
            onClick={onGenerateSeed}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-3 py-2 text-xs font-medium text-indigo-200 hover:bg-indigo-500/25 transition-colors whitespace-nowrap min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <Dices className="h-3.5 w-3.5" aria-hidden="true" />
            <span>تولید بذر</span>
          </button>

          <button
            type="button"
            onClick={handleCopySeed}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors whitespace-nowrap min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            {copiedSeed ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                <span>کپی شد</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>کپی بذر</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onShareUrl}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 py-2 text-xs font-medium text-sky-200 hover:bg-sky-500/20 transition-colors whitespace-nowrap min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            {copiedShare ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                <span>پیوند کپی شد</span>
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>کپی پیوند آزمایش</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onResetLab}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-transparent px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-slate-100 transition-colors whitespace-nowrap min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>بازنشانی</span>
          </button>
        </form>
      </div>
    </section>
  );
};
