import React, { useState } from 'react';
import { Dices } from 'lucide-react';
import type { SceneComponentProps } from '../../../experience/types';
import { STORY_BEAT } from '../../../experience/storyFlow';
import {
  clampDieRollCount,
  exactAtLeastOneSixProbability,
  formatHonestFiniteHitPercentFa,
  MAX_CUSTOM_DIE_ROLLS,
  rollFairDieSequence,
} from '../../../lib/infinityFoundations';
import { formatFaNumber } from '../../../lib/persianFormat';
import { normalizeDigitInput } from '../../../lib/piSearch';
import { ExperimentBox, StoryScene, type ChoiceOption } from '../../stage';
import { DieFaceSvg } from './DieFaceSvg';

type DicePrediction = 'always-soon' | 'higher-chance' | 'never-guaranteed';

interface Ch2DiceState {
  prediction: DicePrediction | null;
  counts: [number, number, number, number, number, number];
  totalRolls: number;
  lastFace: number;
  recentRolls: number[];
  firstSixRoll: number | null;
  runNumber: number;
  beat: number;
}

const EMPTY_COUNTS: [number, number, number, number, number, number] = [0, 0, 0, 0, 0, 0];
const QUICK_ROLLS = [1, 10, 100] as const;
const RECENT_STRIP_LIMIT = 30;

const PREDICTION_OPTIONS: readonly ChoiceOption<DicePrediction>[] = [
  {
    id: 'always-soon',
    label: 'آره، بعد از چند پرتاب حتماً می‌آید',
  },
  {
    id: 'higher-chance',
    label: 'شانسش خیلی بالا می‌رود، اما تضمینی نیست',
  },
  {
    id: 'never-guaranteed',
    label: 'تعداد پرتاب فرقی در شانس دیدن ۶ ندارد',
  },
];

