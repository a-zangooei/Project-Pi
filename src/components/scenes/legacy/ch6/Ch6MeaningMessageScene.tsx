import React, { useMemo } from 'react';
import { Check, Square } from 'lucide-react';
import type { SceneComponentProps } from '../../../../experience/types';
import { generateDeterministicDigitStreamPrefix } from '../../../../lib/infinityLab';
import { formatFaNumber } from '../../../../lib/persianFormat';
import { NarrativePrompt, ScenePrompt } from '../../../stage/NarrativeBlock';
import {
  ChoiceGroup,
  DiscoveryHighlight,
  SceneContinue,
  type ChoiceOption,
} from '../../../stage/InteractionPrimitives';
import { ProgressiveReveal } from '../../../stage/ProgressiveReveal';

type MessageGuess = 'yes' | 'no' | 'unsure';
type LayerId = 'exists' | 'unusual' | 'meaningful' | 'intentional';

interface Ch6MessageState {
  guess: MessageGuess | null;
  activeLayer: LayerId;
  checkedEvidence: string[];
}

const GUESS_OPTIONS: readonly ChoiceOption<MessageGuess>[] = [
  {
    id: 'yes',
    label: 'بله، برش A زیادی منظم است',
  },
  {
    id: 'no',
    label: 'نه، فقط دیدنِ الگو نشانهٔ پیام نیست',
  },
  {
    id: 'unsure',
    label: 'مطمئن نیستم؛ باید بدانم چطور پیدا شده',
  },
];

const FOUR_LAYERS: readonly {
  id: LayerId;
  stepFa: string;
  label: string;
  question: string;
  detail: string;
}[] = [
  {
    id: 'exists',
    stepFa: '۱',
    label: 'در داده وجود دارد',
    question: 'آیا واقعاً این رقم‌ها کنار هم آمده‌اند؟',
    detail:
      'این ساده‌ترین و قطعی‌ترین سطح است: با یک جستجوی مستقیم می‌توانیم بررسی کنیم که توالیِ موردنظر در آن بخش هست یا نه.',
  },
  {
    id: 'unusual',
    stepFa: '۲',
    label: 'از نظر آماری غیرمعمول است',
    question: 'اگر از قبل همین یک الگو را می‌خواستیم، چقدر نادر بود؟',
    detail:
      'فقط وقتی می‌توانیم بگوییم یک رخداد نادر است که طولِ کلِ جستجو و تعداد کلِ الگوهای مجاز را صادقانه در حساب بیاوریم.',
  },
  {
    id: 'meaningful',
    stepFa: '۳',
    label: 'معنای شخصی دارد',
    question: 'آیا برای ذهنِ ما یادآورِ چیزِ آشنایی است؟',
    detail:
      'تاریخ تولد، نام و \u20661234\u2069 برای ما مهم‌اند، اما معنا را «ذهنِ خواننده» می‌بیند — خودِ دنبالهٔ رقم‌ها فرقی بین \u20661234\u2069 و \u20666189\u2069 نمی‌گذارد.',
  },
  {
    id: 'intentional',
    stepFa: '۴',
    label: 'عمداً رمزگذاری شده',
    question: 'آیا کسی با هدفِ ارسال پیام آن را آنجا گذاشته است؟',
    detail:
      'رسیدن به این پله بسیار سخت‌تر است و هرگز تنها با نشان دادنِ یک برشِ قشنگ از میان هزاران رقم به دست نمی‌آید.',
  },
];

const SIX_EVIDENCE_ITEMS: readonly { id: string; text: string }[] = [
  {
    id: 'prespecified',
    text: 'آیا الگو پیش از دیدنِ داده مشخص شده بود، یا پس از جستجو دست‌چین شده است؟',
  },
  {
    id: 'how-many',
    text: 'در مجموع چند الگوی مختلف و چند قالبِ جایگزین را قابل‌قبول می‌دانستیم؟',
  },
  {
    id: 'search-space',
    text: 'اندازهٔ فضای جستجو چقدر بوده است (چند ده رقم یا چند میلیون رقم)؟',
  },
  {
    id: 'encoding-rule',
    text: 'آیا روش رمزگذاری (مثلاً تبدیل حروف به عدد) از قبل و بدون دست‌کاری توافق شده بود؟',
  },
  {
    id: 'independent-intent',
    text: 'آیا شواهد مستقلی از وجودِ فرستنده، قصد یا سازوکارِ قرار دادن پیام داریم؟',
  },
  {
    id: 'chance-likelihood',
    text: 'با در نظر گرفتنِ همهٔ این شرایط، چقدر ممکن است همین نتیجه فقط بر اثر تصادف رخ دهد؟',
  },
];

