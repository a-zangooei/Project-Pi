import { useState, useEffect, useCallback, useRef } from 'react';
import { DEFAULT_SEED, createRandomSeedCode, normalizeSeed } from './lib/prng';
import { buildShareableUrl, parseLabUrlParams, clampStep } from './lib/urlState';
import { Header } from './components/Header';
import { SeedDrawer } from './components/SeedDrawer';
import { StepProgress, StepFooterNav } from './components/StepProgress';
import { Lesson0OpeningQuestion } from './components/lessons/Lesson0OpeningQuestion';
import { Lesson1RareEventsCoin } from './components/lessons/Lesson1RareEventsCoin';
import { Lesson2RepeatingDigits } from './components/lessons/Lesson2RepeatingDigits';
import { Lesson3WhatInfinityChanges } from './components/lessons/Lesson3WhatInfinityChanges';
import {
  Lesson4InfiniteRandomDigits,
  LOCAL_OPT_IN_KEY,
} from './components/lessons/Lesson4InfiniteRandomDigits';
import { Lesson5InvestigatePi } from './components/lessons/Lesson5InvestigatePi';
import { Lesson6PatternVsMeaning } from './components/lessons/Lesson6PatternVsMeaning';

const STORAGE_SEED_KEY = 'pi_lab_seed_v1';
const STORAGE_STEP_KEY = 'pi_lab_step_v2';
const STORAGE_COMPLETED_KEY = 'pi_lab_completed_v2';

interface ProbConfig {
  patternLength: number;
  sequenceLength: number;
  simulations: number;
  runNumber: number;
}

function getInitialState() {
  const search = typeof window !== 'undefined' ? window.location.search : '';
  const queryParams = new URLSearchParams(search);
  const hasUrlSeed = queryParams.has('seed');
  const hasUrlStep = queryParams.has('step') || queryParams.has('lesson');
  const urlParsed = parseLabUrlParams(search);

  let savedSeed = DEFAULT_SEED;
  let savedStep = 1;
  let savedCompleted: number[] = [];

  try {
    const lsSeed = localStorage.getItem(STORAGE_SEED_KEY);
    if (lsSeed) savedSeed = normalizeSeed(lsSeed);
    const lsStep = localStorage.getItem(STORAGE_STEP_KEY);
    if (lsStep) savedStep = clampStep(Number(lsStep));
    const lsComp = localStorage.getItem(STORAGE_COMPLETED_KEY);
    if (lsComp) {
      const parsed = JSON.parse(lsComp);
      if (Array.isArray(parsed)) {
        savedCompleted = parsed.filter((n) => Number.isInteger(n) && n >= 1 && n <= 7);
      }
    }
  } catch {
    // Ignore storage errors
  }

  return {
    seed: hasUrlSeed ? urlParsed.seed : savedSeed,
    step: hasUrlStep ? urlParsed.step : savedStep,
    patternLength: urlParsed.patternLength ?? 3,
    sequenceLength: urlParsed.sequenceLength ?? 1000,
    simulations: urlParsed.simulations ?? 100,
    runNumber: urlParsed.runNumber ?? 1,
    completedSteps: savedCompleted,
  };
}

