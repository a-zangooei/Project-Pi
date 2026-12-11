import React, { useMemo, useRef } from 'react';
import { Check, Hourglass, RefreshCw } from 'lucide-react';
import type { SceneComponentProps } from '../../../experience/types';
import { STORY_BEAT } from '../../../experience/storyFlow';
import {
  comparePatternsOnStream,
  formatStreamNameWithRun,
  generateDeterministicDigitStreamPrefix,
  MAX_DECIMAL_WAIT_SCAN_LENGTH,
  sanitizeStreamPattern,
} from '../../../lib/infinityLab';
import { formatFaNumber } from '../../../lib/persianFormat';
import {
  CenteredDigitRibbon,
  ExperimentBox,
  StoryScene,
  type ChoiceOption,
} from '../../stage';

type SymmetryGuess = 'equal-length-equal-chance' | 'repeating-harder' | 'only-messy';

interface Ch4AllPatternsState {
  selectedPattern: string;
  customPattern: string;
  guess: SymmetryGuess | null;
  length: number;
  runNumber: number;
  beat: number;
}

const SHOWCASE_PATTERNS = ['111', '123', '987', '0000'] as const;
const STEP_LENGTHS = [1_000, 10_000, 50_000, MAX_DECIMAL_WAIT_SCAN_LENGTH] as const;
const BASE_STREAM = 'ch4-hidden-all-patterns-v1';

const GUESS_OPTIONS: readonly ChoiceOption<SymmetryGuess>[] = [
  { id: 'equal-length-equal-chance', label: 'هم‌طول‌ها در هر جایگاه دقیقاً هم‌شانس‌اند' },
  { id: 'repeating-harder', label: 'الگوی تکراری مثل 111 یا 0000 استثناست و کمتر می‌آید' },
  { id: 'only-messy', label: 'فقط ترکیب‌های شلوغ مثل 491 به‌راحتی ظاهر می‌شوند' },
];

