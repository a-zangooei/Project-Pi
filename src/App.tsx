import { useState } from 'react';
import { X } from 'lucide-react';
import { ExperienceProvider, useExperience } from './experience/ExperienceContext';
import { Header } from './components/Header';
import { SeedDrawer } from './components/SeedDrawer';
import {
  ExperienceProgressBar,
  SceneFooterNav,
} from './components/ExperienceNavigation';
import { SceneRenderer } from './components/scenes/SceneRenderer';

import { FINAL_LAB_HUB_SCENE_ID } from './lib/finalLab';
import type { LabHubSceneState } from './components/scenes/lab/LabHubScene';

function ExperienceShell() {
  const {
    state,
    currentChapter,
    goToStep,
    goToScene,
    setSceneStateForId,
    shareCurrentState,
    shareStatus,
    lastShareUrl,
    clearShareFeedback,
    experimentActions,
    resetAll,
  } = useExperience();

  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleOpenLab = () => {
    setSceneStateForId<LabHubSceneState>(FINAL_LAB_HUB_SCENE_ID, (prev) => ({
      activeExperiment: null,
      visitedExperiments: prev?.visitedExperiments ?? [],
      snapshots: prev?.snapshots ?? {},
    }));
    goToScene(FINAL_LAB_HUB_SCENE_ID);
  };

  return (
    <div id="lab-top" className="min-h-screen flex flex-col bg-[#0A0E17] text-[#F4F1EA]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:right-3 focus:z-50 focus:rounded-lg focus:bg-sky-400 focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-slate-950 focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-sky-200"
      >
        پرش به محتوای اصلی
      </a>

      <Header
        seed={state.experiment.seed}
        isLabActive={currentChapter.id === 'ch7-final-lab'}
        onSelectStep={goToStep}
        onOpenLab={handleOpenLab}
        onOpenSeedDrawer={() => setDrawerOpen(true)}
        onShareUrl={shareCurrentState}
        shareStatus={shareStatus}
      />

      {shareStatus === 'failed' && lastShareUrl && !drawerOpen && (
        <div
          role="status"
          data-testid="share-fallback-banner"
          className="border-b border-amber-400/30 bg-amber-500/10 px-4 py-2.5 sm:px-6"
        >
          <div className="mx-auto flex max-w-4xl flex-col sm:flex-row sm:items-center gap-2 text-xs text-[#F4F1EA]">
            <span className="text-amber-200 shrink-0">
              کپی خودکار انجام نشد؛ پیوند تنظیمات (بدون جستجوی شخصی π) را دستی کپی کنید:
            </span>
            <div className="flex flex-1 items-center gap-2 min-w-0">
              <input
                type="text"
                readOnly
                dir="ltr"
                value={lastShareUrl}
                aria-label="پیوند قابل کپی تنظیمات آزمایش"
                onFocus={(e) => e.currentTarget.select()}
                className="flex-1 min-w-0 rounded-lg border border-amber-400/40 bg-[#070A12] px-2.5 py-1.5 font-mono text-xs text-sky-200 focus:outline-none focus:ring-2 focus:ring-amber-300"
              />
              <button
                type="button"
                onClick={clearShareFeedback}
                aria-label="بستن پیام کپی دستی پیوند"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-[#0A0E17] text-[#C7CDD8] hover:text-[#F4F1EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      <SeedDrawer
        open={drawerOpen}
        seed={state.experiment.seed}
        onClose={() => setDrawerOpen(false)}
        onApplySeed={experimentActions.setSeed}
        onGenerateSeed={experimentActions.generateNewSeed}
        onResetLab={resetAll}
        onShareUrl={shareCurrentState}
        shareStatus={shareStatus}
        lastShareUrl={lastShareUrl}
      />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-4xl flex-1 px-4 py-5 sm:px-6 sm:py-8 space-y-6 focus:outline-none"
      >
        <ExperienceProgressBar />
        <SceneRenderer onOpenSeedDrawer={() => setDrawerOpen(true)} />
        <SceneFooterNav />
      </main>

      <footer className="border-t border-slate-800/60 bg-[#0A0E17] py-5 px-4 sm:px-6">
        <div className="mx-auto max-w-4xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#939CAD]">
          <p>
            تمامی محاسبات، شبیه‌سازی‌ها و جستجوها به‌صورت محلی در مرورگر شما انجام می‌شود.
          </p>
          <span className="shrink-0 text-[#939CAD]">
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
