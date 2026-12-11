import React, { useState } from 'react';
import { ChevronDown, Info } from 'lucide-react';

interface SceneTitleProps {
  eyebrow?: string;
  children: React.ReactNode;
}

export const SceneTitle: React.FC<SceneTitleProps> = ({ eyebrow, children }) => (
  <div className="space-y-2">
    {eyebrow && <p className="type-scene-eyebrow">{eyebrow}</p>}
    <h1 className="type-scene-title">{children}</h1>
  </div>
);

interface NarrativeTextProps {
  children: React.ReactNode;
  className?: string;
}

export const NarrativeText: React.FC<NarrativeTextProps> = ({
  children,
  className = '',
}) => <div className={`type-narrative ${className}`.trim()}>{children}</div>;

interface ScenePromptProps {
  children: React.ReactNode;
  className?: string;
}

export const ScenePrompt: React.FC<ScenePromptProps> = ({
  children,
  className = '',
}) => <h2 className={`type-prompt ${className}`.trim()}>{children}</h2>;

interface InstructionHintProps {
  children: React.ReactNode;
  className?: string;
}

export const InstructionHint: React.FC<InstructionHintProps> = ({
  children,
  className = '',
}) => <p className={`type-instruction ${className}`.trim()}>{children}</p>;

interface ResultSummaryProps {
  children: React.ReactNode;
  className?: string;
}

export const ResultSummary: React.FC<ResultSummaryProps> = ({
  children,
  className = '',
}) => <div className={`type-result ${className}`.trim()}>{children}</div>;

interface OptionalDeepDiveProps {
  label?: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}

export const OptionalDeepDive: React.FC<OptionalDeepDiveProps> = ({
  label = 'بیشتر بدانیم',
  children,
  defaultOpen = false,
}) => {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border-t border-slate-800/70 pt-3">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-sky-300 hover:text-sky-200 transition-colors min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-md px-1"
      >
        <span>{label}</span>
        <ChevronDown
          className={`h-4 w-4 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
      {open && (
        <div className="mt-2 pr-3 border-r-2 border-sky-400/35 type-note space-y-2 animate-soft-reveal">
          {children}
        </div>
      )}
    </div>
  );
};

interface NarrativePromptProps {
  eyebrow?: string;
  title: React.ReactNode;
  lead?: React.ReactNode;
}

export const NarrativePrompt: React.FC<NarrativePromptProps> = ({
  eyebrow,
  title,
  lead,
}) => (
  <header className="space-y-3">
    <SceneTitle eyebrow={eyebrow}>{title}</SceneTitle>
    {lead && <NarrativeText>{lead}</NarrativeText>}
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
    className="rounded-xl border border-sky-400/25 bg-[#111726]/75 p-4 space-y-1.5 type-note"
  >
    <div className="flex items-center gap-2 font-semibold text-sky-300">
      <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{title}</span>
    </div>
    <div>{children}</div>
  </aside>
);
