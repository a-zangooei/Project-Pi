import React, { useEffect, useMemo } from 'react';
import { Eye, Pause, RefreshCw, SkipForward, Sparkles } from 'lucide-react';
import { sanitizeStreamPattern } from '../../../lib/infinityLab';
import { createPrng } from '../../../lib/prng';
import { getProbabilitySummary } from '../../../lib/probability';
import {
  formatFaNumber,
  formatPercentFa,
  formatScientificProbability,
} from '../../../lib/persianFormat';
import type { SceneComponentProps } from '../../../experience/types';
import {
  InstructionHint,
  NarrativeText,
  SceneTitle,
} from '../../stage/NarrativeBlock';
import { ProgressiveReveal } from '../../stage/ProgressiveReveal';
import {
  DiscoveryHighlight,
  SceneContinue,
  VisualComparison,
} from '../../stage/InteractionPrimitives';

interface Ch2WindowsState {
  scannerPos: number;
  isScanning: boolean;
  tapeRun: number;
  hasInteracted: boolean;
}

const DIGIT_PRESETS = [
  { label: '123', hint: '۳ رقمی' },
  { label: '777', hint: 'سه‌تایی مشابه' },
  { label: '42', hint: '۲ رقمی' },
  { label: '2026', hint: '۴ رقمی' },
] as const;

const TAPE_LENGTH = 36;

