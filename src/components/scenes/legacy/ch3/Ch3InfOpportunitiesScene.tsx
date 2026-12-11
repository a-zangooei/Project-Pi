import React, { useMemo, useRef } from 'react';
import { Plus, RotateCcw, Star } from 'lucide-react';
import type { SceneComponentProps } from '../../../../experience/types';
import {
  generateIndependentAttemptOutcomes,
  getInfinityEventPreset,
} from '../../../../lib/infinityLab';
import { formatFaNumber } from '../../../../lib/persianFormat';
import {
  InstructionHint,
  NarrativeText,
  SceneTitle,
} from '../../../stage/NarrativeBlock';
import { ProgressiveReveal } from '../../../stage/ProgressiveReveal';
import {
  DiscoveryHighlight,
  RepeatActionButton,
  SceneContinue,
} from '../../../stage/InteractionPrimitives';

interface Ch3OpportunitiesState {
  attemptCount: number;
  runNumber: number;
  hasAddedAttempts: boolean;
}

const MAX_VISIBLE_ATTEMPTS = 200;

const Ch3InfOpportunitiesScene: React.FC<SceneComponentProps<Ch3OpportunitiesState>> = ({
  sceneMeta,
  experiment,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
  reducedMotion,
}) => {
  const preset = getInfinityEventPreset(experiment.infinityEventId);
  const attemptCount = sceneState?.attemptCount ?? 1;
  const runNumber = sceneState?.runNumber ?? 1;
  const hasAddedAttempts = sceneState?.hasAddedAttempts ?? false;

  const prevCountRef = useRef(attemptCount);

  const outcomes = useMemo(
    () =>
      generateIndependentAttemptOutcomes({
        seed: experiment.seed,
        eventId: preset.id,
        denominator: preset.denominator,
        count: attemptCount,
        runNumber,
      }),
    [experiment.seed, preset.id, preset.denominator, attemptCount, runNumber]
  );

  const hitIndices = useMemo(
    () => outcomes.filter((item) => item.isHit).map((item) => item.index1Based),
    [outcomes]
  );

  const firstHit = hitIndices[0] ?? null;
  const animatedFrom = prevCountRef.current;

  const addAttempts = (delta: number) => {
    prevCountRef.current = attemptCount;
    const nextCount = Math.min(MAX_VISIBLE_ATTEMPTS, attemptCount + delta);
    if (nextCount >= 2) {
      markCompleted();
    }
    setSceneState({
      attemptCount: nextCount,
      runNumber,
      hasAddedAttempts: true,
    });
  };

  const resetToOne = () => {
    prevCountRef.current = 0;
    setSceneState({
      attemptCount: 1,
      runNumber,
      hasAddedAttempts,
    });
  };

  const runFreshBatch = () => {
    prevCountRef.current = 0;
    markCompleted();
    setSceneState({
      attemptCount: Math.max(attemptCount, 10),
      runNumber: runNumber + 1,
      hasAddedAttempts: true,
    });
  };

  const liveNarrative =
    attemptCount === 1
      ? hitIndices.length > 0
        ? 'شانسِ عجیب! همین اولین فرصتِ تکی طلایی شد — اما اگر «نوبت تازه» را بزنی می‌بینی بیشترِ تک‌تلاش‌ها خالی‌اند.'
        : 'الان فقط یک فرصت روی میز است و خالی درآمد. روی «+۱۰ فرصت» بزن و ببین با بیشتر شدن تلاش‌ها چه تغییری حس می‌شود.'
      : hitIndices.length === 0
      ? `از ${formatFaNumber(attemptCount)} تلاشِ مستقل هنوز هیچ طلایی‌ای نیامده. حتی این هم کاملاً ممکن است — چند فرصتِ دیگر اضافه کن.`
      : hitIndices.length === 1
      ? `در تلاش شماره ${formatFaNumber(firstHit!)} بالاخره دیده شد! هر خانه مستقل بود؛ فقط به آن فرصت‌های بیشتری دادیم.`
      : `تا الان ${formatFaNumber(hitIndices.length)} بار طلایی آمده (اولین‌بار در تلاش شماره ${formatFaNumber(firstHit!)}). اگر نوبت تازه‌ای بزنی، جای دقیقشان عوض می‌شود.`;

  return (
    <article className="space-y-6">
      <header className="space-y-2.5">
        <SceneTitle eyebrow="آزمایشِ تلاش‌های مستقل">
          فرصت‌های بیشتر، همان شانسِ تکراری
        </SceneTitle>
        <NarrativeText>
          هر مربعِ زیر یک تلاشِ کاملاً مستقل برای <strong className="text-[#F4F1EA]">{preset.shortLabel}</strong> است. شانسِ هر مربع همیشه همان{' '}
          <strong className="text-amber-300">{preset.ratioLabelFa}</strong> می‌ماند — اما تو می‌توانی تعداد مربع‌ها را زیاد کنی.
        </NarrativeText>
      </header>

      {/* Main focal attempt tile stage */}
      <section
        aria-label="صحنه تلاش‌های مستقل"
        className="rounded-2xl stage-well p-4 sm:p-6 space-y-5"
      >
        {/* Clean unboxed inline telemetry line separated by dots */}
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1.5 border-b border-slate-800/70 pb-3.5 text-sm">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[#C7CDD8]">
            <span>
              تلاش‌ها:{' '}
              <strong
                data-testid="ch3-attempt-count"
                className="text-[#F4F1EA] font-bold tabular-nums"
              >
                {formatFaNumber(attemptCount)}
              </strong>
            </span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span>
              موفقیت:{' '}
              <strong
                data-testid="ch3-hit-count"
                className={`font-bold tabular-nums ${
                  hitIndices.length > 0 ? 'text-amber-300' : 'text-[#F4F1EA]'
                }`}
              >
                {formatFaNumber(hitIndices.length)}
              </strong>
            </span>
            {firstHit !== null && (
              <>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span>
                  اولین بار در تلاش{' '}
                  <strong className="text-amber-300 font-semibold tabular-nums">
                    {formatFaNumber(firstHit)}
                  </strong>
                </span>
              </>
            )}
          </div>
          <div className="text-xs text-[#939CAD]">
            شانسِ هر خانه: <span className="text-[#C7CDD8]">{preset.ratioLabelFa}</span>
            <span className="mx-1.5 text-slate-700" aria-hidden="true">·</span>
            نوبت <span className="tabular-nums text-[#C7CDD8]">{formatFaNumber(runNumber)}</span>
          </div>
        </div>

        {/* Interactive action bar */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={attemptCount >= MAX_VISIBLE_ATTEMPTS}
            onClick={() => addAttempts(10)}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-400 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-300 transition-colors whitespace-nowrap min-h-[44px] disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>۱۰ فرصت اضافه کن</span>
          </button>

          <button
            type="button"
            disabled={attemptCount >= MAX_VISIBLE_ATTEMPTS}
            onClick={() => addAttempts(1)}
            className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-700 bg-[#111726] px-3.5 py-2.5 text-sm font-medium text-[#F4F1EA] hover:border-slate-500 transition-colors whitespace-nowrap min-h-[44px] disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <span>+۱ تلاش</span>
          </button>

          <button
            type="button"
            disabled={attemptCount >= MAX_VISIBLE_ATTEMPTS}
            onClick={() => addAttempts(30)}
            className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-700 bg-[#111726] px-3.5 py-2.5 text-sm font-medium text-[#F4F1EA] hover:border-slate-500 transition-colors whitespace-nowrap min-h-[44px] disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <span>+۳۰ تلاش</span>
          </button>

          <div className="flex items-center gap-2 sm:mr-auto">
            {attemptCount > 1 && (
              <button
                type="button"
                onClick={resetToOne}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0A0E17] px-3 py-2 text-xs font-medium text-[#939CAD] hover:border-slate-600 hover:text-[#F4F1EA] transition-colors whitespace-nowrap min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>برگشت به ۱</span>
              </button>
            )}
            <RepeatActionButton label="نوبت تازه" onClick={runFreshBatch} />
          </div>
        </div>

        {/* Visible attempt grid — each prior tile stays locked in place as count grows */}
        <div
          data-testid="ch3-attempts-grid"
          className="grid grid-cols-5 sm:grid-cols-10 md:grid-cols-12 gap-2 min-h-[5.5rem] content-start"
          aria-label={`شبکه ${formatFaNumber(attemptCount)} تلاش مستقل با ${formatFaNumber(hitIndices.length)} موفقیت`}
        >
          {outcomes.map((item, idx) => {
            const isNew = !reducedMotion && idx >= animatedFrom;
            return (
              <div
                key={`${runNumber}-${item.index1Based}`}
                data-outcome={item.isHit ? 'hit' : 'miss'}
                title={
                  item.isHit
                    ? `تلاش ${formatFaNumber(item.index1Based)}: موفق (${formatFaNumber(item.rolledValue)} از ${formatFaNumber(preset.denominator)})`
                    : `تلاش ${formatFaNumber(item.index1Based)}: نشد (${formatFaNumber(item.rolledValue)} از ${formatFaNumber(preset.denominator)})`
                }
                className={`flex flex-col items-center justify-center rounded-lg h-11 sm:h-11 text-[11px] font-mono transition-colors select-none ${
                  isNew ? 'animate-tile-pop' : ''
                } ${
                  item.isHit
                    ? 'bg-amber-400 text-slate-950 font-bold ring-2 ring-amber-300/60'
                    : 'bg-[#111726] border border-slate-800/80 text-slate-500'
                }`}
              >
                {item.isHit ? (
                  <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                ) : (
                  <span aria-hidden="true" className="leading-none">·</span>
                )}
                <span className="text-[10px] leading-tight tabular-nums mt-0.5">
                  {formatFaNumber(item.index1Based)}
                </span>
              </div>
            );
          })}
        </div>

        {/* Dual-coded legend + live observation */}
        <div className="border-t border-slate-800/70 pt-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <p className="text-sm text-[#F4F1EA] leading-relaxed">{liveNarrative}</p>
          <div className="flex items-center gap-3 text-xs text-[#939CAD] shrink-0">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-amber-400 text-slate-950" aria-hidden="true">
                <Star className="h-2.5 w-2.5 fill-current" />
              </span>
              <span>موفق</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-[#111726] border border-slate-700 text-slate-500" aria-hidden="true">
                ·
              </span>
              <span>نشد</span>
            </span>
          </div>
        </div>
      </section>

      {attemptCount >= MAX_VISIBLE_ATTEMPTS && (
        <InstructionHint>
          سقف نمایشِ این صحنه {formatFaNumber(MAX_VISIBLE_ATTEMPTS)} مربع است تا خوانا بماند؛ در صحنه‌های بعدی با عددهای خیلی بزرگ‌تر کار می‌کنیم.
        </InstructionHint>
      )}

      <ProgressiveReveal show={hasAddedAttempts && attemptCount >= 10} reducedMotion={reducedMotion}>
        <DiscoveryHighlight
          tone="active"
          title="تلاش‌های قبلی پاک نشدند — فقط جمعِ فرصت‌ها بزرگ‌تر شد"
        >
          <p>
            دقت کن هر بار که مربع‌های تازه اضافه کردی، نتیجه مربع‌های قبلی ثابت ماند. یک اتفاقِ کم‌احتمال همچنان در هر تک‌تلاش نادر است، اما در مجموعِ ده‌ها فرصت، دیده شدنش دیگر عجیب نیست.
          </p>
          <p className="text-xs text-[#939CAD] mt-1.5">
            این مربع‌ها با مولد شبه‌تصادفیِ تکرارپذیر (بذر <span className="type-mono-num text-[#C7CDD8]">{experiment.seed}</span>) ساخته می‌شوند تا آزمایش‌های مستقل و یکنواخت را شبیه‌سازی کنند.
          </p>
        </DiscoveryHighlight>
      </ProgressiveReveal>

      <SceneContinue
        label={sceneMeta.continueLabel ?? 'مقایسه دقیقِ شانسِ دیدن و ندیدن'}
        variant={hasAddedAttempts ? 'primary' : 'subtle'}
        promptText={
          <span>
            حالا ببینیم روی کاغذ، با هر تعداد تلاش چه سهمی از کفه به نفعِ «دست‌کم یک بار» برمی‌گردد.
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

export default Ch3InfOpportunitiesScene;
