import React, { useState } from 'react';
import { Check, Search, X } from 'lucide-react';
import type { SceneComponentProps } from '../../../experience/types';
import { STORY_BEAT } from '../../../experience/storyFlow';
import {
  buildMatchMask,
  inspectPeriodicInfinitePattern,
  type PeriodicPatternInspection,
} from '../../../lib/infinityFoundations';
import { formatFaNumber } from '../../../lib/persianFormat';
import { ExperimentBox, StoryScene } from '../../stage';

interface Ch1CompareState {
  activeQuery: string;
  triedPresent: boolean;
  triedMissingEverywhere: boolean;
  beat: number;
}

const VISIBLE_DIGITS = 28;
const PRESENT_PRESETS = ['111', '101', '10'] as const;
const ABSENT_PRESETS = ['00', '110', '2'] as const;

interface SequenceTrackCardProps {
  title: string;
  subtitle: string;
  inspection: PeriodicPatternInspection | null;
  fallbackDigits: string;
  reducedMotion: boolean;
  testId: string;
}

const SequenceTrackCard: React.FC<SequenceTrackCardProps> = ({
  title,
  subtitle,
  inspection,
  fallbackDigits,
  reducedMotion,
  testId,
}) => {
  const sequence = inspection?.visibleSlice ?? fallbackDigits;
  const hasValidQuery = Boolean(inspection?.isValid && inspection.query.length > 0);
  const mask = hasValidQuery && inspection
    ? buildMatchMask(sequence, inspection.matchIndicesInVisible, inspection.query.length)
    : null;
  const exists = Boolean(inspection?.existsInInfiniteRule);

  return (
    <div
      data-testid={testId}
      className={`rounded-xl border p-4 space-y-3 bg-[#0B101D] transition-colors ${
        !hasValidQuery
          ? 'border-slate-800/90'
          : exists
          ? 'border-emerald-400/50'
          : 'border-rose-400/45'
      }`}
    >
      <div className="flex items-baseline justify-between gap-2">
        <h4 className="text-sm font-semibold text-[#F4F1EA]">{title}</h4>
        <span className="text-xs text-[#939CAD]">{subtitle}</span>
      </div>

      <div
        dir="ltr"
        aria-label={`${title}: ${sequence}`}
        className="flex flex-wrap items-center gap-1 rounded-lg bg-[#070A12] border border-slate-800/80 p-2.5 font-mono text-sm sm:text-base tabular-nums select-none"
      >
        {sequence.split('').map((digit, index) => {
          const hit = mask ? mask[index] : false;
          return (
            <span
              key={index}
              className={`inline-flex h-7 w-6 items-center justify-center rounded transition-colors ${
                hit
                  ? `bg-amber-400 text-slate-950 font-bold ${
                      reducedMotion ? '' : 'duration-200'
                    }`
                  : digit === '1'
                  ? 'bg-slate-900/90 text-[#F4F1EA]'
                  : 'bg-slate-900/45 text-sky-300'
              }`}
            >
              {digit}
            </span>
          );
        })}
        <span className="text-slate-500 font-semibold px-1" aria-hidden="true">
          ...
        </span>
      </div>

      {hasValidQuery && inspection ? (
        <div
          role="status"
          aria-live="polite"
          className={`flex items-start gap-2 text-xs sm:text-sm leading-relaxed ${
            exists ? 'text-emerald-300' : 'text-rose-300'
          }`}
        >
          {exists ? (
            <Check className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
          ) : (
            <X className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
          )}
          <div className="space-y-0.5 min-w-0">
            <p className="font-medium">
              {exists ? (
                <>
                  پیدا شد — فقط در همین ابتدا{' '}
                  <span className="tabular-nums">
                    {formatFaNumber(inspection.matchIndicesInVisible.length)}
                  </span>{' '}
                  بار
                </>
              ) : (
                'در این دنباله پیدا نمی‌شود — حتی تا بی‌نهایت'
              )}
            </p>
            <p className="text-xs text-[#C7CDD8]">{inspection.ruleReasonFa}</p>
          </div>
        </div>
      ) : (
        <p className="text-xs text-[#939CAD]">آمادهٔ جست‌وجو؛ یک الگو انتخاب کن یا بنویس.</p>
      )}
    </div>
  );
};