const Ch2DigitsWindowsScene: React.FC<SceneComponentProps<Ch2WindowsState>> = ({
  sceneMeta,
  experiment,
  experimentActions,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
  reducedMotion,
}) => {
  const activePattern = useMemo(() => {
    const raw = sanitizeStreamPattern(experiment.activeDigitPattern ?? '123', 6);
    return raw.length >= 1 ? raw : '123';
  }, [experiment.activeDigitPattern]);

  const tapeRun = sceneState?.tapeRun ?? 1;
  const isScanning = sceneState?.isScanning ?? false;
  const hasInteracted = sceneState?.hasInteracted ?? false;

  // Deterministic 36-digit tape bound to seed, pattern, and tapeRun
  const scannerTape = useMemo(() => {
    const rng = createPrng(
      experiment.seed,
      `ch2-window-tape:p=${activePattern}:run=${tapeRun}`
    );
    return rng.nextDigits(TAPE_LENGTH);
  }, [experiment.seed, activePattern, tapeRun]);

  const k = activePattern.length;
  const maxScannerPos = Math.max(0, scannerTape.length - k);
  const scannerPos = Math.min(sceneState?.scannerPos ?? 0, maxScannerPos);

  const summary = useMemo(
    () => getProbabilitySummary(activePattern, TAPE_LENGTH),
    [activePattern]
  );

  useEffect(() => {
    if (!isScanning) return;
    if (reducedMotion) {
      setSceneState((prev) => ({
        scannerPos: maxScannerPos,
        isScanning: false,
        tapeRun: prev?.tapeRun ?? 1,
        hasInteracted: true,
      }));
      return;
    }

    const timer = window.setInterval(() => {
      setSceneState((prev) => {
        const cur = prev?.scannerPos ?? 0;
        if (cur >= maxScannerPos) {
          return {
            scannerPos: 0,
            isScanning: false,
            tapeRun: prev?.tapeRun ?? 1,
            hasInteracted: true,
          };
        }
        return {
          scannerPos: cur + 1,
          isScanning: true,
          tapeRun: prev?.tapeRun ?? 1,
          hasInteracted: true,
        };
      });
    }, 185);

    return () => window.clearInterval(timer);
  }, [isScanning, maxScannerPos, reducedMotion, setSceneState]);

  const currentWindowSlice = scannerTape.slice(scannerPos, scannerPos + k);
  const isCurrentWindowMatch = currentWindowSlice === activePattern;
  const matchIdxInTape = scannerTape.indexOf(activePattern);

  const choosePattern = (val: string) => {
    const cleaned = sanitizeStreamPattern(val, 6);
    experimentActions.setActiveDigitPattern(cleaned);
    markCompleted();
    setSceneState((prev) => ({
      scannerPos: 0,
      isScanning: false,
      tapeRun: prev?.tapeRun ?? 1,
      hasInteracted: true,
    }));
  };

  const stepOneWindow = () => {
    markCompleted();
    setSceneState((prev) => {
      const cur = prev?.scannerPos ?? 0;
      const next = cur >= maxScannerPos ? 0 : cur + 1;
      return {
        scannerPos: next,
        isScanning: false,
        tapeRun: prev?.tapeRun ?? 1,
        hasInteracted: true,
      };
    });
  };

  const toggleScan = () => {
    markCompleted();
    setSceneState((prev) => ({
      scannerPos: prev?.scannerPos ?? 0,
      isScanning: !(prev?.isScanning ?? false),
      tapeRun: prev?.tapeRun ?? 1,
      hasInteracted: true,
    }));
  };

  const newTape = () => {
    markCompleted();
    setSceneState((prev) => ({
      scannerPos: 0,
      isScanning: false,
      tapeRun: (prev?.tapeRun ?? 1) + 1,
      hasInteracted: true,
    }));
  };

  return (
    <article className="space-y-7">
      <header className="space-y-3">
        <SceneTitle eyebrow="بخش ۳ · از ۲ حالت سکه به ۱۰ رقم">
          پنجره‌های لغزان روی ارقام تصادفی
        </SceneTitle>
        <NarrativeText>
          در سکه هر خانه فقط ۲ انتخاب داشت؛ حالا هر خانه می‌تواند یکی از{' '}
          <strong className="text-[#F4F1EA]">۱۰ رقمِ ۰ تا ۹</strong> باشد. یعنی یک عدد ۳ رقمی مثل{' '}
          <span className="type-mono-num text-amber-300 font-semibold">123</span> در یک جایگاه ثابت فقط{' '}
          <strong className="text-sky-300">۱ در ۱٬۰۰۰</strong> شانس دارد. اما جستجوگر فقط یک جایگاه را نگاه نمی‌کند!
        </NarrativeText>
      </header>

      {/* Pattern Picker + Live Sliding Window Scanner */}
      <section
        aria-label="ذره‌بین پنجره‌های لغزان"
        className="rounded-2xl stage-well p-4 sm:p-6 space-y-5"
      >
        <div className="space-y-2.5">
          <span className="block text-xs font-medium text-[#939CAD]">
            چه عددی را با ذره‌بین دنبال کنیم؟
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {DIGIT_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => choosePattern(preset.label)}
                className={`rounded-xl border px-3 py-2 text-xs transition-colors min-h-[42px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  activePattern === preset.label
                    ? 'border-sky-400 bg-sky-500/18 text-[#F4F1EA]'
                    : 'border-slate-800 bg-[#111726] text-[#C7CDD8] hover:border-slate-600'
                }`}
              >
                <span dir="ltr" className="type-mono-num font-bold text-sky-300 ml-1">
                  {preset.label}
                </span>
                <span className="text-[#939CAD]">({preset.hint})</span>
              </button>
            ))}

            <input
              aria-label="الگوی دلخواه ۱ تا ۶ رقمی"
              type="text"
              inputMode="numeric"
              dir="ltr"
              maxLength={6}
              value={experiment.activeDigitPattern ?? '123'}
              onChange={(e) => choosePattern(e.target.value)}
              placeholder="دلخواه..."
              className="w-28 rounded-xl border border-slate-700 bg-[#0A0E17] px-3 py-2 text-sm font-mono text-amber-300 min-h-[42px] focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
            />
          </div>
        </div>

        {/* Live 36-Digit Sliding Window Tape */}
        <div className="rounded-xl bg-[#0A0E17] border border-slate-800/80 p-3.5 sm:p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#C7CDD8] tabular-nums">
              پنجره {formatFaNumber(scannerPos + 1)} از{' '}
              {formatFaNumber(summary.possibleStartPositions)}:{' '}
              <span
                dir="ltr"
                className={`type-mono-num font-bold px-1.5 py-0.5 rounded ${
                  isCurrentWindowMatch
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-sky-500/15 text-sky-300'
                }`}
              >
                [{currentWindowSlice}]
              </span>
            </span>
            <span className="text-[#939CAD] tabular-nums">
              شانس یک جایگاه ثابت:{' '}
              <strong className="text-[#F4F1EA]">
                {formatScientificProbability(summary.singlePositionProbability)}
              </strong>
            </span>
          </div>

          <div
            dir="ltr"
            data-testid="ch2-sliding-tape"
            className="flex flex-wrap items-center justify-center gap-1 font-mono text-sm sm:text-base"
          >
            {scannerTape.split('').map((d, idx) => {
              const insideScanner = idx >= scannerPos && idx < scannerPos + k;
              return (
                <span
                  key={idx}
                  className={`inline-flex h-8 w-7 items-center justify-center rounded-md border transition-all ${
                    insideScanner
                      ? isCurrentWindowMatch
                        ? 'border-amber-300 bg-amber-400 text-slate-950 font-bold scale-110'
                        : 'border-sky-400 bg-sky-500/22 text-[#F4F1EA] font-bold'
                      : 'border-slate-800/90 bg-[#111726]/70 text-[#939CAD]'
                  }`}
                >
                  {d}
                </span>
              );
            })}
          </div>

          {matchIdxInTape !== -1 && (
            <div className="flex items-center justify-center gap-1.5 text-xs text-amber-300">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                الگوی <span className="type-mono-num font-bold">{activePattern}</span> در این نوار ۳۶ رقمی در جایگاه{' '}
                {formatFaNumber(matchIdxInTape + 1)} نشسته است!
              </span>
            </div>
          )}
        </div>

        {/* Interactive Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleScan}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-400 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-950 hover:bg-sky-300 min-h-[44px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
            >
              {isScanning ? (
                <>
                  <Pause className="h-4 w-4" aria-hidden="true" />
                  <span>توقف ذره‌بین</span>
                </>
              ) : (
                <>
                  <Eye className="h-4 w-4" aria-hidden="true" />
                  <span>حرکت پنجره روی رقم‌ها</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={stepOneWindow}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#111726] px-3.5 py-2.5 text-xs font-medium text-[#F4F1EA] hover:border-slate-500 min-h-[44px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <SkipForward className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
              <span>یک پنجره جلوتر</span>
            </button>

            <button
              type="button"
              onClick={newTape}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-[#111726] px-3.5 py-2.5 text-xs font-medium text-[#C7CDD8] hover:border-slate-600 hover:text-[#F4F1EA] min-h-[44px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <RefreshCw className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
              <span>نوار ۳۶ رقمی تازه</span>
            </button>
          </div>

          <InstructionHint>
            ببین پنجره فقط ۱ رقم به راست می‌لغزد؛ پس ۳۶ رقم،{' '}
            <strong className="text-[#F4F1EA]">
              {formatFaNumber(summary.possibleStartPositions)} پنجره لغزان
            </strong>{' '}
            می‌سازد.
          </InstructionHint>
        </div>
      </section>

      <ProgressiveReveal show={hasInteracted} reducedMotion={reducedMotion}>
        <div className="space-y-4">
          <DiscoveryHighlight
            tone="active"
            title="چرا شانس ناگهان چند ده برابر شد؟"
          >
            <p>
              یک پنجره {formatFaNumber(k)} رقمیِ تکی فقط{' '}
              <strong>{formatScientificProbability(summary.singlePositionProbability)}</strong>{' '}
              شانس دارد. ولی چون پنجره می‌تواند یکی‌یکی روی نوار بلغزد، همین ۳۶ رقمِ کوچک{' '}
              <strong>{formatFaNumber(summary.possibleStartPositions)}</strong> فرصتِ هم‌پوشان می‌سازند!
            </p>
          </DiscoveryHighlight>

          <div className="rounded-xl stage-surface p-4">
            <VisualComparison
              title="فقط با ۳۶ رقم، شانس کلی چقدر تغییر کرد؟"
              rows={[
                {
                  id: 'fixed-slot',
                  label: 'شانس فقط یک جایگاه ثابت',
                  valueLabel: formatPercentFa(summary.singlePositionProbability, 2),
                  percent: summary.singlePositionProbability * 100,
                  tone: 'muted',
                },
                {
                  id: 'sliding-36',
                  label: `احتمال در کل نوار ۳۶ رقمی (${formatFaNumber(summary.possibleStartPositions)} پنجره)`,
                  valueLabel: formatPercentFa(summary.exactSequenceProbability, 2),
                  percent: summary.exactSequenceProbability * 100,
                  tone: 'active',
                },
              ]}
            />
          </div>
        </div>
      </ProgressiveReveal>

      <SceneContinue
        label={sceneMeta.continueLabel ?? 'طول دنباله را بزرگ‌تر کنیم'}
        variant={hasInteracted ? 'primary' : 'subtle'}
        promptText={
          <span>
            حالا اگر به‌جای ۳۶ رقم، دنباله را به{' '}
            <strong className="text-sky-300">۱٬۰۰۰ یا ۵٬۰۰۰ رقم</strong> برسانیم چه اتفاقی می‌افتد؟
          </span>
        }
        onContinue={() => {
          markCompleted();
          goNext();
        }}
      />
    </article>
  );
};

export default Ch2DigitsWindowsScene;