const Ch4HiddenAllPatternsScene: React.FC<SceneComponentProps<Ch4AllPatternsState>> = ({
  sceneMeta,
  experiment,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
  reducedMotion,
}) => {
  const selectedPattern = sceneState?.selectedPattern ?? '111';
  const customPattern = sceneState?.customPattern ?? '';
  const guess = sceneState?.guess ?? null;
  const length = Math.max(
    1000,
    Math.min(MAX_DECIMAL_WAIT_SCAN_LENGTH, sceneState?.length ?? 10_000)
  );
  const runNumber = sceneState?.runNumber ?? 1;
  const beat = sceneState?.beat ?? STORY_BEAT.PREDICT;

  const streamKey = formatStreamNameWithRun(BASE_STREAM, runNumber);
  const cacheRef = useRef<{ cacheKey: string; digits: string }>({
    cacheKey: `${experiment.seed}:${streamKey}`,
    digits: '',
  });

  const digits = useMemo(() => {
    const key = `${experiment.seed}:${streamKey}`;
    const existing = cacheRef.current.cacheKey === key ? cacheRef.current.digits : '';
    const next = generateDeterministicDigitStreamPrefix({
      seed: experiment.seed,
      streamName: streamKey,
      length,
      existingPrefix: existing,
    });
    cacheRef.current = { cacheKey: key, digits: next };
    return next;
  }, [experiment.seed, streamKey, length]);

  const patternList = useMemo(() => {
    const cleaned = sanitizeStreamPattern(customPattern, 6);
    if (cleaned && !(SHOWCASE_PATTERNS as readonly string[]).includes(cleaned)) {
      return [...SHOWCASE_PATTERNS, cleaned];
    }
    return [...SHOWCASE_PATTERNS];
  }, [customPattern]);

  const rows = useMemo(
    () => comparePatternsOnStream(digits, patternList),
    [digits, patternList]
  );

  const activeRow = rows.find((r) => r.pattern === selectedPattern) ?? rows[0];

  const update = (patch: Partial<Ch4AllPatternsState>) => {
    markCompleted();
    setSceneState({
      selectedPattern,
      customPattern,
      guess: guess ?? 'equal-length-equal-chance',
      length,
      runNumber,
      beat: Math.max(beat, STORY_BEAT.DISCOVERY),
      ...patch,
    });
  };

  const visual = (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#939CAD]">
        <span>
          اجرای شمارهٔ{' '}
          <strong className="tabular-nums text-[#F4F1EA]">{formatFaNumber(runNumber)}</strong>
        </span>
        <span>
          طول دنباله بررسی‌شده:{' '}
          <strong className="tabular-nums text-[#F4F1EA]">{formatFaNumber(length)} رقم</strong>
        </span>
      </div>

      {/* Selectable pattern cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {rows.map((row) => {
          const isSelected = activeRow?.pattern === row.pattern;
          return (
            <button
              key={row.pattern}
              type="button"
              aria-pressed={isSelected}
              data-testid={`ch4-pattern-card-${row.pattern}`}
              onClick={() => update({ selectedPattern: row.pattern })}
              className={`rounded-xl border px-3.5 py-3 text-right transition-colors space-y-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                isSelected
                  ? 'border-sky-400 bg-sky-500/12'
                  : 'border-slate-800 bg-[#070A12] hover:border-slate-600'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span dir="ltr" className="font-mono text-base font-bold text-amber-300">
                  {row.pattern}
                </span>
                <span className="text-[11px] text-[#939CAD] tabular-nums">
                  {formatFaNumber(row.patternLength)} رقم · ۱ در{' '}
                  {formatFaNumber(row.perPositionChanceDenom)}
                </span>
              </div>

              {row.found && row.firstPosition1Based !== null ? (
                <p className="inline-flex items-center gap-1.5 text-xs text-emerald-300 font-medium tabular-nums">
                  <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    اولین مشاهده: جایگاه {formatFaNumber(row.firstPosition1Based)} (
                    {formatFaNumber(row.totalMatches)} بار)
                  </span>
                </p>
              ) : (
                <p className="inline-flex items-center gap-1.5 text-xs text-rose-300">
                  <Hourglass className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>در همین محدوده بررسی‌شده پیدا نشد</span>
                </p>
              )}
            </button>
          );
        })}
      </div>

      {/* Focused digit ribbon for selected pattern */}
      {activeRow && (
        <div className="space-y-1.5">
          <p className="text-xs text-[#939CAD]">
            نمایش الگو روی دنباله برای{' '}
            <span dir="ltr" className="font-mono font-semibold text-amber-300">
              {activeRow.pattern}
            </span>
            :
          </p>
          <CenteredDigitRibbon
            digits={digits}
            highlightStart={activeRow.found ? activeRow.firstMatchIndex : null}
            highlightLength={activeRow.patternLength}
            cursorIndex={!activeRow.found && digits.length > 0 ? digits.length - 1 : null}
            reducedMotion={reducedMotion}
            testId="ch4-all-patterns-ribbon"
          />
        </div>
      )}
    </div>
  );

  const controls = (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {STEP_LENGTHS.map((targetLen) => {
          const active = length === targetLen;
          return (
            <button
              key={targetLen}
              type="button"
              aria-pressed={active}
              onClick={() => update({ length: targetLen })}
              className={`rounded-xl border px-3.5 py-2 text-xs sm:text-sm tabular-nums transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                active
                  ? 'border-sky-400 bg-sky-500/18 text-[#F4F1EA] font-semibold'
                  : 'border-slate-700 bg-[#070A12] text-[#C7CDD8] hover:border-slate-500 hover:text-[#F4F1EA]'
              }`}
            >
              {formatFaNumber(targetLen)} رقم
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => update({ runNumber: runNumber + 1 })}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#070A12] px-3.5 py-2.5 text-xs sm:text-sm font-medium text-[#C7CDD8] hover:border-amber-400/60 hover:text-[#F4F1EA] transition-colors min-h-[44px]"
        >
          <RefreshCw className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
          <span>اجرای تازه</span>
        </button>
      </div>

      <label className="inline-flex flex-wrap items-center gap-2 text-xs text-[#939CAD]">
        <span>افزودن الگوی دلخواه خودت (تا ۶ رقم):</span>
        <input
          type="text"
          inputMode="numeric"
          maxLength={6}
          dir="ltr"
          value={customPattern}
          onChange={(e) => {
            const cleaned = sanitizeStreamPattern(e.target.value, 6);
            update({
              customPattern: cleaned,
              selectedPattern: cleaned || selectedPattern,
            });
          }}
          placeholder="مثلاً 1415"
          aria-label="الگوی دلخواه برای مقایسه با الگوهای دیگر"
          className="w-28 rounded-lg border border-slate-700 bg-[#070A12] px-3 py-2 text-center font-mono text-sm text-[#F4F1EA] min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        />
      </label>
    </div>
  );

  return (
    <StoryScene
      eyebrow="فصل ۴ · برابریِ ترکیب‌ها"
      question="همه الگوها چطور؟"
      lead="چند الگوی معروف مثل 111، 123، 987 و 0000 را در یک دنباله تصادفی امتحان کنیم. آیا تصادف بین الگوی «مرتب» و «شلوغ» فرقی می‌گذارد؟"
      beat={beat}
      onBeatChange={(nextBeat) =>
        setSceneState((prev) => ({
          selectedPattern: prev?.selectedPattern ?? '111',
          customPattern: prev?.customPattern ?? '',
          guess: prev?.guess ?? null,
          length: prev?.length ?? 10_000,
          runNumber: prev?.runNumber ?? 1,
          beat: nextBeat,
        }))
      }
      prediction={{
        heading: 'بین 111، 123 و 987 در یک دنبالهٔ تصادفیِ یکنواخت چه تفاوتی وجود دارد؟',
        options: GUESS_OPTIONS,
        selectedId: guess,
        advanceOnSelect: false,
        onSelect: (picked) =>
          setSceneState({
            selectedPattern,
            customPattern,
            guess: picked,
            length,
            runNumber,
            beat: Math.max(beat, STORY_BEAT.EXPERIMENT),
          }),
        columns: 3,
      }}
      experimentHeading={null}
      experiment={
        <ExperimentBox
          goal="آزمایش چند الگوی متفاوت روی یک دنباله تصادفی واحد"
          prompt="روی هر کارت کلیک کن تا محل اولین مشاهده‌اش را روی نوار ارقام ببینی."
          visual={visual}
          controls={controls}
          result={
            activeRow?.found && activeRow.firstPosition1Based !== null ? (
              <span>
                الگوی{' '}
                <span dir="ltr" className="font-mono font-bold text-amber-300">
                  {activeRow.pattern}
                </span>{' '}
                در جایگاه{' '}
                <strong className="text-emerald-300 tabular-nums">
                  {formatFaNumber(activeRow.firstPosition1Based)}
                </strong>{' '}
                پیدا شد (با شانس پایهٔ ۱ در{' '}
                <span className="tabular-nums">
                  {formatFaNumber(activeRow.perPositionChanceDenom)}
                </span>{' '}
                در هر موقعیتِ تکی).
              </span>
            ) : (
              <span>
                الگوی{' '}
                <span dir="ltr" className="font-mono font-bold text-amber-300">
                  {activeRow?.pattern}
                </span>{' '}
                تا {formatFaNumber(length)} رقم هنوز دیده نشده — مقیاس را بزرگ‌تر کن یا اجرای تازه
                بزن.
              </span>
            )
          }
          resultTone={activeRow?.found ? 'correct' : 'active'}
          deepDiveLabel="بیشتر بدانیم"
          deepDive={
            <p>
              چون در مدل تصادفی مستقلِ <span dir="ltr" className="font-mono">0–9</span> هر رقم
              بدون هیچ حافظه‌ای انتخاب می‌شود، احتمال آمدنِ{' '}
              <span dir="ltr" className="font-mono">111</span>،{' '}
              <span dir="ltr" className="font-mono">123</span> و{' '}
              <span dir="ltr" className="font-mono">987</span> در یک جایگاه ثابت کاملاً یکسان (۱ از
              ۱٬۰۰۰) است. <span dir="ltr" className="font-mono">0000</span> فقط چون ۴ رقمی است (۱
              از ۱۰٬۰۰۰) کمی دیرتر سر و کله‌اش پیدا می‌شود — نه به دلیل اینکه «همهٔ ارقامش صفر است».
              (البته اگر هم‌پوشانی را بشماریم، فاصلهٔ تکرار دوباره‌شان می‌تواند کمی فرق داشته باشد،
              اما شانسِ تک‌جایگاهشان دقیقاً برابر است.)
            </p>
          }
        />
      }
      result={null}
      discoveryTitle="برای تصادف، شکل ظاهریِ الگو مهم نیست"
      discoveryTone="discovery"
      discovery={
        <p>
          فرقی نمی‌کند الگویت <span dir="ltr" className="font-mono text-[#F4F1EA]">111</span> باشد،{' '}
          <span dir="ltr" className="font-mono text-[#F4F1EA]">123</span> یا{' '}
          <span dir="ltr" className="font-mono text-[#F4F1EA]">987</span> یا{' '}
          <span dir="ltr" className="font-mono text-[#F4F1EA]">0000</span>: در یک دنباله تصادفیِ
          یکنواخت، <strong>هر الگوی محدودِ مشخص</strong> می‌تواند رخ دهد و ظاهرِ منظم یا عجیب مانعِ
          ظهور آن نمی‌شود.
        </p>
      }
      onContinue={() => {
        markCompleted();
        goNext();
      }}
      continueLabel={sceneMeta.continueLabel ?? 'راز دنباله بی‌نهایت تصادفی'}
      reducedMotion={reducedMotion}
      testId="scene-ch4-hidden-all-patterns"
    />
  );
};

export default Ch4HiddenAllPatternsScene;