const Ch1ComparePatternsScene: React.FC<SceneComponentProps<Ch1CompareState>> = ({
  sceneMeta,
  sceneState,
  setSceneState,
  resetSceneState,
  markCompleted,
  goNext,
  reducedMotion,
}) => {
  const activeQuery = sceneState?.activeQuery ?? '';
  const triedPresent = sceneState?.triedPresent ?? false;
  const triedMissingEverywhere = sceneState?.triedMissingEverywhere ?? false;
  const beat = sceneState?.beat ?? STORY_BEAT.EXPERIMENT;

  const [draft, setDraft] = useState(activeQuery);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const onesInspection = activeQuery
    ? inspectPeriodicInfinitePattern('all-ones', activeQuery, VISIBLE_DIGITS, 10)
    : null;
  const altInspection = activeQuery
    ? inspectPeriodicInfinitePattern('alternating-10', activeQuery, VISIBLE_DIGITS, 10)
    : null;

  const runSearch = (raw: string) => {
    const onesCheck = inspectPeriodicInfinitePattern('all-ones', raw, VISIBLE_DIGITS, 10);
    if (!onesCheck.isValid) {
      setErrorMsg(onesCheck.validationError ?? 'فقط رقم‌های ۰ تا ۹ بنویس.');
      return;
    }
    const altCheck = inspectPeriodicInfinitePattern('alternating-10', raw, VISIBLE_DIGITS, 10);
    setErrorMsg(null);
    setDraft(onesCheck.query);

    const foundSomewhere = onesCheck.existsInInfiniteRule || altCheck.existsInInfiniteRule;
    const missingInBoth = !onesCheck.existsInInfiniteRule && !altCheck.existsInInfiniteRule;

    const nextTriedPresent = triedPresent || foundSomewhere;
    const nextTriedMissing = triedMissingEverywhere || missingInBoth;
    const unlockedDiscovery = nextTriedPresent && nextTriedMissing;

    setSceneState({
      activeQuery: onesCheck.query,
      triedPresent: nextTriedPresent,
      triedMissingEverywhere: nextTriedMissing,
      beat: unlockedDiscovery ? STORY_BEAT.DISCOVERY : beat,
    });

    if (unlockedDiscovery) {
      markCompleted();
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    runSearch(draft);
  };

  const handleReset = () => {
    setDraft('');
    setErrorMsg(null);
    resetSceneState();
  };

  let statusMessage: React.ReactNode =
    'اول یک الگوی ساده مثل «111» یا «101» را امتحان کن تا ببینی در کدام دنباله روشن می‌شود.';
  let statusTone: 'neutral' | 'active' | 'correct' | 'caution' = 'neutral';

  if (onesInspection?.isValid && altInspection?.isValid) {
    if (triedPresent && triedMissingEverywhere) {
      statusMessage = (
        <span>
          عالی! هم الگویی دیدی که در یکی از دنباله‌ها تکرار می‌شود و هم الگویی که در{' '}
          <strong className="text-[#F4F1EA]">هیچ‌کدام</strong> جا ندارد.
        </span>
      );
      statusTone = 'correct';
    } else if (onesInspection.existsInInfiniteRule || altInspection.existsInInfiniteRule) {
      statusMessage = (
        <span>
          الگوی <span dir="ltr" className="font-mono text-amber-300">{onesInspection.query}</span>{' '}
          بررسی شد. حالا یک الگویی مثل{' '}
          <span dir="ltr" className="font-mono text-rose-300">00</span> یا{' '}
          <span dir="ltr" className="font-mono text-rose-300">2</span> را هم امتحان کن که شاید اصلاً
          نباشد.
        </span>
      );
      statusTone = 'active';
    } else {
      statusMessage = (
        <span>
          الگوی <span dir="ltr" className="font-mono text-rose-300">{onesInspection.query}</span>{' '}
          در هیچ‌کدام وجود ندارد! حالا یک الگوی ساده مثل{' '}
          <span dir="ltr" className="font-mono text-amber-300">111</span> یا{' '}
          <span dir="ltr" className="font-mono text-amber-300">101</span> را هم امتحان کن.
        </span>
      );
      statusTone = 'caution';
    }
  }

  const visual = (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <SequenceTrackCard
        title="دنبالهٔ اول (فقط یک)"
        subtitle="همیشه 1"
        inspection={onesInspection}
        fallbackDigits={'1'.repeat(VISIBLE_DIGITS)}
        reducedMotion={reducedMotion}
        testId="ch1-track-ones"
      />
      <SequenceTrackCard
        title="دنبالهٔ دوم (یکی‌درمیان)"
        subtitle="1 و 0 متناوب"
        inspection={altInspection}
        fallbackDigits={'10'.repeat(VISIBLE_DIGITS / 2)}
        reducedMotion={reducedMotion}
        testId="ch1-track-alternating"
      />
    </div>
  );

  const controls = (
    <div className="space-y-3.5">
      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5" noValidate>
        <label htmlFor="ch1-pattern-input" className="sr-only">
          الگوی عددی برای جست‌وجو در هر دو دنباله
        </label>
        <input
          id="ch1-pattern-input"
          type="text"
          inputMode="numeric"
          dir="ltr"
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            if (errorMsg) setErrorMsg(null);
          }}
          placeholder="مثلاً 101 یا 00"
          className="flex-1 rounded-xl border border-slate-700 bg-[#070A12] px-4 py-2.5 font-mono text-base text-[#F4F1EA] placeholder:text-slate-500 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-300 transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          <Search className="h-4 w-4" aria-hidden="true" />
          <span>بگرد</span>
        </button>
      </form>

      {errorMsg && (
        <p role="alert" className="text-xs text-rose-300">
          {errorMsg}
        </p>
      )}

      <div className="space-y-2">
        <p className="text-xs text-[#939CAD]">یا یکی از این نمونه‌ها را لمس کن:</p>
        <div className="flex flex-wrap gap-2">
          {[...PRESENT_PRESETS, ...ABSENT_PRESETS].map((preset) => {
            const isSelected = activeQuery === preset;
            return (
              <button
                key={preset}
                type="button"
                dir="ltr"
                aria-pressed={isSelected}
                onClick={() => runSearch(preset)}
                className={`rounded-lg border px-3.5 py-2 font-mono text-sm tabular-nums transition-colors min-h-[44px] min-w-[56px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  isSelected
                    ? 'border-amber-400 bg-amber-400/18 text-amber-200 font-semibold'
                    : 'border-slate-700/90 bg-[#070A12] text-[#C7CDD8] hover:border-slate-500 hover:text-[#F4F1EA]'
                }`}
              >
                {preset}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <StoryScene
      eyebrow="فصل ۱ · جست‌وجو در دو دنبالهٔ بی‌پایان"
      question="آیا همهٔ الگوها وجود دارند؟"
      lead="هر دو دنباله تا بی‌نهایت ادامه دارند. هم یک الگوی ساده مثل 111 یا 101 را بگرد، هم الگویی که فکر می‌کنی پیدا نمی‌شود."
      beat={beat}
      onBeatChange={(nextBeat) =>
        setSceneState((prev) => ({
          activeQuery: prev?.activeQuery ?? '',
          triedPresent: prev?.triedPresent ?? false,
          triedMissingEverywhere: prev?.triedMissingEverywhere ?? false,
          beat: nextBeat,
        }))
      }
      experimentHeading={null}
      experiment={
        <ExperimentBox
          goal="دو دنباله را هم‌زمان بگرد"
          prompt="می‌توانی با کیبورد فارسی یا انگلیسی هم هر عددی دوست داری بنویسی."
          visual={visual}
          controls={controls}
          result={statusMessage}
          resultTone={statusTone}
          onReset={activeQuery ? handleReset : undefined}
          resetLabel="پاک کردن"
        />
      }
      result={null}
      discoveryTitle="یک کشف مهم"
      discoveryTone="discovery"
      discovery={
        <p>
          دیدی؟ اینجا دلیلِ پیدا نشدنِ «00» یا «2» این نبود که کم گشته‌ایم؛ قانونِ هر دنباله اصلاً
          اجازهٔ ساخته شدنِ آن‌ها را نمی‌دهد — حتی اگر تا ابد ادامه بدهیم.
        </p>
      }
      onContinue={() => {
        markCompleted();
        goNext();
      }}
      continueLabel={sceneMeta.continueLabel ?? 'ببینیم فرقشان چیست'}
      reducedMotion={reducedMotion}
      testId="scene-ch1-compare-patterns"
    />
  );
};

export default Ch1ComparePatternsScene;
