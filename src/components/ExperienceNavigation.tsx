import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  List,
  RotateCcw,
  X,
} from 'lucide-react';
import { formatFaNumber } from '../lib/persianFormat';
import { useExperience } from '../experience/ExperienceContext';

/**
 * Unobtrusive Progression & Chapter/Scene Navigation
 *
 * Distinguishes chapter progression from within-chapter scene progression,
 * lets learners revisit completed scenes/chapters, and never exposes technical IDs.
 */
export const ExperienceProgressBar: React.FC = () => {
  const {
    registry,
    state,
    currentChapter,
    currentScene,
    goToChapter,
    goToScene,
    resumedSessionBanner,
    dismissResumeBanner,
    resetAll,
  } = useExperience();

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const chapterScenes = registry.getScenesForChapter(currentChapter.id);
  const scenePos = registry.getScenePositionInChapter(currentScene.id);
  const totalScenes = registry.scenes.length;
  const globalIndex = registry.getSceneGlobalIndex(currentScene.id);
  const progressPct = Math.round(
    ((Math.max(0, globalIndex) + 1) / Math.max(1, totalScenes)) * 100
  );

  useEffect(() => {
    setMenuOpen(false);
  }, [currentScene.id]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [menuOpen]);

  return (
    <div className="space-y-3">
      {resumedSessionBanner && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3.5 py-2 text-xs text-slate-100"
        >
          <span>
            مسیر شما از <strong className="text-sky-300">{currentChapter.shortTitle}</strong> بازیابی شد.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-[#0B1120] px-2.5 py-1 text-xs text-slate-200 hover:border-slate-500 min-h-[30px]"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>شروع از ابتدا</span>
            </button>
            <button
              type="button"
              onClick={dismissResumeBanner}
              aria-label="بستن پیام ادامه مسیر"
              className="inline-flex items-center justify-center rounded-md p-1 text-slate-300 hover:text-white min-h-[30px] min-w-[30px]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <nav aria-label="مسیر یادگیری" className="space-y-2.5" ref={menuRef}>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-300 min-w-0">
            <span className="font-semibold text-sky-300 shrink-0 tabular-nums">
              بخش {formatFaNumber(currentChapter.stepNumber)} از{' '}
              {formatFaNumber(registry.chapters.length)}
            </span>
            <span className="text-slate-600 shrink-0" aria-hidden="true">
              ·
            </span>
            <span className="text-slate-100 font-medium truncate">
              {currentChapter.shortTitle}
            </span>
            {scenePos.total > 1 && (
              <>
                <span className="text-slate-600 shrink-0" aria-hidden="true">
                  ·
                </span>
                <span className="text-slate-300 text-xs shrink-0 tabular-nums">
                  صحنه {formatFaNumber(scenePos.index)} از {formatFaNumber(scenePos.total)}
                </span>
              </>
            )}
          </div>

          <div className="relative shrink-0">
            <button
              type="button"
              aria-expanded={menuOpen}
              aria-haspopup="true"
              onClick={() => setMenuOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#10182B] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-600 hover:text-white transition-colors min-h-[38px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              {menuOpen ? (
                <X className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
              ) : (
                <List className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
              )}
              <span>فهرست بخش‌ها</span>
            </button>

            {menuOpen && (
              <div
                role="menu"
                aria-label="انتخاب بخش"
                className="absolute left-0 top-full mt-2 w-72 sm:w-80 rounded-xl border border-slate-700/90 bg-[#0F172A] p-2 shadow-2xl z-40 space-y-1"
              >
                {registry.chapters.map((chapter) => {
                  const isCurrent = chapter.id === currentChapter.id;
                  const isDone = state.progress.completedChapterIds.includes(chapter.id);
                  return (
                    <button
                      key={chapter.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={isCurrent}
                      onClick={() => {
                        goToChapter(chapter.id);
                        setMenuOpen(false);
                      }}
                      className={`w-full text-right rounded-lg px-3 py-2.5 flex items-start gap-2.5 transition-colors min-h-[44px] ${
                        isCurrent
                          ? 'bg-sky-500/15 text-white border border-sky-400/50'
                          : 'text-slate-200 hover:bg-slate-800/80 border border-transparent'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded text-xs font-bold tabular-nums ${
                          isCurrent
                            ? 'bg-sky-400 text-slate-950'
                            : isDone
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {isDone && !isCurrent ? (
                          <Check className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          formatFaNumber(chapter.stepNumber)
                        )}
                      </span>
                      <span className="space-y-0.5 min-w-0">
                        <span className="block text-xs font-semibold">
                          {chapter.shortTitle}
                        </span>
                        <span className="block text-xs text-slate-300 leading-snug">
                          {chapter.questionTitle}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Within-chapter scene dots when a chapter has multiple scenes */}
        {chapterScenes.length > 1 && (
          <div
            className="flex items-center gap-1.5"
            aria-label="صحنه‌های این بخش"
          >
            {chapterScenes.map((sc) => {
              const isActive = sc.id === currentScene.id;
              const isDone = state.progress.completedSceneIds.includes(sc.id);
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => goToScene(sc.id)}
                  aria-label={sc.title}
                  aria-current={isActive ? 'step' : undefined}
                  className={`h-2 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                    isActive
                      ? 'w-6 bg-sky-400'
                      : isDone
                      ? 'w-2.5 bg-emerald-400/70 hover:bg-emerald-400'
                      : 'w-2.5 bg-slate-700 hover:bg-slate-500'
                  }`}
                />
              );
            })}
          </div>
        )}

        {/* Hairline calm progress bar */}
        <div className="h-1 w-full overflow-hidden rounded-full bg-slate-800/90">
          <div
            className="h-full rounded-full bg-sky-400 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </nav>
    </div>
  );
};

export const SceneFooterNav: React.FC = () => {
  const { registry, prevScene, nextScene, goPrev, goNext, goToStep } =
    useExperience();

  const prevChapter = prevScene
    ? registry.getChapterById(prevScene.chapterId)
    : undefined;
  const nextChapter = nextScene
    ? registry.getChapterById(nextScene.chapterId)
    : undefined;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/90 pt-6">
      {prevScene && prevChapter ? (
        <button
          type="button"
          onClick={goPrev}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/70 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-700/80 transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
          <span>قبلی: {prevScene.title}</span>
        </button>
      ) : (
        <div />
      )}

      {nextScene && nextChapter ? (
        <button
          type="button"
          onClick={goNext}
          className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-400 transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
        >
          <span>بعدی: {nextScene.title}</span>
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => goToStep(1)}
          className="inline-flex items-center gap-2 rounded-lg border border-sky-400/50 bg-sky-500/15 px-5 py-2.5 text-sm font-medium text-sky-200 hover:bg-sky-500/25 transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          <span>مرور دوباره از بخش نخست</span>
        </button>
      )}
    </div>
  );
};
