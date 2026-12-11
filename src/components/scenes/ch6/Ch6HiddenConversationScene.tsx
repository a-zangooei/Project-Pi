import React, { useEffect, useMemo } from 'react';
import { AlertCircle, Check, HelpCircle } from 'lucide-react';
import { usePiDigits } from '../../../data/usePiDigits';
import type { SceneComponentProps } from '../../../experience/types';
import { STORY_BEAT } from '../../../experience/storyFlow';
import {
  CH6_CONVERSATION_PRESETS,
  inspectConversationInPi,
} from '../../../lib/investigationLab';
import { formatFaNumber } from '../../../lib/persianFormat';
import { StoryScene, type ChoiceOption } from '../../stage';

type ConversationGuess = 'not-enough' | 'enough' | 'order-doesnt-matter';

interface Ch6ConversationState {
  guess: ConversationGuess | null;
  presetId: string;
  beat: number;
}

const CONVERSATION_OPTIONS: readonly ChoiceOption<ConversationGuess>[] = [
  {
    id: 'not-enough',
    label: 'نه — ترتیب پیام‌ها، فاصله‌ها و پشت‌سرهم‌بودنشان در یک رشتهٔ واحد هم لازم است',
  },
  {
    id: 'enough',
    label: 'بله — همین که هر سه پیام را جداگانه در گوشه‌ای از π پیدا کنیم کافی است',
  },
  {
    id: 'order-doesnt-matter',
    label: 'اگر هر سه پیام باشند، مهم نیست کدام‌یک زودتر و کدام دیرتر آمده باشد',
  },
];

