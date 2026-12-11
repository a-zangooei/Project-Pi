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
    questionTitle: 'اگر اتفاقی کم‌احتمال باشد، تکرارِ آزمایش چه چیزی را عوض می‌کند؟',
    sceneIds: [
      'ch3-inf-challenge',
      'ch3-inf-opportunities',
      'ch3-inf-result',
      'ch3-inf-boundary',
      'ch3-inf-doorway',
    ],
  },
  {
    id: 'ch4-infinite-random',
    stepNumber: 5,
    lessonNumber: 4,
    shortTitle: 'الگوها در دنباله بی‌نهایت',
    questionTitle: 'اگر دنباله رقم‌های تصادفی تا بی‌نهایت ادامه یابد، آیا هر الگویی ظاهر می‌شود؟',
    sceneIds: [
      'ch4-stream-intro',
      'ch4-stream-search',
      'ch4-stream-rare',
      'ch4-stream-meaning',
      'ch4-stream-discovery',
    ],
  },
  {
    id: 'ch5-pi',
    stepNumber: 6,
    lessonNumber: 5,
    shortTitle: 'نوبت عدد پی',
    questionTitle: 'گفته می‌شود الگوهای زیادی در رقم‌های عدد پی پیدا می‌شوند؛ می‌توانیم خودمان بررسیش کنیم؟',
    sceneIds: [
      'ch5-pi-choose',
      'ch5-pi-scan',
      'ch5-pi-found',
      'ch5-pi-missing',
      'ch5-pi-limits',
    ],
  },
  {
    id: 'ch6-meaning',
    stepNumber: 7,
    lessonNumber: 6,
    shortTitle: 'الگو در برابر معنا',
    questionTitle: 'اگر در یک دنباله بسیار بزرگ الگوهای آشنا پیدا کنیم، آیا این یعنی حاوی پیام است؟',
    sceneIds: [
      'ch6-meaning-familiar',
      'ch6-meaning-multiple',
      'ch6-meaning-factory',
      'ch6-meaning-message',
      'ch6-meaning-finale',
    ],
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
    id: 'ch3-inf-challenge',
    chapterId: 'ch3-infinity',
    orderInChapter: 1,
    title: 'چالش یک اتفاق کم‌احتمال',
    prompt: 'اگر اتفاقی کم‌احتمال باشد، حدس می‌زنی چند تلاش لازم باشد تا یک بار ببینیش؟',
    presentation: 'centered',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'بیایید در عمل امتحانش کنیم',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch3-inf-opportunities',
    chapterId: 'ch3-infinity',
    orderInChapter: 2,
    title: 'فرصت‌های بیشتر روی صحنه',
    prompt: 'هر تلاشِ مستقل فقط یک فرصتِ تازه است؛ با اضافه کردن فرصت‌ها چه می‌بینی؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'مقایسه دقیقِ شانسِ دیدن و ندیدن',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch3-inf-result',
    chapterId: 'ch3-infinity',
    orderInChapter: 3,
    title: 'نتیجه غافلگیرکننده تکرار',
    prompt: 'تعداد تلاش‌ها چگونه کفه احتمالِ «دست‌کم یک بار» را سنگین‌تر می‌کند؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'تا کجا می‌توان این احتمال را بالا برد؟',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch3-inf-boundary',
    chapterId: 'ch3-infinity',
    orderInChapter: 4,
    title: 'مرزی که شکسته نمی‌شود',
    prompt: 'آیا با بیشتر کردنِ تعداد تلاش‌ها بالاخره اتفاق حتماً رخ می‌دهد؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'یک قدم جلوتر از عددهای بزرگ',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch3-inf-doorway',
    chapterId: 'ch3-infinity',
    orderInChapter: 5,
    title: 'آستانه بی‌نهایت',
    prompt: 'چه می‌شود اگر آزمایش هیچ‌وقت متوقف نشود؟',
    presentation: 'centered',
    completionMode: 'explicit',
    canRevisit: true,
    supportsReset: false,
    continueLabel: 'باز کردن جریانِ رقم‌های تصادفی',
    hideDefaultFooterNext: true,
    transition: { effect: 'fade', durationMs: 280 },
  },
  {
    id: 'ch4-stream-intro',
    chapterId: 'ch4-infinite-random',
    orderInChapter: 1,
    title: 'جریانی که ادامه دارد',
    prompt: 'رقم‌های تصادفی یکی‌یکی از راه می‌رسند؛ دنبال چه الگویی بگردیم؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'شروع جستجو در جریان ارقام',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch4-stream-search',
    chapterId: 'ch4-infinite-random',
    orderInChapter: 2,
    title: 'شکار الگو در میان ارقام',
    prompt: 'وقتی دنباله جلوتر می‌رود، الگوی انتخابی تو کی سر و کله‌اش پیدا می‌شود؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'حالا سراغ یک الگوی نادرتر برویم',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch4-stream-rare',
    chapterId: 'ch4-infinite-random',
    orderInChapter: 3,
    title: 'آزمونِ الگوهای غیرمعمول',
    prompt: 'برای یک الگوی بلندتر یا خاص‌تر، به نظرت چقدر باید صبر کنیم؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'پس بی‌نهایت واقعاً به چه معناست؟',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch4-stream-meaning',
    chapterId: 'ch4-infinite-random',
    orderInChapter: 4,
    title: 'بی‌نهایت دقیقاً یعنی چه؟',
    prompt: 'فرقِ یک دنباله خیلی بلند با یک دنباله بی‌نهایتِ ریاضی چیست؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'جمع‌بندی و یک پرسش مهم',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch4-stream-discovery',
    chapterId: 'ch4-infinite-random',
    orderInChapter: 5,
    title: 'کشفِ بزرگ — و یک علامت سؤال',
    prompt: 'تفاوت دنیای متناهی و بی‌نهایت را در عمل بسنج.',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'حالا نوبت بررسی عدد π است',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch5-pi-choose',
    chapterId: 'ch5-pi',
    orderInChapter: 1,
    title: 'الگویت را انتخاب کن',
    prompt: 'دوست داری چه عددی را درون رقم‌های عدد π پیدا کنی؟',
    presentation: 'centered',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'شروع جستجو در رقم‌های π',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch5-pi-scan',
    chapterId: 'ch5-pi',
    orderInChapter: 2,
    title: 'در حال بررسی عدد پی',
    prompt: 'بخش متناهی و واقعی از ارقام عدد π را رقم‌به‌رقم بگردیم.',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'دیدن نتیجه بررسی',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch5-pi-found',
    chapterId: 'ch5-pi',
    orderInChapter: 3,
    title: 'پیدا شد!',
    prompt: 'پیدا شدن یک الگو در ارقام بررسی‌شده دقیقاً چه چیزی را نشان می‌دهد؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'اما اگر الگویی پیدا نشود چه؟',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch5-pi-missing',
    chapterId: 'ch5-pi',
    orderInChapter: 4,
    title: 'اگر پیدایش نکردیم چه؟',
    prompt: 'فرقِ «در این بخش پیدا نشد» با «در عدد پی وجود ندارد» چیست؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'مرزِ بررسی ما کجاست؟',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch5-pi-limits',
    chapterId: 'ch5-pi',
    orderInChapter: 5,
    title: 'مرزِ جستجوی ما',
    prompt: 'چه چیزهایی درباره عدد π مشاهده شده‌اند، چه حدس زده می‌شوند و چه ثابت شده‌اند؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'ادامه: آیا این الگوها معنا دارند؟',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch6-meaning-familiar',
    chapterId: 'ch6-meaning',
    orderInChapter: 1,
    title: 'یک چیزِ آشنا',
    prompt: 'اگر تاریخ تولدت را وسط رقم‌های عدد π پیدا کنی، چقدر غافلگیر می‌شوی؟',
    presentation: 'centered',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'واقعاً دنبال چند چیز می‌گردیم؟',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch6-meaning-multiple',
    chapterId: 'ch6-meaning',
    orderInChapter: 2,
    title: 'دنبال چند چیز می‌گردیم؟',
    prompt: 'وقتی به‌جای یک عدد، ده‌ها الگوی آشنا را قبول می‌کنیم چه اتفاقی می‌افتد؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'ورود به کارخانه شگفتی',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch6-meaning-factory',
    chapterId: 'ch6-meaning',
    orderInChapter: 3,
    title: 'کارخانه شگفتی',
    prompt: 'در یک رشته تصادفیِ ساده چند الگوی «جالب» پیدا می‌شود؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'آیا این الگوها یک پیام‌اند؟',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch6-meaning-message',
    chapterId: 'ch6-meaning',
    orderInChapter: 4,
    title: 'آیا این یک پیام است؟',
    prompt: 'بین «وجود یک الگو» و «رمزگذاری عمدی» چند پله فاصله است؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'بررسی پرونده پایانی',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch6-meaning-finale',
    chapterId: 'ch6-meaning',
    orderInChapter: 5,
    title: 'داوری نهایی',
    prompt: 'اگر کسی بگوید پیامی شخصی درون رقم‌های پی پیدا کرده، چه نتیجه‌ای دقیق است؟',
    presentation: 'centered',
    completionMode: 'explicit',
    canRevisit: true,
    supportsReset: true,
    hideDefaultFooterNext: true,
    transition: { effect: 'fade', durationMs: 280 },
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
