import { useState, useEffect, useCallback } from 'react';
import { DEFAULT_SEED, createRandomSeedCode, normalizeSeed } from './lib/prng';
import { buildShareableUrl, parseLabUrlParams, clampStep } from './lib/urlState';
import { Header } from './components/Header';
import { SeedControlBar } from './components/SeedControlBar';
import { StepProgress, StepFooterNav } from './components/StepProgress';
import { Module1PiIntro } from './components/modules/Module1PiIntro';
import { Module2PiSearch } from './components/modules/Module2PiSearch';
import { Module3PatternCreator } from './components/modules/Module3PatternCreator';
import { Module4ProbabilityLab } from './components/modules/Module4ProbabilityLab';
import { Module5LengthMatters } from './components/modules/Module5LengthMatters';
import { Module6InfinityConcept } from './components/modules/Module6InfinityConcept';
import { Module7PatternVsMeaning } from './components/modules/Module7PatternVsMeaning';
import { Module8FinalChallenge } from './components/modules/Module8FinalChallenge';

const STORAGE_SEED_KEY = 'pi_lab_seed_v1';
const STORAGE_STEP_KEY = 'pi_lab_step_v1';
const STORAGE_COMPLETED_KEY = 'pi_lab_completed_v1';

function getInitialState() {
  const search = typeof window !== 'undefined' ? window.location.search : '';
  const hasUrlSeed = new URLSearchParams(search).has('seed');
  const hasUrlStep = new URLSearchParams(search).has('step');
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
        savedCompleted = parsed.filter((n) => Number.isInteger(n) && n >= 1 && n <= 8);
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
    completedSteps: savedCompleted,
  };
}

export default function App() {
  const initial = getInitialState();

  const [seed, setSeed] = useState<string>(initial.seed);
  const [currentStep, setCurrentStep] = useState<number>(initial.step);
  const [completedSteps, setCompletedSteps] = useState<number[]>(initial.completedSteps);
  const [piSearchQuery, setPiSearchQuery] = useState<string>('1379');
  const [probConfig, setProbConfig] = useState<{
    patternLength: number;
    sequenceLength: number;
    simulations: number;
  }>({
    patternLength: initial.patternLength,
    sequenceLength: initial.sequenceLength,
    simulations: initial.simulations,
  });
  const [copiedShare, setCopiedShare] = useState<boolean>(false);

  // Sync URL query params (without page reload) and localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SEED_KEY, seed);
      localStorage.setItem(STORAGE_STEP_KEY, String(currentStep));
      localStorage.setItem(STORAGE_COMPLETED_KEY, JSON.stringify(completedSteps));
    } catch {
      // Ignore storage errors
    }

    if (typeof window !== 'undefined') {
      const nextUrl = buildShareableUrl({
        seed,
        step: currentStep,
        patternLength: probConfig.patternLength,
        sequenceLength: probConfig.sequenceLength,
        simulations: probConfig.simulations,
      });
      window.history.replaceState(null, '', nextUrl);
    }
  }, [seed, currentStep, completedSteps, probConfig]);

  const markStepCompleted = useCallback((stepNum: number) => {
    setCompletedSteps((prev) => (prev.includes(stepNum) ? prev : [...prev, stepNum]));
  }, []);

  const handleSelectStep = useCallback((step: number) => {
    setCurrentStep(clampStep(step));
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleShareUrl = useCallback(async () => {
    const shareUrl = buildShareableUrl(
      {
        seed,
        step: currentStep,
        patternLength: probConfig.patternLength,
        sequenceLength: probConfig.sequenceLength,
        simulations: probConfig.simulations,
      },
      typeof window !== 'undefined' ? window.location.href : undefined
    );
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2200);
    } catch {
      // Fallback: URL is already reflected in address bar via history.replaceState
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2200);
    }
  }, [seed, currentStep, probConfig]);

  const handleResetLab = useCallback(() => {
    setSeed(DEFAULT_SEED);
    setCurrentStep(1);
    setPiSearchQuery('1379');
    setProbConfig({ patternLength: 3, sequenceLength: 1000, simulations: 100 });
    setCompletedSteps([]);
  }, []);

  const handleTestPatternInPi = useCallback((pattern: string) => {
    setPiSearchQuery(pattern);
    setCurrentStep(2);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  return (
    <div id="lab-top" className="min-h-screen flex flex-col bg-[#0B1120] text-slate-100">
      <Header
        currentStep={currentStep}
        onSelectStep={handleSelectStep}
        onShareUrl={handleShareUrl}
        copiedShare={copiedShare}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-4 sm:px-6 sm:py-6 space-y-5">
        <SeedControlBar
          seed={seed}
          onApplySeed={(newSeed) => setSeed(normalizeSeed(newSeed))}
          onGenerateSeed={() => setSeed(createRandomSeedCode())}
          onResetLab={handleResetLab}
          onShareUrl={handleShareUrl}
          copiedShare={copiedShare}
        />

        <StepProgress
          currentStep={currentStep}
          completedSteps={completedSteps}
          onSelectStep={handleSelectStep}
        />

        <div className="rounded-2xl border border-slate-800/80 bg-[#0E1629]/70 p-5 sm:p-8 space-y-8">
          {currentStep === 1 && (
            <Module1PiIntro onCompleteStep={() => markStepCompleted(1)} />
          )}
          {currentStep === 2 && (
            <Module2PiSearch
              query={piSearchQuery}
              onChangeQuery={setPiSearchQuery}
              onGoToPatternBuilder={() => handleSelectStep(3)}
              onCompleteStep={() => markStepCompleted(2)}
            />
          )}
          {currentStep === 3 && (
            <Module3PatternCreator
              seed={seed}
              onTestInPiSearch={handleTestPatternInPi}
              onCompleteStep={() => markStepCompleted(3)}
            />
          )}
          {currentStep === 4 && (
            <Module4ProbabilityLab
              seed={seed}
              patternLength={probConfig.patternLength}
              sequenceLength={probConfig.sequenceLength}
              simulations={probConfig.simulations}
              onChangeConfig={setProbConfig}
              onCompleteStep={() => markStepCompleted(4)}
            />
          )}
          {currentStep === 5 && (
            <Module5LengthMatters
              seed={seed}
              onCompleteStep={() => markStepCompleted(5)}
            />
          )}
          {currentStep === 6 && (
            <Module6InfinityConcept
              seed={seed}
              onCompleteStep={() => markStepCompleted(6)}
            />
          )}
          {currentStep === 7 && (
            <Module7PatternVsMeaning
              seed={seed}
              onCompleteStep={() => markStepCompleted(7)}
            />
          )}
          {currentStep === 8 && (
            <Module8FinalChallenge
              seed={seed}
              onCompleteStep={() => markStepCompleted(8)}
            />
          )}

          <StepFooterNav
            currentStep={currentStep}
            onSelectStep={handleSelectStep}
          />
        </div>
      </main>

      <footer className="border-t border-slate-800/80 bg-[#0B1120] py-6 px-4 sm:px-6">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-400">
          <p>
            آزمایشگاه آموزشی عدد پی، الگوها، احتمال و بی‌نهایت — تمام محاسبات، داده‌های پی و شبیه‌سازی‌های بذرمحور به‌صورت کاملاً محلی در مرورگر شما اجرا می‌شوند.
          </p>
          <span className="shrink-0 text-slate-500">
            بدون سرور · بدون ارسال داده شخصی
          </span>
        </div>
      </footer>
    </div>
  );
}
