import React, { useEffect, useMemo } from 'react';
import { Eye, Layers, RefreshCw, Sparkles } from 'lucide-react';
import type { SceneComponentProps } from '../../../experience/types';
import { STORY_BEAT } from '../../../experience/storyFlow';
import {
  buildCh6MultipleSearchCandidates,
  runPairedMultiPatternSimulation,
} from '../../../lib/investigationLab';
import { formatFaNumber } from '../../../lib/persianFormat';
import { ScientificBoundaryNote, StoryScene, type ChoiceOption } from '../../stage';

type MeaningGuess = 'human-interpretation' | 'intent' | 'depends';
type ConceptTabId = 'existence' | 'interpretation' | 'intent';
type CandidateCountMode = 1 | 4 | 8;

interface Ch6MeaningState {
  guess: MeaningGuess | null;
  activeConcept: ConceptTabId;
  candidateCount: CandidateCountMode;
  sequenceLength: 500 | 1_000;
  runNumber: number;
  beat: number;
}

const GUESS_OPTIONS: readonly ChoiceOption<MeaningGuess>[] = [
  {
    id: 'human-interpretation',
    label: 'نه؛ عدد فقط رشته‌ای از ارقام است و ذهن ما به آن معنای «پیام» می‌دهد',
  },
  {
    id: 'intent',
    label: 'بله، وقتی کلمه یا شمارهٔ دقیقی پیدا می‌شود حتماً قصدی پشتش بوده است',
  },
  {
    id: 'depends',
    label: 'فقط اگر رشته‌اش آشنا و منظم باشد یعنی پیام پنهان شده است',
  },
];

const THREE_CONCEPTS: readonly {
  id: ConceptTabId;
  stepFa: string;
  title: string;
  question: string;
  detail: string;
  piExample: string;
}[] = [
  {
    id: 'existence',
    stepFa: '۱',
    title: 'وجود یک رشته',
    question: 'آیا این ارقام واقعاً کنار هم قرار گرفته‌اند؟',
    detail:
      'این فقط یک واقعیت عددیِ قابل‌بررسی است. اگر رشته‌ای در داده‌های π دیده شود، واقعاً در آن جایگاه قرار دارد و قابل اندازه‌گیری است.',
    piExample: 'برای نمونه، ارقام 1415 درست بعد از ممیز عدد π (3.14159…) واقعاً وجود دارند.',
  },
  {
    id: 'interpretation',
    stepFa: '۲',
    title: 'تفسیر آن به‌عنوان یک پیام',
    question: 'معنای «NO» یا «تاریخ تولد» از کجا آمد؟',
    detail:
      'این لایه را قراردادِ انسانی و ذهنِ ما می‌سازد. خودِ ارقام برچسب «نام»، «تاریخ» یا «کلمه» ندارند؛ ما با انتخاب یک جدول تبدیل (مثل کد 00 تا 39) یا یادآوری خاطره به آن معنا می‌دهیم.',
    piExample: '1415 فقط اگر با جدول ثابتِ این فصل خوانده شود می‌شود «NO»؛ با یک کد دیگر کلمه‌ای کاملاً بی‌ربط یا فقط یک عدد معمولی است.',
  },
  {
    id: 'intent',
    stepFa: '۳',
    title: 'وجود قصد یا طراحی برای انتقال پیام',
    question: 'آیا کسی آن را برای رساندن پیام آنجا گذاشته است؟',
    detail:
      'عدد π از نسبت محیط به قطر دایره به‌صورت ثابت و قطعی تعریف می‌شود. هیچ فرستنده یا تصمیمی برای جاگذاری شماره یا اسم کسی در ارقام آن وجود ندارد.',
    piExample: 'پیدا شدن 1415 یا شمارهٔ تماس نشان می‌دهد آن رشته آنجاست؛ اما به‌تنهایی هیچ دلیلی بر «نوشته شدن عمدی برای ما» نمی‌آورد.',
  },
];

const CANDIDATE_MODES: readonly { count: CandidateCountMode; label: string; desc: string }[] = [
  { count: 1, label: 'فقط ۱ الگوی پیش‌تعیین‌شده', desc: 'پیش از دیدن دنباله، فقط یک هدف ثابت انتخاب کرده‌ایم' },
  { count: 4, label: '۴ الگوی آشنای هم‌زمان', desc: 'چند تاریخ تولد، پایان شماره و الگوی آشنا' },
  { count: 8, label: '۸ الگوی آشنا (انتخاب پس‌از‌دیدن)', desc: 'هر کدام از این ۸ الگو پیدا شود می‌گوییم «عجیب است!»' },
];