const Ch6MeaningMessageScene: React.FC<SceneComponentProps<Ch6MessageState>> = ({
  experiment,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
  reducedMotion,
}) => {
  const guess = sceneState?.guess ?? null;
  const activeLayer = sceneState?.activeLayer ?? 'exists';
  const checkedEvidence = sceneState?.checkedEvidence ?? ['prespecified'];

  // Extract both snippets transparently from the same deterministic PRNG stream
  const snippets = useMemo(() => {
    const pool = generateDeterministicDigitStreamPrefix({
      seed: experiment.seed,
      streamName: 'ch6-message-snippets-v1',
      length: 30_000,
    });
    const candidates = ['1234', '4321', '7777', '8888', '0000'];
    let hitPattern = '777';
    let hitIndex = pool.indexOf('777');
    for (const pat of candidates) {
      const idx = pool.indexOf(pat);
      if (idx !== -1) {
        hitPattern = pat;
        hitIndex = idx;
        break;
      }
    }
    const safeHit = Math.max(4, Math.min(pool.length - 8, hitIndex));
    const snippetA = {
      before: pool.slice(safeHit - 4, safeHit),
      match: pool.slice(safeHit, safeHit + hitPattern.length),
      after: pool.slice(safeHit + hitPattern.length, safeHit + hitPattern.length + 4),
      position1Based: safeHit + 1,
    };
    const snippetB = {
      text: pool.slice(12, 24),
      position1Based: 13,
    };
    return { snippetA, snippetB, poolLength: pool.length };
  }, [experiment.seed]);

  const patchState = (partial: Partial<Ch6MessageState>) => {
    setSceneState((prev) => ({
      guess: prev?.guess ?? guess,
      activeLayer: prev?.activeLayer ?? activeLayer,
      checkedEvidence: prev?.checkedEvidence ?? checkedEvidence,
      ...partial,
    }));
  };

  const handleGuess = (choice: MessageGuess) => {
    patchState({ guess: choice });
    markCompleted();
  };

  const toggleEvidence = (id: string) => {
    const exists = checkedEvidence.includes(id);
    const next = exists
      ? checkedEvidence.filter((item) => item !== id)
      : [...checkedEvidence, id];
    patchState({ checkedEvidence: next });
  };

  const layerInfo =
    FOUR_LAYERS.find((l) => l.id === activeLayer) ?? FOUR_LAYERS[0];

  return (
    <div className="space-y-6">
      <NarrativePrompt
        eyebrow="الگو در برابر پیام"
        title="آیا این یک پیام است؟"
        lead="به این دو برشِ ۱۲رقمی نگاه کن. هر دو دقیقاً واقعی‌اند، اما یکی از آن‌ها خیلی آشنا و منظم به چشم می‌آید."
      />

      {/* Side-by-side snippet comparison */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-xl stage-well p-4 text-center space-y-2">
          <p className="text-xs font-medium text-[#939CAD]">برش A</p>
          <p
            dir="ltr"
            className="font-mono text-lg sm:text-xl tracking-[0.18em] text-[#C7CDD8] whitespace-nowrap"
          >
            {snippets.snippetA.before}
            <mark className="rounded bg-amber-400/25 px-1 text-amber-300 font-bold">
              {snippets.snippetA.match}
            </mark>
            {snippets.snippetA.after}
          </p>
          {guess !== null && (
            <p className="text-[11px] text-[#939CAD] animate-soft-reveal">
              بریده‌شده از جایگاه {formatFaNumber(snippets.snippetA.position1Based)} از همان رشتهٔ شبه‌تصادفی
            </p>
          )}
        </div>

        <div className="rounded-xl stage-well p-4 text-center space-y-2">
          <p className="text-xs font-medium text-[#939CAD]">برش B</p>
          <p
            dir="ltr"
            className="font-mono text-lg sm:text-xl tracking-[0.18em] text-[#C7CDD8] whitespace-nowrap"
          >
            {snippets.snippetB.text}
          </p>
          {guess !== null && (
            <p className="text-[11px] text-[#939CAD] animate-soft-reveal">
              بریده‌شده از جایگاه {formatFaNumber(snippets.snippetB.position1Based)} از همان رشتهٔ شبه‌تصادفی
            </p>
          )}
        </div>
      </div>

      <div className="space-y-3">
        <ScenePrompt>
          فقط با دیدن همین الگو، آیا می‌توانیم نتیجه بگیریم کسی پیامی را عمداً داخل برش A پنهان کرده است؟
        </ScenePrompt>
        <ChoiceGroup
          label="آیا برش A به‌تنهایی نشانه پیام عمدی است؟"
          options={GUESS_OPTIONS.map((opt) => ({
            ...opt,
            state:
              guess === null
                ? 'neutral'
                : opt.id === 'yes' && guess === 'yes'
                ? 'incorrect'
                : opt.id === guess
                ? 'correct'
                : 'neutral',
          }))}
          selectedId={guess}
          onSelect={handleGuess}
          columns={3}
        />
      </div>

      <ProgressiveReveal
        show={guess !== null}
        reducedMotion={reducedMotion}
        className="space-y-6"
      >
        <DiscoveryHighlight
          tone={guess === 'yes' ? 'caution' : 'correct'}
          title="هر دو برش از یک رشتهٔ شبه‌تصادفیِ بی‌هدف آمده‌اند"
          testId="ch6-message-reveal"
        >
          تفاوت برش A و برش B در «قصدِ سازنده» نبود؛ در <strong>قیچیِ ما</strong> بود! برش A را پس از گشتن در{' '}
          {formatFaNumber(snippets.poolLength)} رقمِ تولیدشده با الگوریتم کامپیوتری از جایگاه{' '}
          {formatFaNumber(snippets.snippetA.position1Based)} جدا کردیم. انتخاب کردنِ یک الگو <em>پس از</em> دیدنِ داده خیلی با پیش‌بینیِ آن <em>پیش از</em> دیدنِ داده فرق دارد.
        </DiscoveryHighlight>

        {/* Four distinct conceptual layers */}
        <div className="space-y-3">
          <h2 className="type-prompt">چهار پله‌ای که نباید با هم یکی گرفت:</h2>
          <div
            role="tablist"
            aria-label="چهار لایه تفاوت الگو و رمزگذاری عمدی"
            className="grid grid-cols-2 sm:grid-cols-4 gap-2"
          >
            {FOUR_LAYERS.map((layer) => {
              const selected = layer.id === activeLayer;
              return (
                <button
                  key={layer.id}
                  id={`ch6-layer-tab-${layer.id}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={`ch6-layer-panel-${layer.id}`}
                  onClick={() => patchState({ activeLayer: layer.id })}
                  className={`rounded-xl border px-3 py-2.5 text-right transition-colors min-h-[56px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                    selected
                      ? 'border-sky-400/80 bg-sky-500/14 text-[#F4F1EA]'
                      : 'border-slate-800 bg-[#111726]/70 text-[#939CAD] hover:border-slate-600 hover:text-[#F4F1EA]'
                  }`}
                >
                  <span className="block text-[11px] font-semibold text-sky-300">
                    پلهٔ {layer.stepFa}
                  </span>
                  <span className="block text-xs sm:text-sm font-medium mt-0.5 leading-snug">
                    {layer.label}
                  </span>
                </button>
              );
            })}
          </div>
          <div
            role="tabpanel"
            id={`ch6-layer-panel-${layerInfo.id}`}
            aria-labelledby={`ch6-layer-tab-${layerInfo.id}`}
            key={layerInfo.id}
            className="rounded-xl stage-surface px-4 py-3.5 space-y-1 animate-soft-reveal"
          >
            <p className="text-sm font-semibold text-[#F4F1EA]">{layerInfo.question}</p>
            <p className="text-xs sm:text-sm text-[#C7CDD8] leading-relaxed">
              {layerInfo.detail}
            </p>
          </div>
        </div>

        {/* Six evidence checks before claiming intentional encoding */}
        <div className="space-y-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="type-prompt">
              ۶ پرسش پیش از پذیرشِ ادعای «پیامِ پنهان»
            </h2>
            <span className="text-xs text-[#939CAD] tabular-nums">
              {formatFaNumber(checkedEvidence.length)} از ۶
            </span>
          </div>
          <div className="divide-y divide-slate-800/75 rounded-xl stage-surface overflow-hidden">
            {SIX_EVIDENCE_ITEMS.map((item) => {
              const checked = checkedEvidence.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => toggleEvidence(item.id)}
                  className="w-full flex items-start gap-3 px-4 py-3 text-right text-xs sm:text-sm hover:bg-slate-800/35 transition-colors min-h-[46px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-400"
                >
                  <span className="mt-0.5 shrink-0 text-emerald-400" aria-hidden="true">
                    {checked ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Square className="h-4 w-4 text-slate-600" />
                    )}
                  </span>
                  <span className={checked ? 'text-[#F4F1EA]' : 'text-[#C7CDD8]'}>
                    {item.text}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <SceneContinue
          label="برویم سراغ پروندهٔ پایانی"
          onContinue={() => goNext()}
        />
      </ProgressiveReveal>
    </div>
  );
};

export default Ch6MeaningMessageScene;
