import { useState } from 'react';
import { ExperienceProvider, useExperience } from './experience/ExperienceContext';
import { Header } from './components/Header';
import { SeedDrawer } from './components/SeedDrawer';
import {
  ExperienceProgressBar,
  SceneFooterNav,
} from './components/ExperienceNavigation';
import { SceneRenderer } from './components/scenes/SceneRenderer';

function ExperienceShell() {
  const {
    state,
    goToStep,
    shareCurrentState,
    copiedShare,
    experimentActions,
    resetAll,
  } = useExperience();

  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div id="lab-top" className="min-h-screen flex flex-col bg-[#0B1120] text-slate-100">
      <Header
        seed={state.experiment.seed}
        onSelectStep={goToStep}
        onOpenSeedDrawer={() => setDrawerOpen(true)}
        onShareUrl={shareCurrentState}
        copiedShare={copiedShare}
      />

      <SeedDrawer
        open={drawerOpen}
        seed={state.experiment.seed}
        onClose={() => setDrawerOpen(false)}
        onApplySeed={experimentActions.setSeed}
        onGenerateSeed={experimentActions.generateNewSeed}
        onResetLab={resetAll}
        onShareUrl={shareCurrentState}
        copiedShare={copiedShare}
      />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-5 sm:px-6 sm:py-8 space-y-6">
        <ExperienceProgressBar />
        <SceneRenderer />
        <SceneFooterNav />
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

export default function App() {
  return (
    <ExperienceProvider>
      <ExperienceShell />
    </ExperienceProvider>
  );
}
