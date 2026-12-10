import { useCallback, useState } from 'react';

export interface BeatController {
  /** Current revealed beat index (0-based) */
  beat: number;
  /** Advance to at least `targetBeat` (monotonic unless reset) */
  revealAtLeast: (targetBeat: number) => void;
  /** Advance by one beat up to `maxBeat` */
  advance: () => void;
  /** Check if a given beat index is visible */
  isRevealed: (beatIndex: number) => boolean;
  /** Reset back to initial beat */
  reset: () => void;
}

/**
 * Progressive disclosure beat controller for interactive scenes.
 * Keeps future beats hidden until learner interaction triggers them.
 */
export function useBeatController(
  initialBeat = 0,
  maxBeat = 10
): BeatController {
  const [beat, setBeat] = useState<number>(initialBeat);

  const revealAtLeast = useCallback(
    (targetBeat: number) => {
      const clamped = Math.max(0, Math.min(maxBeat, Math.floor(targetBeat)));
      setBeat((prev) => (prev < clamped ? clamped : prev));
    },
    [maxBeat]
  );

  const advance = useCallback(() => {
    setBeat((prev) => Math.min(maxBeat, prev + 1));
  }, [maxBeat]);

  const isRevealed = useCallback(
    (beatIndex: number) => beat >= beatIndex,
    [beat]
  );

  const reset = useCallback(() => {
    setBeat(initialBeat);
  }, [initialBeat]);

  return {
    beat,
    revealAtLeast,
    advance,
    isRevealed,
    reset,
  };
}
