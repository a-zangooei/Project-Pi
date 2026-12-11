import React, { useEffect, useMemo, useRef } from 'react';
import { CheckCircle2, Hourglass, Pause, Play, RotateCcw } from 'lucide-react';
import type { SceneComponentProps } from '../../../../experience/types';
import {
  DEFAULT_RARE_STREAM_PATTERN,
  generateDeterministicDigitStreamPrefix,
  getStreamWindowSlice,
  inspectStreamForPattern,
  sanitizeStreamPattern,
} from '../../../../lib/infinityLab';
import { formatFaNumber } from '../../../../lib/persianFormat';
import {
  InstructionHint,
  NarrativeText,
  ScenePrompt,
  SceneTitle,
} from '../../../stage/NarrativeBlock';
import { ProgressiveReveal } from '../../../stage/ProgressiveReveal';
import {
  ChoiceGroup,
  DiscoveryHighlight,
  SceneContinue,
  type ChoiceOption,
} from '../../../stage/InteractionPrimitives';

const CH4_RARE_STREAM_NAME = 'ch4-stream-rare-v1';
const MAX_RARE_LENGTH = 60_000;
const VISIBLE_WINDOW = 21;

const RARE_PRESETS = [
  { pattern: '2026', note: '۴ رقم' },
  { pattern: '00000', note: '۵ رقم' },
  { pattern: '31415', note: '۵ رقم' },
  { pattern: '800102', note: '۶ رقم' },
] as const;

type WaitGuess = 'under-1000' | 'thousands' | 'maybe-not-yet';

const WAIT_OPTIONS: readonly ChoiceOption<WaitGuess>[] = [
  { id: 'under-1000', label: 'زیر ۱٬۰۰۰ رقم پیدایش می‌شود' },
  { id: 'thousands', label: 'چند هزار تا ده‌ها هزار رقم طول می‌کشد' },
  { id: 'maybe-not-yet', label: 'شاید تا ۶۰٬۰۰۰ رقم هم پیدا نشود' },
];

interface Ch4RareState {
  pattern: string;
  customInput: string;
  guess: WaitGuess | null;
  length: number;
  isRunning: boolean;
}