const Ch6HiddenMeaningScene: React.FC<SceneComponentProps<Ch6MeaningState>> = ({
  experiment,
  sceneMeta,
  sceneState,
  setSceneState,
  isCompleted,
  markCompleted,
  goNext,
  goPrev,
  reducedMotion,
}) => {
  const guess = sceneState?.guess ?? null;
  const activeConcept = sceneState?.activeConcept ?? 'existence';
  const candidateCount = sceneState?.candidateCount ?? 8;
  const sequenceLength = sceneState?.sequenceLength ?? 1_000;
  const runNumber = sceneState?.runNumber ?? 1;
  const beat = sceneState?.beat ?? STORY_BEAT.PREDICT;

  const candidates = useMemo(
    () => buildCh6MultipleSearchCandidates(experiment.seed),
    [experiment.seed]
  );

  const pairedSim = useMemo(() => {
    const baseline = candidates[0];
    const activePatterns = candidates.slice(0, candidateCount);
    return runPairedMultiPatternSimulation({
      seed: experiment.seed,
      baseline,
      activePatterns,
      sequenceLength,
      simulationTrials: 180,
      runNumber,
    });
  }, [candidateCount, candidates, experiment.seed, runNumber, sequenceLength]);

  useEffect(() => {
    if (beat >= STORY_BEAT.DISCOVERY && !isCompleted) {
      markCompleted();
    }
  }, [beat, isCompleted, markCompleted]);

  const updateState = (partial: Partial<Ch6MeaningState>) => {
    setSceneState((prev) => ({
      guess: partial.guess !== undefined ? partial.guess : (prev?.guess ?? guess),
      activeConcept: partial.activeConcept ?? prev?.activeConcept ?? activeConcept,
      candidateCount: partial.candidateCount ?? prev?.candidateCount ?? candidateCount,
      sequenceLength: partial.sequenceLength ?? prev?.sequenceLength ?? sequenceLength,
      runNumber: partial.runNumber ?? prev?.runNumber ?? runNumber,
      beat: partial.beat ?? prev?.beat ?? beat,
    }));
  };

  const currentConcept =
    THREE_CONCEPTS.find((c) => c.id === activeConcept) ?? THREE_CONCEPTS[0];

  const baselinePct = Math.round(pairedSim.baselineHitRate * 100);
  const activePct = Math.round(pairedSim.anyActiveHitRate * 100);

  const experimentPanel = (controls: { revealDiscovery: () => void }) => (
    <div className="space-y-4">
      {/* Section 1: Distinguish 3 concepts */}
      <div className="rounded-2xl stage-surface p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-sky-400 shrink-0" aria-hidden="true" />
          <h3 className="text-xs sm:text-sm font-semibold text-[#F4F1EA]">
            ۱. سه مفهومِ جدا که نباید با هم اشتباه گرفته شوند
          </h3>
        </div>

        <div
          role="tablist"
          aria-label="تفکیک وجود رشته، تفسیر انسانی و قصد پیام"
          className="grid grid-cols-1 sm:grid-cols-3 gap-2"
        >
          {THREE_CONCEPTS.map((item) => {
            const selected = item.id === activeConcept;
            return (
              <button
                key={item.id}
                id={`ch6-concept-tab-${item.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`ch6-concept-panel-${item.id}`}
                data-testid={`ch6-concept-${item.id}`}
                onClick={() => {
                  updateState({
                    activeConcept: item.id,
                    beat: Math.max(beat, STORY_BEAT.DISCOVERY),
                  });
                  controls.revealDiscovery();
                }}
                className={`rounded-xl border px-3 py-2.5 text-right transition-colors min-h-[54px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  selected
                    ? 'border-sky-400 bg-sky-500/15 text-[#F4F1EA]'
                    : 'border-slate-800 bg-[#0A0E17] text-[#939CAD] hover:border-slate-600 hover:text-[#F4F1EA]'
                }`}
              >
                <span className="block text-[11px] font-semibold text-sky-300">
                  مفهوم {item.stepFa}
                </span>
                <span className="block text-xs sm:text-sm font-medium mt-0.5">
                  {item.title}
                </span>
              </button>
            );
          })}
        </div>

        <div
          role="tabpanel"
          id={`ch6-concept-panel-${currentConcept.id}`}
          aria-labelledby={`ch6-concept-tab-${currentConcept.id}`}
          key={currentConcept.id}
          className="rounded-xl stage-well p-4 space-y-2 animate-soft-reveal"
        >
          <p className="text-sm font-semibold text-[#F4F1EA]">{currentConcept.question}</p>
          <p className="text-xs sm:text-sm text-[#C7CDD8] leading-relaxed">
            {currentConcept.detail}
          </p>
          <p className="text-xs text-amber-200/95 bg-amber-500/10 border border-amber-400/25 rounded-lg px-3 py-2">
            {currentConcept.piExample}
          </p>
        </div>
      </div>

      {/* Section 2: Paired Post-Hoc Selection Experiment */}
      <div
        data-testid="ch6-meaning-posthoc-lab"
        className="rounded-2xl stage-surface p-4 sm:p-5 space-y-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1">
            <h3 className="text-xs sm:text-sm font-semibold text-[#F4F1EA] flex items-center gap-1.5">
              <Eye className="h-4 w-4 text-amber-300 shrink-0" aria-hidden="true" />
              <span>۲. آزمایش انتخاب پس‌از‌دیدن (چرا شگفتی بیشتر به نظر می‌رسد؟)</span>
            </h3>
            <p className="text-xs text-[#939CAD]">
              روی {formatFaNumber(pairedSim.simulationTrials)} دنبالهٔ تصادفیِ یکسان ({formatFaNumber(sequenceLength)} رقمی)، دو حالت را هم‌زمان مقایسه کن:
            </p>
          </div>
          <button
            type="button"
            data-testid="ch6-meaning-rerun"
            onClick={() => {
              updateState({
                runNumber: runNumber + 1,
                beat: Math.max(beat, STORY_BEAT.DISCOVERY),
              });
              controls.revealDiscovery();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0A0E17] px-3 py-1.5 text-xs text-[#C7CDD8] hover:border-sky-400/60 hover:text-[#F4F1EA] transition-colors min-h-[36px]"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>آزمایش تازه (دور {formatFaNumber(runNumber)})</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {CANDIDATE_MODES.map((mode) => {
            const active = candidateCount === mode.count;
            return (
              <button
                key={mode.count}
                type="button"
                data-testid={`ch6-posthoc-mode-${mode.count}`}
                aria-pressed={active}
                onClick={() => {
                  updateState({
                    candidateCount: mode.count,
                    beat: Math.max(beat, STORY_BEAT.DISCOVERY),
                  });
                  controls.revealDiscovery();
                }}
                className={`rounded-xl border px-3 py-2.5 text-right transition-colors min-h-[54px] ${
                  active
                    ? 'border-amber-400 bg-amber-400/12 text-amber-100'
                    : 'border-slate-800 bg-[#0A0E17] text-[#C7CDD8] hover:border-slate-600'
                }`}
              >
                <span className="block text-xs font-semibold text-[#F4F1EA]">{mode.label}</span>
                <span className="block text-[11px] text-[#939CAD] mt-0.5">{mode.desc}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
          <div className="rounded-xl stage-well p-3.5 space-y-1.5">
            <span className="text-[11px] text-[#939CAD]">
              فقط ۱ الگوی پیش‌تعیین‌شده (<span dir="ltr" className="font-mono text-[#F4F1EA]">{pairedSim.baselinePattern.pattern}</span>)
            </span>
            <p className="text-lg font-bold text-sky-300 tabular-nums">
              {formatFaNumber(baselinePct)}٪ آزمایش‌ها
            </p>
            <p className="text-[11px] text-[#939CAD] tabular-nums">
              ({formatFaNumber(pairedSim.baselineHitTrials)} از {formatFaNumber(pairedSim.simulationTrials)} دنباله)
            </p>
          </div>

          <div className="rounded-xl stage-well p-3.5 space-y-1.5 border border-amber-400/30">
            <span className="text-[11px] text-[#939CAD]">
              قبول هر یک از {formatFaNumber(candidateCount)} الگوی آشنا روی همان دنباله‌ها
            </span>
            <p className="text-lg font-bold text-amber-300 tabular-nums">
              {formatFaNumber(activePct)}٪ آزمایش‌ها
            </p>
            <p className="text-[11px] text-[#939CAD] tabular-nums">
              ({formatFaNumber(pairedSim.anyActiveHitTrials)} از {formatFaNumber(pairedSim.simulationTrials)} دنباله — در نمونهٔ فعلی {formatFaNumber(pairedSim.matchedPatternCount)} الگو دیده شد)
            </p>
          </div>
        </div>

        <p className="text-xs text-[#C7CDD8] leading-relaxed flex items-start gap-2">
          <Sparkles className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            وقتی پیش از آزمایش فقط <strong>یک</strong> کلمه و <strong>یک</strong> جدول رمزگذاری ثابت را انتخاب کنیم، شانس تصادفی بسیار پایین می‌ماند؛ اما اگر صدها اسم و تاریخ را بگردیم یا جدول کد را مدام عوض کنیم تا یک کلمه دربیاید، تقریبا همیشه «چیزی شبیه پیام» پیدا می‌شود!
          </span>
        </p>
      </div>
    </div>
  );

  return (
    <StoryScene<MeaningGuess>
      testId="scene-ch6-hidden-meaning"
      eyebrow="فصل ۶ · مرز الگو و پیام"
      question="آیا این یعنی π می‌خواسته این پیام را به ما بگوید؟"
      lead="حالا که دیدی اعداد، کلمه‌ها یا بخش‌های کوتاه را می‌توان با یک جدول ثابت در π جستجو کرد، وقت پرسش اصلی است: اگر چیزی را پیدا کردیم، واقعاً چه معنایی دارد؟"
      beat={beat}
      onBeatChange={(nextBeat) =>
        setSceneState((prev) => ({
          guess: prev?.guess ?? guess,
          activeConcept: prev?.activeConcept ?? activeConcept,
          candidateCount: prev?.candidateCount ?? candidateCount,
          sequenceLength: prev?.sequenceLength ?? sequenceLength,
          runNumber: prev?.runNumber ?? runNumber,
          beat: Math.max(prev?.beat ?? beat, nextBeat),
        }))
      }
      prediction={{
        heading: 'پاسخ تو چیست؟',
        options: GUESS_OPTIONS,
        selectedId: guess,
        onSelect: (id) =>
          updateState({
            guess: id,
            beat: Math.max(beat, STORY_BEAT.DISCOVERY),
          }),
        columns: 1,
      }}
      experimentHeading="تفکیک الگو، تفسیر انسانی و قصدِ عمدی"
      experiment={experimentPanel}
      discoveryTone={guess === 'human-interpretation' ? 'correct' : 'discovery'}
      discoveryTitle="وجود یک الگو مساوی با «قصدِ ارسال پیام» نیست"
      discovery={
        <div className="space-y-2 text-xs sm:text-sm leading-relaxed">
          <ul className="space-y-1">
            <li>• <strong>وجود رشته:</strong> فقط می‌گوید این رقم‌ها در آن جایگاهِ محاسبه‌شده آمده‌اند.</li>
            <li>• <strong>تفسیر انسانی:</strong> ذهن ما با قرارداد رمزگذاری (مثل A=01) یا یادآوری تاریخ تولد به آن برچسب معنا می‌زند.</li>
            <li>• <strong>قصد یا طراحی:</strong> بدون شواهد مستقل از فرستنده، نمی‌توان از ظاهر شدن یک الگو نتیجه گرفت π آن را برای ما نوشته است.</li>
          </ul>
          <ScientificBoundaryNote title="اثر انتخاب پس‌از‌دیدن">
            آزمایش هم‌زمان نشان داد که جستجو میان ده‌ها هدف آشنا یا تغییر دادن روش رمزگذاری پس از دیدن رقم‌ها، احتمال «دیدنِ اتفاقیِ معنای آشنا» را به‌شدت بالا می‌برد.
          </ScientificBoundaryNote>
        </div>
      }
      deepDiveLabel="اگر کسی جدول رمزگذاری را بعد از دیدن ارقام تغییر دهد چه می‌شود؟"
      deepDive={
        <p>
          در ۲۶ حرف انگلیسی و روش‌های مختلف کدگذاری (یک‌رقمی، دودقمی، برعکس، با فاصله یا بدون فاصله، فارسی یا لاتین)، بی‌شمار جدول مختلف می‌توان ساخت. اگر بعد از دیدن ارقام، جدول را طوری بچینی که یک کلمه ظاهر شود، در واقع پیام را خودت روی داده «خوانده‌ای» — نه اینکه عدد π از اول آن پیام را در خود نگه داشته باشد.
        </p>
      }
      onContinue={() => goNext()}
      continueLabel={sceneMeta.continueLabel ?? 'جمع‌بندی فصل ۶ و کل سفر'}
      onBack={goPrev}
      backLabel="قبلی: کتاب کامل چطور؟"
      onReset={() =>
        setSceneState({
          guess: null,
          activeConcept: 'existence',
          candidateCount: 8,
          sequenceLength: 1_000,
          runNumber: 1,
          beat: STORY_BEAT.PREDICT,
        })
      }
      reducedMotion={reducedMotion}
    />
  );
};

export default Ch6HiddenMeaningScene;
