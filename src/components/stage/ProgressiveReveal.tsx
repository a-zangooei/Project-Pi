import React from 'react';

interface ProgressiveRevealProps {
  /** Controls whether this progressive beat is revealed */
  show: boolean;
  reducedMotion?: boolean;
  className?: string;
  children: React.ReactNode;
}

/**
 * Progressive Disclosure Container
 *
 * Prevents future scene beats from appearing before the learner interacts,
 * keeping attention focused on one step at a time.
 */
export const ProgressiveReveal: React.FC<ProgressiveRevealProps> = ({
  show,
  reducedMotion = false,
  className = '',
  children,
}) => {
  if (!show) return null;

  return (
    <div
      className={`${reducedMotion ? '' : 'animate-soft-reveal'} ${className}`.trim()}
    >
      {children}
    </div>
  );
};
