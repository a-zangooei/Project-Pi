import { useCallback, useEffect, useState } from 'react';

interface PiDigitsPayload {
  digits: string;
  totalCount: number;
}

const DEFAULT_LOCAL_PI_COUNT = 100_000;

let cachedPayload: PiDigitsPayload | null = null;
let inflightLoad: Promise<PiDigitsPayload> | null = null;

function loadPiDigitsModule(): Promise<PiDigitsPayload> {
  if (cachedPayload) {
    return Promise.resolve(cachedPayload);
  }
  if (!inflightLoad) {
    inflightLoad = import('./piDigits')
      .then((mod) => {
        cachedPayload = {
          digits: mod.PI_DECIMAL_DIGITS,
          totalCount: mod.PI_DIGITS_COUNT,
        };
        return cachedPayload;
      })
      .finally(() => {
        inflightLoad = null;
      });
  }
  return inflightLoad;
}

export interface UsePiDigitsOptions {
  /** Set to false to defer loading the 100k dataset until actually needed */
  enabled?: boolean;
}

export interface UsePiDigitsResult {
  digits: string | null;
  totalCount: number;
  isLoading: boolean;
  error: string | null;
  retry: () => void;
}

/**
 * Lazily loads the bundled 100,000 decimal digits of Pi via dynamic import and
 * caches them in memory so components using it never bloat the initial bundle.
 */
export function usePiDigits(options: UsePiDigitsOptions = {}): UsePiDigitsResult {
  const { enabled = true } = options;
  const [payload, setPayload] = useState<PiDigitsPayload | null>(() => cachedPayload);
  const [isLoading, setIsLoading] = useState<boolean>(() => enabled && cachedPayload === null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const retry = useCallback(() => {
    setError(null);
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!enabled) {
      setIsLoading(false);
      return;
    }
    if (cachedPayload) {
      setPayload(cachedPayload);
      setIsLoading(false);
      setError(null);
      return;
    }

    let active = true;
    setIsLoading(true);
    setError(null);

    loadPiDigitsModule()
      .then((loaded) => {
        if (!active) return;
        setPayload(loaded);
        setIsLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError('بارگذاری فایل رقم‌های π انجام نشد. لطفاً دوباره امتحان کن.');
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [enabled, attempt]);

  return {
    digits: payload?.digits ?? null,
    totalCount: payload?.totalCount ?? DEFAULT_LOCAL_PI_COUNT,
    isLoading,
    error,
    retry,
  };
}