const Ch6HiddenConversationScene: React.FC<SceneComponentProps<Ch6ConversationState>> = ({
  sceneMeta,
  sceneState,
  setSceneState,
  isCompleted,
  markCompleted,
  goNext,
  goPrev,
  reducedMotion,
}) => {
  const { digits, isLoading } = usePiDigits({ enabled: true });

  const guess = sceneState?.guess ?? null;
  const presetId = sceneState?.presetId ?? CH6_CONVERSATION_PRESETS[0].id;
  const beat = sceneState?.beat ?? STORY_BEAT.PREDICT;

  const activePreset =
    CH6_CONVERSATION_PRESETS.find((p) => p.id === presetId) ?? CH6_CONVERSATION_PRESETS[0];

  const comparison = useMemo(() => {
    if (!digits) return null;
    return inspectConversationInPi(digits, activePreset.turns, 100_000);
  }, [activePreset.turns, digits]);

  useEffect(() => {
    if (beat >= STORY_BEAT.DISCOVERY && !isCompleted) {
      markCompleted();
    }
  }, [beat, isCompleted, markCompleted]);

  const updateState = (partial: Partial<Ch6ConversationState>) => {
    setSceneState((prev) => ({
      guess: partial.guess !== undefined ? partial.guess : (prev?.guess ?? guess),
      presetId: partial.presetId ?? prev?.presetId ?? presetId,
      beat: partial.beat ?? prev?.beat ?? beat,
    }));
  };

  const experiment = (controls: { revealDiscovery: () => void }) => (
    <div className="space-y-4">
      {/* Preset switcher */}
      <div className="flex flex-wrap gap-2">
        {CH6_CONVERSATION_PRESETS.map((preset) => {
          const active = preset.id === activePreset.id;
          return (
            <button
              key={preset.id}
              type="button"
              data-testid={`ch6-conv-preset-${preset.id}`}
              aria-pressed={active}
              onClick={() => {
                updateState({
                  presetId: preset.id,
                  beat: Math.max(beat, STORY_BEAT.DISCOVERY),
                });
                controls.revealDiscovery();
              }}
              className={`rounded-xl border px-3.5 py-2 text-xs sm:text-sm transition-colors min-h-[42px] ${
                active
                  ? 'border-sky-400 bg-sky-500/15 text-sky-100 font-semibold'
                  : 'border-slate-700 bg-[#0A0E17] text-[#C7CDD8] hover:border-slate-500'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {/* Chat card */}
      <div className="rounded-2xl stage-surface p-4 sm:p-5 space-y-3">
        <p className="text-xs text-[#939CAD]">مکالمهٔ کوتاهِ سه‌نوبتی:</p>
        <div className="space-y-2">
          {activePreset.turns.map((turn, idx) => (
            <div
              key={`${turn.speaker}-${idx}`}
              className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm ${
                idx % 2 === 0
                  ? 'border-slate-800 bg-[#0A0E17]'
                  : 'border-sky-400/25 bg-sky-500/8'
              }`}
            >
              <span className="text-[#C7CDD8]">
                <strong className="text-[#F4F1EA]">{turn.speaker}:</strong>{' '}
                <span dir="ltr" className="font-mono font-bold text-amber-300">
                  {turn.text}
                </span>
              </span>
              {comparison?.turns[idx] && (
                <span className="inline-flex items-center gap-1 text-xs text-emerald-300 tabular-nums shrink-0">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    جایگاه {formatFaNumber(comparison.turns[idx].search.firstPosition1Based ?? 0)}
                  </span>
                </span>
              )}
            </div>
          ))}
        </div>

        {comparison && !isLoading && (
          <div className="pt-2 space-y-3">
            {/* Order & separator breakdown */}
            <div
              className={`rounded-xl border px-3.5 py-3 text-xs sm:text-sm flex items-start gap-2 ${
                comparison.individualHitsInOrder
                  ? 'border-slate-800 bg-[#070A12] text-[#C7CDD8]'
                  : 'border-amber-400/35 bg-amber-500/8 text-amber-100'
              }`}
            >
              <AlertCircle className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                {!comparison.individualHitsInOrder ? (
                  <>
                    تازه نگاه کن! پیام دوم (<span dir="ltr" className="font-mono font-bold">{comparison.turns[1].text}</span>{' '}
                    در جایگاه {formatFaNumber(comparison.turns[1].search.firstPosition1Based ?? 0)}) خیلی{' '}
                    <strong>زودتر</strong> از پیام اول (<span dir="ltr" className="font-mono font-bold">{comparison.turns[0].text}</span>{' '}
                    در جایگاه {formatFaNumber(comparison.turns[0].search.firstPosition1Based ?? 0)}) آمده است؛ یعنی حتی ترتیبشان هم به‌هم ریخته است!
                  </>
                ) : (
                  <>
                    هر سه پیام جداگانه با فاصلهٔ هزاران رقم از هم پیدا شدند، نه پشت‌سرهم در قالب یک گفت‌وگو.
                  </>
                )}
              </span>
            </div>

            {/* Joined single continuous string */}
            <div className="rounded-xl stage-well p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#939CAD]">
                <span>
                  اگر کل مکالمه را با جداکنندهٔ <span dir="ltr" className="font-mono text-amber-300">« . »</span>{' '}
                  به یک رشتهٔ پیوسته تبدیل کنیم:
                </span>
                <span className="tabular-nums">
                  {formatFaNumber(comparison.joinedEncoding.digitLength)} رقم
                </span>
              </div>
              <p
                dir="ltr"
                className="font-mono text-xs sm:text-sm text-sky-300 tracking-wider break-all"
              >
                {comparison.joinedDialogue} → {comparison.joinedEncoding.digitString}
              </p>
              <p className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-amber-200 pt-1">
                <HelpCircle className="h-4 w-4 text-amber-300 shrink-0" aria-hidden="true" />
                <span>
                  {comparison.joinedSearch?.found
                    ? `در جایگاه ${formatFaNumber(comparison.joinedSearch.firstPosition1Based ?? 0)} پیدا شد.`
                    : 'کل رشتهٔ پیوستهٔ مکالمه در ۱۰۰٬۰۰۰ رقم اول پیدا نشد.'}
                </span>
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <StoryScene<ConversationGuess>
      testId="scene-ch6-hidden-conversation"
      eyebrow="فصل ۶ · یک گفت‌وگوی کوتاه"
      question="اگر هر پیام را جداگانه پیدا کنیم، آیا یعنی کل مکالمه را پیدا کرده‌ایم؟"
      lead="یک مکالمه فقط مجموعه‌ای از کلمه‌های پراکنده نیست؛ ترتیبِ گوینده‌ها، فاصله‌ها و جداکننده‌ها معنای گفت‌وگو را می‌سازند."
      beat={beat}
      onBeatChange={(nextBeat) =>
        setSceneState((prev) => ({
          guess: prev?.guess ?? guess,
          presetId: prev?.presetId ?? presetId,
          beat: Math.max(prev?.beat ?? beat, nextBeat),
        }))
      }
      prediction={{
        heading: 'حدس تو چیست؟',
        options: CONVERSATION_OPTIONS,
        selectedId: guess,
        onSelect: (id) =>
          updateState({
            guess: id,
            beat: Math.max(beat, STORY_BEAT.DISCOVERY),
          }),
        columns: 1,
      }}
      experimentHeading="آزمایش یک مکالمهٔ واقعی در ۱۰۰٬۰۰۰ رقم"
      experiment={experiment}
      discoveryTone="discovery"
      discoveryTitle="چه چیزهایی یک مکالمه را می‌سازد؟"
      discovery={
        <div className="space-y-2 text-xs sm:text-sm leading-relaxed">
          <p>
            پیدا کردن پیام‌های جداگانه هرگز معادل پیدا کردن مکالمه نیست. برای اینکه یک مکالمه واقعاً در دنباله آمده باشد باید{' '}
            <strong>ترتیب پیام‌ها</strong>، <strong>فاصله و جداکننده‌ها</strong> و{' '}
            <strong>پشت‌سرهم بودنِ پیوستهٔ کل رشتهٔ رمزگذاری‌شده</strong> برقرار باشد.
          </p>
        </div>
      }
      deepDiveLabel="چرا جداکننده (مثل نقطه یا فاصله) مهم است؟"
      deepDive={
        <p>
          بدون جداکننده، ترکیب «HI» و «OK» به «HIOK» تبدیل می‌شود که یک رشتهٔ ۱۲ رقمیِ متفاوت است؛ با جداکنندهٔ «. » کدهای ۳۷ و ۰۰ اضافه می‌شوند و طول به ۲۰ رقم می‌رسد. بنابراین روش رمزگذاری کل گفت‌وگو باید از قبل یکتا و ثابت باشد.
        </p>
      }
      onContinue={() => goNext()}
      continueLabel={sceneMeta.continueLabel ?? 'مرحلهٔ بعد: یک کتاب کامل چطور؟'}
      onBack={goPrev}
      backLabel="قبلی: یک جمله کامل چطور؟"
      onReset={() => setSceneState({ guess: null, presetId: CH6_CONVERSATION_PRESETS[0].id, beat: STORY_BEAT.PREDICT })}
      reducedMotion={reducedMotion}
    />
  );
};

export default Ch6HiddenConversationScene;