const Ch2DiceRollsScene: React.FC<SceneComponentProps<Ch2DiceState>> = ({
  sceneMeta,
  experiment,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
  reducedMotion,
}) => {
  const prediction = sceneState?.prediction ?? null;
  const counts = sceneState?.counts ?? EMPTY_COUNTS;
  const totalRolls = sceneState?.totalRolls ?? 0;
  const lastFace = sceneState?.lastFace ?? 6;
  const recentRolls = sceneState?.recentRolls ?? [];
  const firstSixRoll = sceneState?.firstSixRoll ?? null;
  const runNumber = sceneState?.runNumber ?? 0;
  const beat = sceneState?.beat ?? STORY_BEAT.PREDICT;

  const [customInput, setCustomInput] = useState('25');
  const [customError, setCustomError] = useState<string | null>(null);

  const sixCount = counts[5];
  const maxFaceCount = Math.max(1, ...counts);
  const exactHitChance = exactAtLeastOneSixProbability(totalRolls);

  const performRoll = (count: number) => {
    const safeCount = clampDieRollCount(count);
    const nextRun = runNumber + 1;
    const batch = rollFairDieSequence({
      seed: experiment.seed,
      count: safeCount,
      runNumber: nextRun,
    });

    const nextCounts: [number, number, number, number, number, number] = [
      counts[0] + batch.counts[0],
      counts[1] + batch.counts[1],
      counts[2] + batch.counts[2],
      counts[3] + batch.counts[3],
      counts[4] + batch.counts[4],
      counts[5] + batch.counts[5],
    ];

    const combinedRecent = [...recentRolls, ...batch.rolls].slice(-RECENT_STRIP_LIMIT);
    const nextFirstSix =
      firstSixRoll !== null
        ? firstSixRoll
        : batch.firstSixRoll1Based !== null
        ? totalRolls + batch.firstSixRoll1Based
        : null;

    setSceneState({
      prediction,
      counts: nextCounts,
      totalRolls: totalRolls + safeCount,
      lastFace: batch.rolls[batch.rolls.length - 1] ?? lastFace,
      recentRolls: combinedRecent,
      firstSixRoll: nextFirstSix,
      runNumber: nextRun,
      beat: Math.max(beat, STORY_BEAT.DISCOVERY),
    });
    markCompleted();
  };

  const handleCustomSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const normalized = normalizeDigitInput(customInput);
    if (!normalized || !/^[0-9]+$/.test(normalized)) {
      setCustomError('یک عدد درست بین ۱ تا ۵۰۰ بنویس.');
      return;
    }
    const parsed = Number(normalized);
    if (parsed < 1 || parsed > MAX_CUSTOM_DIE_ROLLS) {
      setCustomError(`تعداد دلخواه باید بین ۱ تا ${formatFaNumber(MAX_CUSTOM_DIE_ROLLS)} باشد.`);
      return;
    }
    setCustomError(null);
    setCustomInput(String(parsed));
    performRoll(parsed);
  };

  const handleClearRolls = () => {
    setCustomError(null);
    setSceneState({
      prediction,
      counts: EMPTY_COUNTS,
      totalRolls: 0,
      lastFace: 6,
      recentRolls: [],
      firstSixRoll: null,
      runNumber: 0,
      beat: Math.max(beat, STORY_BEAT.EXPERIMENT),
    });
  };

  const visual = (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center rounded-xl border border-slate-800/85 bg-[#070A12] p-4 sm:p-5">
        <div className="md:col-span-4 flex flex-col items-center justify-center gap-3 text-center">
          <div className={totalRolls === 0 ? 'opacity-80' : ''}>
            <DieFaceSvg
              value={lastFace}
              highlightSix
              size="lg"
              reducedMotion={reducedMotion}
            />
          </div>
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-[#F4F1EA] tabular-nums">
              {totalRolls === 0 ? 'آمادهٔ پرتاب' : `آخرین پرتاب: ${formatFaNumber(lastFace)}`}
            </p>
            <p className="text-xs text-[#939CAD] tabular-nums">
              مجموع: {formatFaNumber(totalRolls)} پرتاب · تعداد ۶:{' '}
              <span className="text-amber-300 font-semibold">{formatFaNumber(sixCount)}</span>
            </p>
          </div>
        </div>

        <div className="md:col-span-8 space-y-2" aria-label="شمارش آمدن هر وجه تاس از ۱ تا ۶">
          {[1, 2, 3, 4, 5, 6].map((face) => {
            const count = counts[face - 1];
            const widthPct = totalRolls === 0 ? 0 : (count / maxFaceCount) * 100;
            const isSix = face === 6;
            return (
              <div key={face} className="grid grid-cols-12 items-center gap-2 text-xs sm:text-sm">
                <span
                  className={`col-span-2 font-mono tabular-nums font-semibold ${
                    isSix ? 'text-amber-300' : 'text-[#C7CDD8]'
                  }`}
                >
                  وجه {formatFaNumber(face)}
                </span>
                <div className="col-span-8 h-3 rounded-full bg-slate-900 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      isSix ? 'bg-amber-400' : 'bg-sky-400/75'
                    } ${reducedMotion ? '' : 'transition-all duration-300'}`}
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
                <span
                  className={`col-span-2 text-left font-mono tabular-nums ${
                    isSix ? 'text-amber-300 font-semibold' : 'text-[#939CAD]'
                  }`}
                >
                  {formatFaNumber(count)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {recentRolls.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs text-[#939CAD]">
            {totalRolls > RECENT_STRIP_LIMIT
              ? `${formatFaNumber(RECENT_STRIP_LIMIT)} پرتابِ آخر:`
              : 'نتیجهٔ پرتاب‌ها:'}
          </p>
          <div
            dir="ltr"
            data-testid="ch2-dice-strip"
            className="flex flex-wrap gap-1.5 rounded-xl border border-slate-800/70 bg-[#0B101D] p-2.5 font-mono text-xs sm:text-sm tabular-nums"
          >
            {recentRolls.map((roll, idx) => (
              <span
                key={`${runNumber}-${idx}`}
                className={`inline-flex h-7 w-7 items-center justify-center rounded-md border ${
                  roll === 6
                    ? 'border-amber-400 bg-amber-400 text-slate-950 font-bold'
                    : 'border-slate-800 bg-[#070A12] text-[#C7CDD8]'
                }`}
              >
                {roll}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const controls = (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2.5">
        {QUICK_ROLLS.map((amount) => (
          <button
            key={amount}
            type="button"
            onClick={() => performRoll(amount)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-sky-400/45 bg-sky-500/12 px-4 py-2.5 text-sm font-medium text-[#F4F1EA] hover:border-sky-300 hover:bg-sky-500/22 transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <Dices className="h-4 w-4 text-sky-300" aria-hidden="true" />
            <span>{formatFaNumber(amount)} بار</span>
          </button>
        ))}
      </div>

      <form onSubmit={handleCustomSubmit} className="flex flex-wrap items-center gap-2.5" noValidate>
        <label htmlFor="ch2-custom-dice-input" className="text-xs sm:text-sm text-[#C7CDD8]">
          تعداد دلخواه (۱ تا ۵۰۰):
        </label>
        <input
          id="ch2-custom-dice-input"
          type="text"
          inputMode="numeric"
          dir="ltr"
          value={customInput}
          onChange={(e) => {
            setCustomInput(e.target.value);
            if (customError) setCustomError(null);
          }}
          className="w-24 rounded-xl border border-slate-700 bg-[#070A12] px-3 py-2 text-center font-mono text-sm text-[#F4F1EA] tabular-nums min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        />
        <button
          type="submit"
          className="rounded-xl border border-slate-700 bg-[#0B101D] px-4 py-2.5 text-sm font-medium text-[#F4F1EA] hover:border-slate-500 transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          پرتاب دلخواه
        </button>
      </form>

      {customError && (
        <p role="alert" className="text-xs text-rose-300">
          {customError}
        </p>
      )}
    </div>
  );

  const readout =
    totalRolls === 0 ? (
      'برای شروع، تاس را ۱ بار، ۱۰ بار، ۱۰۰ بار یا به تعداد دلخواه بینداز.'
    ) : sixCount > 0 ? (
      <span>
        در <strong className="text-[#F4F1EA]">{formatFaNumber(totalRolls)}</strong> پرتاب، عدد{' '}
        <strong className="text-amber-300">۶</strong> جمعاً{' '}
        <strong className="text-amber-300">{formatFaNumber(sixCount)}</strong> بار آمد (اولین بار در
        پرتابِ <span className="tabular-nums">{formatFaNumber(firstSixRoll ?? 1)}</span>).
      </span>
    ) : (
      <span>
        در <strong className="text-[#F4F1EA]">{formatFaNumber(totalRolls)}</strong> پرتاب هنوز عدد{' '}
        <strong className="text-amber-300">۶</strong> نیامده — غیرممکن نیست، فقط در این تلاشِ محدود
        رخ نداده است. دوباره امتحان کن!
      </span>
    );

  return (
    <StoryScene
      eyebrow="فصل ۲ · انداختن تاس"
      question="اگر تاس را بارها بیندازیم، بالاخره عدد ۶ ظاهر می‌شود؟"
      lead="در فصل قبل دیدیم تکرارِ خشک هیچ تنوعی نمی‌سازد. حالا ببینیم وقتی هر بار شانس برابر داشته باشیم چه می‌شود."
      beat={beat}
      onBeatChange={(nextBeat) =>
        setSceneState((prev) => ({
          prediction: prev?.prediction ?? null,
          counts: prev?.counts ?? EMPTY_COUNTS,
          totalRolls: prev?.totalRolls ?? 0,
          lastFace: prev?.lastFace ?? 6,
          recentRolls: prev?.recentRolls ?? [],
          firstSixRoll: prev?.firstSixRoll ?? null,
          runNumber: prev?.runNumber ?? 0,
          beat: nextBeat,
        }))
      }
      prediction={{
        heading: 'پیش از پرتاب، حدس تو چیست؟',
        options: PREDICTION_OPTIONS,
        selectedId: prediction,
        advanceOnSelect: false,
        onSelect: (choice) => {
          setSceneState((prev) => ({
            prediction: choice,
            counts: prev?.counts ?? EMPTY_COUNTS,
            totalRolls: prev?.totalRolls ?? 0,
            lastFace: prev?.lastFace ?? 6,
            recentRolls: prev?.recentRolls ?? [],
            firstSixRoll: prev?.firstSixRoll ?? null,
            runNumber: prev?.runNumber ?? 0,
            beat: Math.max(prev?.beat ?? STORY_BEAT.PREDICT, STORY_BEAT.EXPERIMENT),
          }));
        },
        columns: 3,
      }}
      experimentHeading={null}
      experiment={
        <ExperimentBox
          goal="تاسِ منصفانه را امتحان کن"
          prompt="مدل شبیه‌سازی: هر پرتاب مستقل است و هر عدد ۱ تا ۶ دقیقاً شانس برابر (۱ از ۶) دارد."
          visual={visual}
          controls={controls}
          result={readout}
          resultTone={sixCount > 0 ? 'discovery' : totalRolls > 0 ? 'active' : 'neutral'}
          onReset={totalRolls > 0 ? handleClearRolls : undefined}
          resetLabel="پاک کردن پرتاب‌ها"
        />
      }
      result={null}
      discoveryTitle="فرصتِ بیشتر ≠ تضمینِ قطعی"
      discoveryTone="discovery"
      discovery={
        <p>
          هرچه تاس را بیشتر بیندازی، فرصتِ دیدنِ عدد «۶» بیشتر می‌شود. اما در{' '}
          <strong className="text-[#F4F1EA]">هیچ تعداد محدودی</strong> از پرتاب‌ها تضمینی وجود
          ندارد — حتی بعد از ۱۰۰ پرتاب هم ممکن است هنوز «۶» نیامده باشد، گرچه بسیار نادر است.
        </p>
      }
      deepDive={
        <div className="space-y-2 text-xs sm:text-sm text-[#C7CDD8] leading-relaxed">
          <p>
            <strong className="text-[#F4F1EA]">مدل مستقل:</strong> تاس حافظه ندارد؛ یعنی در هر
            پرتاب، شانس نیامدنِ عدد ۶ همیشه ۵ از ۶ است.
          </p>
          <p>
            برای <span className="tabular-nums">{formatFaNumber(Math.max(1, totalRolls))}</span>{' '}
            پرتابِ مستقل، احتمال دقیقِ آمدنِ دست‌کم یک ۶ از رابطهٔ{' '}
            <span dir="ltr" className="font-mono text-sky-300">
              1 − (5/6)ⁿ
            </span>{' '}
            به‌دست می‌آید و برابر است با:{' '}
            <strong className="text-[#F4F1EA]">
              {formatHonestFiniteHitPercentFa(exactHitChance, 2)}
            </strong>
            .
          </p>
          <p className="text-[#939CAD]">
            توجه: پرتاب‌های روی صفحه فقط یک شبیه‌سازی تکرارپذیر از این مدل‌اند و جای اثبات ریاضی را
            نمی‌گیرند.
          </p>
        </div>
      }
      onContinue={() => {
        markCompleted();
        goNext();
      }}
      continueLabel={sceneMeta.continueLabel ?? 'حالا دنبال یک الگو بگردیم'}
      reducedMotion={reducedMotion}
      testId="scene-ch2-dice-rolls"
    />
  );
};

export default Ch2DiceRollsScene;
