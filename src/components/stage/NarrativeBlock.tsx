import React from 'react';
import { Info } from 'lucide-react';

interface NarrativePromptProps {
  eyebrow?: string;
  title: string;
  lead?: React.ReactNode;
}

export const NarrativePrompt: React.FC<NarrativePromptProps> = ({
  eyebrow,
  title,
  lead,
}) => (
  <header className="space-y-2.5">
    {eyebrow && (
      <p className="text-xs font-medium text-sky-300">{eyebrow}</p>
    )}
    <h1 className="text-2xl sm:text-3xl font-bold text-slate-50 leading-snug text-balance">
      {title}
    </h1>
    {lead && (
      <div className="text-base text-slate-200 leading-relaxed max-w-2xl">
        {lead}
      </div>
    )}
  </header>
);

interface ScientificBoundaryNoteProps {
  title: string;
  children: React.ReactNode;
}

export const ScientificBoundaryNote: React.FC<ScientificBoundaryNoteProps> = ({
  title,
  children,
}) => (
  <aside
    aria-label={title}
    className="rounded-xl border border-sky-500/35 bg-[#10182B] p-4 space-y-1.5 text-xs sm:text-sm text-slate-200 leading-relaxed"
  >
    <div className="flex items-center gap-2 font-bold text-sky-300">
      <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{title}</span>
    </div>
    <div>{children}</div>
  </aside>
);
