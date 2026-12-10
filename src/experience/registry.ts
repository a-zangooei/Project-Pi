/**
 * Pure Experience Registry (Chapters & Scenes)
 *
 * Framework-agnostic registry so both the React UI and Node.js unit tests
 * can query chapters, scenes, order, and adjacency deterministically.
 */

import type { ChapterDefinition, ChapterId, SceneId, SceneMetadata } from './types';

export interface SceneRegistry {
  readonly chapters: readonly ChapterDefinition[];
  readonly scenes: readonly SceneMetadata[];
  getChapterById(chapterId: ChapterId): ChapterDefinition | undefined;
  getChapterByStep(stepNumber: number): ChapterDefinition | undefined;
  getSceneById(sceneId: SceneId): SceneMetadata | undefined;
  getScenesForChapter(chapterId: ChapterId): readonly SceneMetadata[];
  getFirstSceneOfChapter(chapterId: ChapterId): SceneMetadata | undefined;
  getFirstSceneOfStep(stepNumber: number): SceneMetadata | undefined;
  getNextScene(sceneId: SceneId): SceneMetadata | undefined;
  getPrevScene(sceneId: SceneId): SceneMetadata | undefined;
  getSceneGlobalIndex(sceneId: SceneId): number;
  getScenePositionInChapter(sceneId: SceneId): { index: number; total: number };
  isValidSceneId(sceneId: string): sceneId is SceneId;
}

export const CHAPTER_DEFINITIONS: readonly ChapterDefinition[] = [
  {
    id: 'ch0-opening',
    stepNumber: 1,
    lessonNumber: 0,
    shortTitle: 'پرسش آغازین',
    questionTitle: 'آیا تاریخ تولد شما ممکن است در عددهای تصادفی پیدا شود؟',
    sceneIds: ['ch0-opening-main'],
  },
  {
    id: 'ch1-coin',
    stepNumber: 2,
    lessonNumber: 1,
    shortTitle: 'اتفاق نادر و سکه',
    questionTitle: 'چرا اتفاق نادر، غیرممکن نیست؟',
    sceneIds: [
      'ch1-coin-prediction',
      'ch1-coin-experiment',
      'ch1-coin-scale',
    ],
  },
  {
    id: 'ch2-digits',
    stepNumber: 3,
    lessonNumber: 2,
    shortTitle: 'تکرار و دنباله ارقام',
    questionTitle: 'با تکرار آزمایش و طولانی‌تر شدن دنباله چه عوض می‌شود؟',
    sceneIds: [
      'ch2-digits-windows',
      'ch2-digits-scale',
      'ch2-digits-overlap',
    ],
  },
  {
    id: 'ch3-infinity',
    stepNumber: 4,
    lessonNumber: 3,
    shortTitle: 'معنای بی‌نهایت',
    questionTitle: 'بی‌نهایت دقیقاً چه چیزی را تغییر می‌دهد؟',
    sceneIds: ['ch3-infinity-main'],
  },
  {
    id: 'ch4-infinite-random',
    stepNumber: 5,
    lessonNumber: 4,
    shortTitle: 'الگوها در دنباله بی‌نهایت',
    questionTitle: 'آیا هر الگویی در یک دنباله تصادفی بی‌نهایت ظاهر می‌شود؟',
    sceneIds: ['ch4-infinite-random-main'],
  },
  {
    id: 'ch5-pi',
    stepNumber: 6,
    lessonNumber: 5,
    shortTitle: 'نوبت عدد پی',
    questionTitle: 'درباره ارقام عدد پی چه می‌دانیم و چه نمی‌دانیم؟',
    sceneIds: ['ch5-pi-main'],
  },
  {
    id: 'ch6-meaning',
    stepNumber: 7,
    lessonNumber: 6,
    shortTitle: 'الگو در برابر معنا',
    questionTitle: 'چرا پیدا شدن یک الگو نشانه پیام پنهان نیست؟',
    sceneIds: ['ch6-meaning-main'],
  },
];