const Ch4StreamRareScene: React.FC<SceneComponentProps<Ch4RareState>> = ({
  sceneMeta,
  experiment,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
  reducedMotion,
}) => {
  const pattern =
    sceneState?.pattern && sceneState.pattern.length > 0
      ? sceneState.pattern
      : DEFAULT_RARE_STREAM_PATTERN;
  const customInput = sceneState?.customInput ?? pattern;
  const guess = sceneState?.guess ?? null;
  const length = Math.max(0, Math.min(MAX_RARE_LENGTH, sceneState?.length ?? 0));
  const isRunning = sceneState?.isRunning ?? false;

  const cacheRef = useRef<{ seed: string; digits: string }>({
    seed: experiment.seed,
    digits: '',
  });

  const digits = useMemo(() => {
    const existing = cacheRef.current.seed === experiment.seed ? cacheRef.current.digits : '';
    const next = generateDeterministicDigitStreamPrefix({
      seed: experiment.seed,
      streamName: CH4_RARE_STREAM_NAME,
      length,
      existingPrefix: existing,
    });
    cacheRef.current = { seed: experiment.seed, digits: next };
    return next;
  }, [experiment.seed, length]);

  const inspection = useMemo(
    () => inspectStreamForPattern(digits, pattern),
    [digits, pattern]
  );

  useEffect(() => {
    if (!isRunning) return;
    const step = reducedMotion ? 6000 : 1800;
    const delayMs = reducedMotion ? 220 : 100;

    const timer = window.setInterval(() => {
      setSceneState((prev) => {
        const curPattern = prev?.pattern || DEFAULT_RARE_STREAM_PATTERN;
        const curLen = prev?.length ?? 0;
        if (curLen >= MAX_RARE_LENGTH) {
          return {
            pattern: curPattern,
            customInput: prev?.customInput ?? curPattern,
            guess: prev?.guess ?? 'thousands',
            length: MAX_RARE_LENGTH,
            isRunning: false,
          };
        }
        const nextLen = Math.min(MAX_RARE_LENGTH, curLen + step);
        const nextDigits = generateDeterministicDigitStreamPrefix({
          seed: cacheRef.current.seed,
          streamName: CH4_RARE_STREAM_NAME,
          length: nextLen,
          existingPrefix: cacheRef.current.digits,
        });
        cacheRef.current = { seed: cacheRef.current.seed, digits: nextDigits };

        const hitIdx = nextDigits.indexOf(curPattern);
        if (hitIdx !== -1 && curLen <= hitIdx) {
          const revealLen = Math.min(nextLen, Math.max(curLen, hitIdx + curPattern.length + 6));
          return {
            pattern: curPattern,
            customInput: prev?.customInput ?? curPattern,
            guess: prev?.guess ?? 'thousands',
            length: revealLen,
            isRunning: false,
          };
        }

        return {
          pattern: curPattern,
          customInput: prev?.customInput ?? curPattern,
          guess: prev?.guess ?? 'thousands',
          length: nextLen,
          isRunning: nextLen < MAX_RARE_LENGTH,
        };
      });
    }, delayMs);

    return () => window.clearInterval(timer);
  }, [isRunning, experiment.seed, reducedMotion, setSceneState]);

  const found = inspection.totalMatches > 0;
  const hitCeilingUnfound = !found && length >= MAX_RARE_LENGTH;

  useEffect(() => {
    if (found || length >= 5000) {
      markCompleted();
    }
  }, [found, length, markCompleted]);

  const selectPattern = (nextPat: string) => {
    setSceneState({
      pattern: nextPat,
      customInput: nextPat,
      guess: null,
      length: 0,
      isRunning: false,
    });
  };

  const extendBatch = (delta: number) => {
    markCompleted();
    const nextLen = Math.min(MAX_RARE_LENGTH, length + delta);
    setSceneState({
      pattern,
      customInput,
      guess: guess ?? 'thousands',
      length: nextLen,
      isRunning: false,
    });
  };

  const toggleRun = () => {
    markCompleted();
    if (isRunning) {
      setSceneState({ pattern, customInput, guess: guess ?? 'thousands', length, isRunning: false });
      return;
    }
    const restart = length >= MAX_RARE_LENGTH;
    setSceneState({
      pattern,
      customInput,
      guess: guess ?? 'thousands',
      length: restart ? 0 : length,
      isRunning: true,
    });
  };

  const windowData = useMemo(
    () =>
      getStreamWindowSlice(
        digits,
        VISIBLE_WINDOW,
        inspection.firstMatchIndex >= 0 ? inspection.firstMatchIndex : null,
        pattern.length
      ),
    [digits, inspection.firstMatchIndex, pattern.length]
  );

  const rarityDenom = Math.pow(10, pattern.length);
  const meterPct = Math.min(100, (length / MAX_RARE_LENGTH) * 100);
  const scaleShareOfRarity = (length / rarityDenom) * 100;

  return (
    <article className="space-y-6">
      <header className="space-y-2.5">
        <SceneTitle eyebrow="الگوهای کمیاب‌تر">
          یک الگوی غیرمعمول را امتحان کن
        </SceneTitle>
        <NarrativeText>
          هر رقمی که به طول الگو اضافه می‌شود، در هر جایگاهِ تکی شانس را <strong className="text-[#F4F1EA]">۱۰ برابر کمتر</strong> می‌کند. یک الگوی بلندتر بردار و حسِ واقعیِ انتظار را ببین.
        </NarrativeText>
      </header>

      {/* Rare pattern selector */}
      <div className="flex flex-wrap items-center gap-2">
        {RARE_PRESETS.map((item) => {
          const active = pattern === item.pattern;
          return (
            <button
              key={item.pattern}
              type="button"
              aria-pressed={active}
              onClick={() => selectPattern(item.pattern)}
              className={`rounded-xl px-3.5 py-2 text-sm transition-colors whitespace-nowrap min-h-[44px] inline-flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                active
                  ? 'bg-amber-400 text-slate-950 font-bold'
                  : 'border border-slate-800 bg-[#111726] text-[#C7CDD8] hover:border-slate-600 hover:text-[#F4F1EA]'
              }`}
            >
              <span className="type-mono-num">{item.pattern}</span>
              <span className={`text-[11px] ${active ? 'text-slate-800' : 'text-[#939CAD]'}`}>
                {item.note}
              </span>
            </button>
          );
        })}

        <label className="inline-flex items-center gap-2 text-xs text-[#939CAD] sm:mr-2">
          <span>دلخواه:</span>
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={customInput}
            onChange={(e) => {
              const cleaned = sanitizeStreamPattern(e.target.value, 6);
              setSceneState({
                pattern: cleaned.length > 0 ? cleaned : pattern,
                customInput: cleaned,
                guess: null,
                length: 0,
                isRunning: false,
              });
            }}
            placeholder="2026"
            aria-label="الگوی نادر دلخواه تا ۶ رقم"
            dir="ltr"
            className="w-28 rounded-xl border border-slate-700 bg-[#0A0E17] px-3 py-2 text-center font-mono text-sm text-[#F4F1EA] min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          />
        </label>
      </div>

      {/* Prediction before running */}
      <section aria-label="پیش‌بینی زمان انتظار" className="space-y-3">
        <div className="space-y-1">
          <ScenePrompt>
            برای دیدن <span className="type-mono-num text-amber-300">{pattern}</span> (شانسِ هر جایگاه: ۱ در {formatFaNumber(rarityDenom)})، به نظرت چقدر باید صبر کنیم؟
          </ScenePrompt>
          <InstructionHint>اول حدس بزن تا دستگاه جستجو باز شود.</InstructionHint>
        </div>

        <ChoiceGroup
          label="حدس طول دنباله برای الگوی نادر"
          options={WAIT_OPTIONS}
          selectedId={guess}
          onSelect={(picked) =>
            setSceneState({
              pattern,
              customInput,
              guess: picked,
              length,
              isRunning: false,
            })
          }
          columns={3}
        />
      </section>

      <ProgressiveReveal show={guess !== null} reducedMotion={reducedMotion}>
        <section
          aria-label="فضای جستجوی الگوی نادر"
          className="rounded-2xl stage-well p-4 sm:p-6 space-y-5"
        >
          {/* Unboxed status + metrics */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <div
              data-testid="ch4-rare-status"
              className={`inline-flex items-center gap-2 font-semibold ${
                found
                  ? 'text-emerald-300'
                  : hitCeilingUnfound
                  ? 'text-amber-300'
                  : 'text-sky-300'
              }`}
            >
              {found ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <Hourglass className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>
                {found
                  ? `پیدا شد در رقم ${formatFaNumber(inspection.firstPosition1Based!)}`
                  : hitCeilingUnfound
                  ? `تا سقف ${formatFaNumber(MAX_RARE_LENGTH)} رقم هنوز پیدا نشد`
                  : length === 0
                  ? 'آماده تولید و بررسی رقم‌ها'
                  : 'هنوز دیده نشده — فضای جستجو دارد بزرگ می‌شود'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#C7CDD8] tabular-nums">
              <span>
                رقم‌ها:{' '}
                <strong data-testid="ch4-rare-length" className="text-[#F4F1EA]">
                  {formatFaNumber(length)}
                </strong>{' '}
                / {formatFaNumber(MAX_RARE_LENGTH)}
              </span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span>
                جایگاه‌های بررسی‌شده:{' '}
                <strong className="text-[#F4F1EA]">
                  {formatFaNumber(inspection.candidatePositions)}
                </strong>
              </span>
            </div>
          </div>

          {/* Growing search-space meter */}
          <div className="space-y-1.5">
            <div className="h-3 w-full rounded-full bg-[#0A0E17] border border-slate-800 overflow-hidden relative">
              <div
                className={`h-full rounded-full ${
                  found ? 'bg-emerald-400' : 'bg-sky-400'
                } ${reducedMotion ? '' : 'transition-[width] duration-150'}`}
                style={{ width: `${meterPct}%` }}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#939CAD] tabular-nums">
              <span>
                {rarityDenom > MAX_RARE_LENGTH
                  ? `تا اینجا معادل ${formatFaNumber(scaleShareOfRarity, 1)}٪ از مقیاسِ یک‌در-${formatFaNumber(rarityDenom)} را گشته‌ایم.`
                  : `تعداد کل رخدادهای دیده‌شده تا اینجا: ${formatFaNumber(inspection.totalMatches)}`}
              </span>
              <span>سقفِ این آزمایش: {formatFaNumber(MAX_RARE_LENGTH)} رقم</span>
            </div>
          </div>

          {/* Visible excerpt when digits exist */}
          {length > 0 && (
            <div
              dir="ltr"
              className="rounded-xl border border-slate-800/90 bg-[#0A0E17] px-3 py-3 flex items-center justify-center gap-0.5 font-mono text-xs sm:text-base overflow-hidden"
            >
              {windowData.hasBefore && (
                <span className="text-slate-600 mr-1 shrink-0" aria-hidden="true">...</span>
              )}
              {windowData.slice.split('').map((d, offset) => {
                const abs = windowData.startIndex0Based + offset;
                const isHit =
                  inspection.firstMatchIndex >= 0 &&
                  abs >= inspection.firstMatchIndex &&
                  abs < inspection.firstMatchIndex + pattern.length;
                const center = Math.floor(windowData.slice.length / 2);
                const dist = Math.abs(offset - center);
                const visClass =
                  dist > 7
                    ? 'hidden md:inline-flex'
                    : dist > 4
                    ? 'hidden sm:inline-flex'
                    : 'inline-flex';
                return (
                  <span
                    key={abs}
                    className={`${visClass} h-8 w-6 sm:h-9 sm:w-7 items-center justify-center rounded shrink-0 ${
                      isHit
                        ? 'bg-amber-400 text-slate-950 font-bold ring-1 ring-[#F4F1EA]'
                        : 'text-[#C7CDD8]'
                    }`}
                  >
                    {d}
                  </span>
                );
              })}
              {windowData.hasAfter && (
                <span className="text-slate-600 ml-1 shrink-0" aria-hidden="true">...</span>
              )}
            </div>
          )}

          {/* Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleRun}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-400 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-300 transition-colors whitespace-nowrap min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              {isRunning ? (
                <Pause className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Play className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {isRunning
                  ? 'توقف'
                  : length >= MAX_RARE_LENGTH
                  ? 'اجرای دوباره از صفر'
                  : found
                  ? 'ادامه تا سقف ۶۰٬۰۰۰'
                  : 'پیش‌رویِ خودکار'}
              </span>
            </button>

            <button
              type="button"
              disabled={isRunning || length >= MAX_RARE_LENGTH}
              onClick={() => extendBatch(500)}
              className="rounded-xl border border-slate-700 bg-[#111726] px-3.5 py-2.5 text-sm font-medium text-[#F4F1EA] hover:border-slate-500 transition-colors whitespace-nowrap min-h-[44px] disabled:opacity-45 tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              +۵۰۰
            </button>

            <button
              type="button"
              disabled={isRunning || length >= MAX_RARE_LENGTH}
              onClick={() => extendBatch(2000)}
              className="rounded-xl border border-slate-700 bg-[#111726] px-3.5 py-2.5 text-sm font-medium text-[#F4F1EA] hover:border-slate-500 transition-colors whitespace-nowrap min-h-[44px] disabled:opacity-45 tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              +۲٬۰۰۰
            </button>

            <button
              type="button"
              disabled={isRunning || length >= MAX_RARE_LENGTH}
              onClick={() => extendBatch(10_000)}
              className="rounded-xl border border-slate-700 bg-[#111726] px-3.5 py-2.5 text-sm font-medium text-[#F4F1EA] hover:border-slate-500 transition-colors whitespace-nowrap min-h-[44px] disabled:opacity-45 tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              +۱۰٬۰۰۰
            </button>

            {length > 0 && (
              <button
                type="button"
                onClick={() =>
                  setSceneState({ pattern, customInput, guess, length: 0, isRunning: false })
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0A0E17] px-3 py-2 text-xs font-medium text-[#939CAD] hover:border-slate-600 hover:text-[#F4F1EA] transition-colors whitespace-nowrap min-h-[44px] sm:mr-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>صفر کردن</span>
              </button>
            )}
          </div>

          <p className="text-xs text-[#939CAD] border-t border-slate-800/70 pt-3 leading-relaxed">
            این یک شبیه‌سازیِ متناهی و قطعی روی مرورگر است (بذر <span className="type-mono-num text-[#C7CDD8]">{experiment.seed}</span>) که تصادفِ یکنواخت را تقلید می‌کند؛ اما هیچ اجرایِ متناهی‌ای نمی‌تواند بی‌نهایت را ثابت کند.
          </p>
        </section>
      </ProgressiveReveal>

      <ProgressiveReveal show={found || length >= 10_000} reducedMotion={reducedMotion}>
        <DiscoveryHighlight
          tone={found ? 'correct' : 'discovery'}
          title={
            found
              ? `بعد از ${formatFaNumber(inspection.firstPosition1Based!)} رقم پیدا شد — اما همیشه زود نمی‌آید`
              : `حتی پس از ${formatFaNumber(length)} رقم هنوز خبری نیست`
          }
        >
          <p>
            {found
              ? `الگوهای عجیب یا معنادار مثل `
              : `این دقیقاً واقعیتِ دنیای متناهی است: الگوی `}
            <span className="type-mono-num text-amber-300 font-semibold">{pattern}</span>{' '}
            {found
              ? `هیچ دشمنی‌ای با تصادف ندارند؛ فقط بسته به طولشان معمولاً فضای جستجوی بسیار بزرگ‌تری می‌طلبند. با این حال هرچقدر هم جلو برویم، صفحه نمایشِ ما بالاخره یک‌جا تمام می‌شود.`
              : `نه غیرممکن است و نه جادویی — فقط در این برشِ متناهی هنوز فرصتش نرسیده. برای تغییر کردنِ قاعده بازی، باید خودِ «بی‌نهایت» را دقیق بشناسیم.`}
          </p>
        </DiscoveryHighlight>
      </ProgressiveReveal>

      <SceneContinue
        label={sceneMeta.continueLabel ?? 'پس بی‌نهایت واقعاً به چه معناست؟'}
        variant={found || length >= 5000 ? 'primary' : 'subtle'}
        promptText={
          <span>
            حالا وقت آن است سه مفهوم را که خیلی‌ها با هم اشتباه می‌گیرند، کنار هم بگذاریم.
          </span>
        }
        onContinue={() => {
          setSceneState({ pattern, customInput, guess, length, isRunning: false });
          markCompleted();
          goNext();
        }}
      />
    </article>
  );
};

export default Ch4StreamRareScene;
