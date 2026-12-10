import React, { useState } from 'react';
import { ChevronDown, BookOpen } from 'lucide-react';

interface LearnMoreProps {
  title?: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}

export const LearnMore: React.FC<LearnMoreProps> = ({
  title = 'بیشتر بدانید',
  children,
  defaultOpen = false,
}) => {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="rounded-xl border border-slate-700/80 bg-[#111A2E]/90 overflow-hidden">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="w-full flex items-center justify-between gap-3 px-4 py-3 text-right text-sm font-medium text-slate-200 hover:bg-slate-800/60 transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
      >
        <span className="inline-flex items-center gap-2 text-sky-300">
          <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{title}</span>
        </span>
        <ChevronDown
          className={`h-4 w-4 text-slate-300 transition-transform duration-200 shrink-0 ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>
      {open && (
        <div className="border-t border-slate-800 px-4 py-4 space-y-4 text-sm text-slate-200 leading-relaxed">
          {children}
        </div>
      )}
    </div>
  );
};