export const SCENE_METADATA_LIST: readonly SceneMetadata[] = [
  {
    id: 'ch0-opening-main',
    chapterId: 'ch0-opening',
    orderInChapter: 1,
    title: 'پرسش آغازین',
    prompt: 'آیا تاریخ تولد شما ممکن است در عددهای تصادفی پیدا شود؟',
    presentation: 'centered',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'شروع با یک سکه معمولی',
    hideDefaultFooterNext: true,
    transition: { effect: 'fade', durationMs: 220 },
  },
  {
    id: 'ch1-coin-prediction',
    chapterId: 'ch1-coin',
    orderInChapter: 1,
    title: 'چالش پنج شیر',
    prompt: 'پنج بار پشت‌سرهم «شیر» آوردن چقدر نادر است؟',
    presentation: 'centered',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'سکه را دستت بگیر',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch1-coin-experiment',
    chapterId: 'ch1-coin',
    orderInChapter: 2,
    title: 'پرتاب سکه در عمل',
    prompt: 'آیا ۵ شیرِ پیاپی در دست خودمان هم رخ می‌دهد؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'حالا ده‌ها آزمایش را با هم ببینیم',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch1-coin-scale',
    chapterId: 'ch1-coin',
    orderInChapter: 3,
    title: 'فرصت‌های بیشتر، همان اتفاق نادر',
    prompt: 'وقتی به سکه فرصت‌های بیشتری بدهیم چه عوض می‌شود؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'ورود به دنیای ده رقم (۰ تا ۹)',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch2-digits-windows',
    chapterId: 'ch2-digits',
    orderInChapter: 1,
    title: 'پنجره‌های لغزان روی ارقام',
    prompt: 'جستجوگر چطور از میان رقم‌های ۰ تا ۹ الگو پیدا می‌کند؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'طول دنباله را بزرگ‌تر کنیم',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch2-digits-scale',
    chapterId: 'ch2-digits',
    orderInChapter: 2,
    title: 'طول دنباله و تکرار آزمایش',
    prompt: 'با طولانی‌تر شدن رشته، احتمال دیده شدن یک الگو چطور بالا می‌رود؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'یک معمای غافلگیرکننده',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch2-digits-overlap',
    chapterId: 'ch2-digits',
    orderInChapter: 3,
    title: 'معمای ۱۱۱ در برابر ۱۲۳',
    prompt: 'آیا همه الگوهای هم‌طول شانس برابری برای پیدا شدن دارند؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'حالا بی‌نهایت را وارد کنیم',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch3-infinity-main',
    chapterId: 'ch3-infinity',
    orderInChapter: 1,
    title: 'معنای بی‌نهایت',
    prompt: 'بی‌نهایت دقیقاً چه چیزی را تغییر می‌دهد؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'سراغ دنباله تصادفی بی‌نهایت',
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch4-infinite-random-main',
    chapterId: 'ch4-infinite-random',
    orderInChapter: 1,
    title: 'الگوها در دنباله بی‌نهایت',
    prompt: 'آیا هر الگویی در یک دنباله تصادفی بی‌نهایت ظاهر می‌شود؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'نوبت عدد پی است',
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch5-pi-main',
    chapterId: 'ch5-pi',
    orderInChapter: 1,
    title: 'نوبت عدد پی',
    prompt: 'درباره ارقام عدد پی چه می‌دانیم و چه نمی‌دانیم؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'جمع‌بندی: الگو یا معنا؟',
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch6-meaning-main',
    chapterId: 'ch6-meaning',
    orderInChapter: 1,
    title: 'الگو در برابر معنا',
    prompt: 'چرا پیدا شدن یک الگو نشانه پیام پنهان نیست؟',
    presentation: 'stage',
    completionMode: 'explicit',
    canRevisit: true,
    supportsReset: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
];

export function createSceneRegistry(
  chapters: readonly ChapterDefinition[],
  scenes: readonly SceneMetadata[]
): SceneRegistry {
  const chapterById = new Map<ChapterId, ChapterDefinition>();
  const chapterByStep = new Map<number, ChapterDefinition>();
  const sceneById = new Map<SceneId, SceneMetadata>();

  for (const ch of chapters) {
    if (chapterById.has(ch.id)) {
      throw new Error(`Duplicate chapter ID registered: ${ch.id}`);
    }
    if (chapterByStep.has(ch.stepNumber)) {
      throw new Error(`Duplicate chapter stepNumber registered: ${ch.stepNumber}`);
    }
    chapterById.set(ch.id, ch);
    chapterByStep.set(ch.stepNumber, ch);
  }

  for (const sc of scenes) {
    if (sceneById.has(sc.id)) {
      throw new Error(`Duplicate scene ID registered: ${sc.id}`);
    }
    if (!chapterById.has(sc.chapterId)) {
      throw new Error(`Scene "${sc.id}" references unknown chapter "${sc.chapterId}"`);
    }
    sceneById.set(sc.id, sc);
  }

  // Ordered flat scene list follows chapter order, then chapter.sceneIds order
  const orderedScenes: SceneMetadata[] = [];
  const indexById = new Map<SceneId, number>();

  for (const ch of [...chapters].sort((a, b) => a.stepNumber - b.stepNumber)) {
    for (const sId of ch.sceneIds) {
      const sc = sceneById.get(sId);
      if (!sc) {
        throw new Error(`Chapter "${ch.id}" references missing scene "${sId}"`);
      }
      if (sc.chapterId !== ch.id) {
        throw new Error(`Scene "${sId}" belongs to "${sc.chapterId}", not "${ch.id}"`);
      }
      indexById.set(sc.id, orderedScenes.length);
      orderedScenes.push(sc);
    }
  }

  return {
    chapters: [...chapters].sort((a, b) => a.stepNumber - b.stepNumber),
    scenes: orderedScenes,
    getChapterById: (chapterId) => chapterById.get(chapterId),
    getChapterByStep: (stepNumber) => chapterByStep.get(stepNumber),
    getSceneById: (sceneId) => sceneById.get(sceneId),
    getScenesForChapter: (chapterId) => {
      const ch = chapterById.get(chapterId);
      if (!ch) return [];
      return ch.sceneIds
        .map((id) => sceneById.get(id))
        .filter((s): s is SceneMetadata => s !== undefined);
    },
    getFirstSceneOfChapter: (chapterId) => {
      const ch = chapterById.get(chapterId);
      if (!ch || ch.sceneIds.length === 0) return undefined;
      return sceneById.get(ch.sceneIds[0]);
    },
    getFirstSceneOfStep: (stepNumber) => {
      const ch = chapterByStep.get(stepNumber);
      if (!ch || ch.sceneIds.length === 0) return undefined;
      return sceneById.get(ch.sceneIds[0]);
    },
    getNextScene: (sceneId) => {
      const idx = indexById.get(sceneId);
      if (idx === undefined || idx >= orderedScenes.length - 1) return undefined;
      return orderedScenes[idx + 1];
    },
    getPrevScene: (sceneId) => {
      const idx = indexById.get(sceneId);
      if (idx === undefined || idx <= 0) return undefined;
      return orderedScenes[idx - 1];
    },
    getSceneGlobalIndex: (sceneId) => indexById.get(sceneId) ?? -1,
    getScenePositionInChapter: (sceneId) => {
      const sc = sceneById.get(sceneId);
      if (!sc) return { index: 0, total: 0 };
      const ch = chapterById.get(sc.chapterId);
      if (!ch) return { index: 0, total: 0 };
      const idx = ch.sceneIds.indexOf(sceneId);
      return { index: idx === -1 ? 1 : idx + 1, total: ch.sceneIds.length };
    },
    isValidSceneId: (sceneId): sceneId is SceneId => sceneById.has(sceneId),
  };
}

export const defaultSceneRegistry: SceneRegistry = createSceneRegistry(
  CHAPTER_DEFINITIONS,
  SCENE_METADATA_LIST
);