export default function App() {
  const initial = getInitialState();

  const [seed, setSeed] = useState<string>(initial.seed);
  const [currentStep, setCurrentStep] = useState<number>(initial.step);
  const [completedSteps, setCompletedSteps] = useState<number[]>(initial.completedSteps);
  const [piSearchQuery, setPiSearchQuery] = useState<string>('800102');
  const [resetNonce, setResetNonce] = useState<number>(0);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [probConfig, setProbConfig] = useState<ProbConfig>({
    patternLength: initial.patternLength,
    sequenceLength: initial.sequenceLength,
    simulations: initial.simulations,
    runNumber: initial.runNumber,
  });
  const [copiedShare, setCopiedShare] = useState<boolean>(false);

  const currentStepRef = useRef(currentStep);
  currentStepRef.current = currentStep;
  const skipNextReplaceRef = useRef(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SEED_KEY, seed);
      localStorage.setItem(STORAGE_STEP_KEY, String(currentStep));
      localStorage.setItem(STORAGE_COMPLETED_KEY, JSON.stringify(completedSteps));
    } catch {
      // Ignore storage errors
    }
  }, [seed, currentStep, completedSteps]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const initialUrl = buildShareableUrl({
      seed: initial.seed,
      step: initial.step,
      patternLength: initial.patternLength,
      sequenceLength: initial.sequenceLength,
      simulations: initial.simulations,
      runNumber: initial.runNumber,
    });
    window.history.replaceState({ step: initial.step }, '', initialUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (skipNextReplaceRef.current) {
      skipNextReplaceRef.current = false;
      return;
    }
    const nextUrl = buildShareableUrl({
      seed,
      step: currentStepRef.current,
      patternLength: probConfig.patternLength,
      sequenceLength: probConfig.sequenceLength,
      simulations: probConfig.simulations,
      runNumber: probConfig.runNumber,
    });
    window.history.replaceState({ step: currentStepRef.current }, '', nextUrl);
  }, [seed, probConfig]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      const parsed = parseLabUrlParams(window.location.search);
      skipNextReplaceRef.current = true;
      setCurrentStep(parsed.step);
      setSeed(parsed.seed);
      setProbConfig((prev) => ({
        patternLength: parsed.patternLength ?? prev.patternLength,
        sequenceLength: parsed.sequenceLength ?? prev.sequenceLength,
        simulations: parsed.simulations ?? prev.simulations,
        runNumber: parsed.runNumber ?? prev.runNumber,
      }));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const markStepCompleted = useCallback((stepNum: number) => {
    setCompletedSteps((prev) => (prev.includes(stepNum) ? prev : [...prev, stepNum]));
  }, []);

  const handleSelectStep = useCallback(
    (step: number) => {
      const clamped = clampStep(step);
      if (clamped !== currentStep) {
        if (typeof window !== 'undefined') {
          const nextUrl = buildShareableUrl({
            seed,
            step: clamped,
            patternLength: probConfig.patternLength,
            sequenceLength: probConfig.sequenceLength,
            simulations: probConfig.simulations,
            runNumber: probConfig.runNumber,
          });
          window.history.pushState({ step: clamped }, '', nextUrl);
        }
        setCurrentStep(clamped);
      }
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [currentStep, seed, probConfig]
  );

  const handleShareUrl = useCallback(async () => {
    const shareUrl = buildShareableUrl(
      {
        seed,
        step: currentStep,
        patternLength: probConfig.patternLength,
        sequenceLength: probConfig.sequenceLength,
        simulations: probConfig.simulations,
        runNumber: probConfig.runNumber,
      },
      typeof window !== 'undefined' ? window.location.href : undefined
    );
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2200);
    } catch {
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2200);
    }
  }, [seed, currentStep, probConfig]);

  const handleResetLab = useCallback(() => {
    const nextConfig: ProbConfig = {
      patternLength: 3,
      sequenceLength: 1000,
      simulations: 100,
      runNumber: 1,
    };
    setSeed(DEFAULT_SEED);
    setPiSearchQuery('800102');
    setProbConfig(nextConfig);
    setCompletedSteps([]);
    setResetNonce((n) => n + 1);
    if (typeof window !== 'undefined') {
      const nextUrl = buildShareableUrl({
        seed: DEFAULT_SEED,
        step: 1,
        ...nextConfig,
      });
      if (currentStep !== 1) {
        window.history.pushState({ step: 1 }, '', nextUrl);
      } else {
        window.history.replaceState({ step: 1 }, '', nextUrl);
      }
      skipNextReplaceRef.current = true;
    }
    setCurrentStep(1);
    try {
      localStorage.removeItem(LOCAL_OPT_IN_KEY);
    } catch {
      // Ignore storage errors
    }
  }, [currentStep]);

  const handleTestPatternInPi = useCallback(
    (pattern: string) => {
      setPiSearchQuery(pattern);
      handleSelectStep(6); // Lesson 5: Now investigate Pi
    },
    [handleSelectStep]
  );

  return (
    <div id="lab-top" className="min-h-screen flex flex-col bg-[#0B1120] text-slate-100">
      <Header
        seed={seed}
        onSelectStep={handleSelectStep}
        onOpenSeedDrawer={() => setDrawerOpen(true)}
        onShareUrl={handleShareUrl}
        copiedShare={copiedShare}
      />

      <SeedDrawer
        open={drawerOpen}
        seed={seed}
        onClose={() => setDrawerOpen(false)}
        onApplySeed={(newSeed) => setSeed(normalizeSeed(newSeed))}
        onGenerateSeed={() => setSeed(createRandomSeedCode())}
        onResetLab={handleResetLab}
        onShareUrl={handleShareUrl}
        copiedShare={copiedShare}
      />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-5 sm:px-6 sm:py-8 space-y-6">
        <StepProgress
          currentStep={currentStep}
          completedSteps={completedSteps}
          onSelectStep={handleSelectStep}
        />

        <div className="space-y-8">
          {currentStep === 1 && (
            <Lesson0OpeningQuestion
              onCompleteStep={() => markStepCompleted(1)}
              onStartJourney={() => handleSelectStep(2)}
            />
          )}
          {currentStep === 2 && (
            <Lesson1RareEventsCoin
              seed={seed}
              onCompleteStep={() => markStepCompleted(2)}
            />
          )}
          {currentStep === 3 && (
            <Lesson2RepeatingDigits
              seed={seed}
              patternLength={probConfig.patternLength}
              sequenceLength={probConfig.sequenceLength}
              simulations={probConfig.simulations}
              runNumber={probConfig.runNumber}
              onChangeConfig={setProbConfig}
              onCompleteStep={() => markStepCompleted(3)}
            />
          )}
          {currentStep === 4 && (
            <Lesson3WhatInfinityChanges onCompleteStep={() => markStepCompleted(4)} />
          )}
          {currentStep === 5 && (
            <Lesson4InfiniteRandomDigits
              seed={seed}
              resetNonce={resetNonce}
              onTestInPiSearch={handleTestPatternInPi}
              onCompleteStep={() => markStepCompleted(5)}
            />
          )}
          {currentStep === 6 && (
            <Lesson5InvestigatePi
              seed={seed}
              query={piSearchQuery}
              resetNonce={resetNonce}
              onChangeQuery={setPiSearchQuery}
              onCompleteStep={() => markStepCompleted(6)}
            />
          )}
          {currentStep === 7 && (
            <Lesson6PatternVsMeaning
              seed={seed}
              onCompleteStep={() => markStepCompleted(7)}
            />
          )}

          <StepFooterNav
            currentStep={currentStep}
            onSelectStep={handleSelectStep}
          />
        </div>
      </main>

      <footer className="border-t border-slate-800/80 bg-[#0B1120] py-5 px-4 sm:px-6">
        <div className="mx-auto max-w-4xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-300">
          <p>
            تمامی محاسبات، شبیه‌سازی‌ها و جستجوها به‌صورت محلی در مرورگر شما انجام می‌شود.
          </p>
          <span className="shrink-0 text-slate-400">
            بدون سرور · بدون ثبت اطلاعات شخصی
          </span>
        </div>
      </footer>
    </div>
  );
}
