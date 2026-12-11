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
    shortTitle: 'بی‌نهایت و الگوها',
    questionTitle: 'آیا بی‌نهایت یعنی همه‌چیز؟',
    sceneIds: [
      'ch1-endless-sequence',
      'ch1-compare-patterns',
      'ch1-discover-difference',
      'ch1-chapter-wrap',
    ],
  },
  {
    id: 'ch2-digits',
    stepNumber: 3,
    lessonNumber: 2,
    shortTitle: 'تصادف و تکرار',
    questionTitle: 'چه چیزی باعث می‌شود یک الگو ظاهر شود؟',
    sceneIds: [
      'ch2-dice-rolls',
      'ch2-binary-search',
      'ch2-longer-sequence',
      'ch2-always-appear',
      'ch2-chapter-wrap',
    ],
  },
  {
    id: 'ch3-infinity',
    stepNumber: 4,
    lessonNumber: 3,
    shortTitle: 'چقدر باید صبر کنیم؟',
    questionTitle: 'اگر یک دنباله واقعاً تصادفی باشد، چه اتفاقی برای الگوهای کوتاه و بلند می‌افتد؟',
    sceneIds: [
      'ch3-wait-single-digit',
      'ch3-wait-multi-digit',
      'ch3-wait-rare-ladder',
      'ch3-wait-finite-limits',
    ],
  },
  {
    id: 'ch4-infinite-random',
    stepNumber: 5,
    lessonNumber: 4,
    shortTitle: 'در دنباله تصادفی چه پنهان است؟',
    questionTitle: 'اگر یک دنباله تصادفی یکنواخت هیچ‌وقت تمام نشود، آیا هر الگویی در آن پیدا می‌شود؟',
    sceneIds: [
      'ch4-hidden-message',
      'ch4-hidden-all-patterns',
      'ch4-hidden-infinite-secret',
      'ch4-hidden-prob-one',
    ],
  },
  {
    id: 'ch5-pi',
    stepNumber: 6,
    lessonNumber: 5,
    shortTitle: 'آیا π همه‌چیز را دارد؟',
    questionTitle: 'آیا ارقام عدد π هم مثل یک دنبالهٔ تصادفی رفتار می‌کنند؟',
    sceneIds: [
      'ch5-pi-revisit',
      'ch5-pi-vs-random',
      'ch5-pi-choose',
      'ch5-pi-scan',
      'ch5-pi-found',
      'ch5-pi-missing',
      'ch5-pi-limits',
      'ch5-pi-all-numbers',
      'ch5-pi-normality-question',
      'ch5-pi-visual-compare',
      'ch5-pi-unknown-wrap',
    ],
  },
  {
    id: 'ch6-meaning',
    stepNumber: 7,
    lessonNumber: 6,
    shortTitle: 'آیا همه‌چیز در π پنهان است؟',
    questionTitle: 'آیا کلمه، شماره، جمله یا یک کتاب در π وجود دارد — و اگر پیدا شد یعنی پیام دارد؟',
    sceneIds: [
      'ch6-hidden-number',
      'ch6-hidden-encoding',
      'ch6-hidden-word',
      'ch6-hidden-sentence',
      'ch6-hidden-conversation',
      'ch6-hidden-book',
      'ch6-hidden-meaning',
      'ch6-hidden-wrap',
    ],
  },
  {
    id: 'ch7-final-lab',
    stepNumber: 8,
    lessonNumber: 7,
    shortTitle: 'آزمایشگاه نهایی',
    questionTitle: 'خودت آزمایش کن، مقایسه کن و به شش چالش نهایی پاسخ بده',
    sceneIds: [
      'lab-hub',
      'lab-compare',
      'lab-challenge',
      'lab-conclusion',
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
    continueLabel: 'شروع با یک دنبالهٔ بی‌پایان',
    hideDefaultFooterNext: true,
    transition: { effect: 'fade', durationMs: 220 },
  },
  {
    id: 'ch1-endless-sequence',
    chapterId: 'ch1-coin',
    orderInChapter: 1,
    title: 'یک دنبالهٔ بی‌پایان',
    prompt: 'این دنباله تا کجا ادامه دارد؟',
    presentation: 'centered',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'بریم امتحانش کنیم',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch1-compare-patterns',
    chapterId: 'ch1-coin',
    orderInChapter: 2,
    title: 'آیا همهٔ الگوها وجود دارند؟',
    prompt: 'دو دنبالهٔ بی‌پایان را کنار هم بگذار و دنبال الگوهای ساده بگرد.',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'ببینیم فرقشان چیست',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch1-discover-difference',
    chapterId: 'ch1-coin',
    orderInChapter: 3,
    title: 'کشف تفاوت',
    prompt: 'اگر هر دو بی‌نهایت‌اند، چرا الگوهایشان فرق دارد؟',
    presentation: 'centered',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'جمع‌بندی فصل اول',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch1-chapter-wrap',
    chapterId: 'ch1-coin',
    orderInChapter: 4,
    title: 'جمع‌بندی فصل اول',
    prompt: 'پس برای اینکه همهٔ الگوها در یک دنباله پیدا شوند، فقط بی‌نهایت بودن کافی است؟',
    presentation: 'centered',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'فصل ۲: پس چه چیزی الگو می‌سازد؟',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch2-dice-rolls',
    chapterId: 'ch2-digits',
    orderInChapter: 1,
    title: 'انداختن تاس',
    prompt: 'اگر تاس را بارها بیندازیم، بالاخره عدد ۶ ظاهر می‌شود؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'حالا دنبال یک الگو بگردیم',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch2-binary-search',
    chapterId: 'ch2-digits',
    orderInChapter: 2,
    title: 'دنبال یک الگو بگرد',
    prompt: 'فکر می‌کنی الگوی 111 در این دنباله پیدا می‌شود؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'ببینیم طولانی‌تر کردن چه می‌کند',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch2-longer-sequence',
    chapterId: 'ch2-digits',
    orderInChapter: 3,
    title: 'طولانی‌تر شدن دنباله',
    prompt: 'وقتی دنباله را طولانی‌تر کنیم، چه عوض می‌شود؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'اگر هیچ‌وقت متوقف نشود چه؟',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch2-always-appear',
    chapterId: 'ch2-digits',
    orderInChapter: 4,
    title: 'آیا همیشه پیدا می‌شود؟',
    prompt: 'اگر یک دنبالهٔ تصادفی را بی‌نهایت ادامه بدهیم، آیا هر الگوی محدود بالاخره پیدا می‌شود؟',
    presentation: 'centered',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'جمع‌بندی فصل دوم',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch2-chapter-wrap',
    chapterId: 'ch2-digits',
    orderInChapter: 5,
    title: 'جمع‌بندی فصل دوم',
    prompt: 'کدام‌یک ممکن است همهٔ الگوهای محدود را در خود داشته باشد؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'فصل ۳: چقدر باید منتظر بمانیم؟',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch3-wait-single-digit',
    chapterId: 'ch3-infinity',
    orderInChapter: 1,
    title: 'پیدا کردن یک عدد',
    prompt: 'فکر می‌کنی برای پیدا کردن این رقم چقدر باید صبر کنیم؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'حالا یک عدد چندرقمی پیدا کن',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch3-wait-multi-digit',
    chapterId: 'ch3-infinity',
    orderInChapter: 2,
    title: 'حالا یک عدد چندرقمی پیدا کن!',
    prompt: 'پیدا کردن یک رقم با پیدا کردن یک عدد سه‌رقمی چه فرقی دارد؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'سراغ الگوی کمیاب‌تر برویم',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch3-wait-rare-ladder',
    chapterId: 'ch3-infinity',
    orderInChapter: 3,
    title: 'الگوی کمیاب',
    prompt: 'با اضافه‌شدن هر رقم به الگو، چقدر بیشتر باید منتظر بمانیم؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'اگر پیدا نشد چه نتیجه‌ای بگیریم؟',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch3-wait-finite-limits',
    chapterId: 'ch3-infinity',
    orderInChapter: 4,
    title: 'آیا بیشتر منتظر ماندن کافی است؟',
    prompt: 'اگر الگوی موردنظر را پیدا نکردیم، یعنی هیچ‌وقت پیدا نمی‌شود؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'فصل ۴: در یک دنباله تصادفی چه چیزی پنهان است؟',
    hideDefaultFooterNext: true,
    transition: { effect: 'fade', durationMs: 260 },
  },
  {
    id: 'ch4-hidden-message',
    chapterId: 'ch4-infinite-random',
    orderInChapter: 1,
    title: 'یک پیام کوتاه بساز',
    prompt: 'آیا ممکن است این الگو بالاخره در دنباله ظاهر شود؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'همه الگوها چطور؟',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch4-hidden-all-patterns',
    chapterId: 'ch4-infinite-random',
    orderInChapter: 2,
    title: 'همه الگوها چطور؟',
    prompt: 'آیا الگوهای منظم و خاص با ترکیب‌های معمولی فرقی دارند؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'راز دنباله بی‌نهایت تصادفی',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch4-hidden-infinite-secret',
    chapterId: 'ch4-infinite-random',
    orderInChapter: 3,
    title: 'راز دنباله بی‌نهایت تصادفی',
    prompt: 'اگر این دنباله واقعاً تصادفی باشد و هیچ‌وقت تمام نشود، آیا همه الگوهای محدود در آن ظاهر می‌شوند؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'یک پرسش ظریف درباره احتمال یک',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch4-hidden-prob-one',
    chapterId: 'ch4-infinite-random',
    orderInChapter: 4,
    title: 'آیا احتمال یک یعنی قطعیت؟',
    prompt: 'احتمال یک یعنی از نظر منطقی هیچ حالت دیگری ممکن نیست؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'حالا نوبت بررسی عدد π است',
    hideDefaultFooterNext: true,
    transition: { effect: 'fade', durationMs: 260 },
  },
  {
    id: 'ch5-pi-revisit',
    chapterId: 'ch5-pi',
    orderInChapter: 1,
    title: 'π را دوباره ببینیم',
    prompt: 'فکر می‌کنی این دنباله با دنبالهٔ تصادفی چه تفاوتی دارد؟',
    presentation: 'centered',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'مقایسه با دنبالهٔ تصادفی',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch5-pi-vs-random',
    chapterId: 'ch5-pi',
    orderInChapter: 2,
    title: 'آیا π تصادفی است؟',
    prompt: 'اگر هر دو را کنار هم بگذاریم، آیا تفاوتشان در آزمایش زنده دیده می‌شود؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'انتخاب و جستجوی الگو در π',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch5-pi-choose',
    chapterId: 'ch5-pi',
    orderInChapter: 3,
    title: 'انتخاب الگو در عدد π',
    prompt: 'دوست داری چه عددی را درون ۱۰۰٬۰۰۰ رقم اول عدد π پیدا کنی؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'شروع بررسی زنده در ارقام π',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch5-pi-scan',
    chapterId: 'ch5-pi',
    orderInChapter: 4,
    title: 'بررسی زندهٔ ارقام π',
    prompt: 'موتور جستجو با حرکت روی ارقام واقعی اعشار π دنبال الگوی تو می‌گردد.',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'مشاهدهٔ نتیجهٔ جستجو',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch5-pi-found',
    chapterId: 'ch5-pi',
    orderInChapter: 5,
    title: 'مشاهدهٔ الگوی پیدا‌شده',
    prompt: 'پیدا شدنِ یک الگو در برش متناهی π چه چیزی را نشان می‌دهد و چه چیزی را نه؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'اگر الگویی پیدا نشود چه؟',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch5-pi-missing',
    chapterId: 'ch5-pi',
    orderInChapter: 6,
    title: 'اگر پیدا نشود چه؟',
    prompt: 'چرا پیدا نشدن در ۱۰۰٬۰۰۰ رقم اول به معنای وجود نداشتن در کل π نیست؟',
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
    orderInChapter: 7,
    title: 'مرز بررسی و دانش ما',
    prompt: 'تفاوت مشاهدهٔ محدود، فرضیهٔ علمی و اثبات ریاضی دربارهٔ عدد π چیست؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'جستجوی آزاد در ۱۰۰٬۰۰۰ رقم π',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch5-pi-all-numbers',
    chapterId: 'ch5-pi',
    orderInChapter: 8,
    title: 'آیا همه اعداد در π وجود دارند؟',
    prompt: 'خودت الگوهای پیشنهادی یا عدد دلخواهت را در ۱۰۰٬۰۰۰ رقم اول بعد از ممیز جستجو کن.',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'یک سؤال بزرگ‌تر دربارهٔ بی‌نهایتِ π',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch5-pi-normality-question',
    chapterId: 'ch5-pi',
    orderInChapter: 9,
    title: 'یک سؤال بزرگ‌تر',
    prompt: 'آیا ممکن است تمام رشته‌های محدود ارقام، در π وجود داشته باشند؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'مقایسهٔ بصری و آماری با دنبالهٔ تصادفی',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch5-pi-visual-compare',
    chapterId: 'ch5-pi',
    orderInChapter: 10,
    title: 'آیا π می‌تواند شبیه دنبالهٔ تصادفی باشد؟',
    prompt: 'اگر فراوانی ارقام ۰ تا ۹ را در ده‌ها هزار رقم بشماریم چه می‌بینیم؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'جمع‌بندی: مرز دانسته‌های ما',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch5-pi-unknown-wrap',
    chapterId: 'ch5-pi',
    orderInChapter: 11,
    title: 'چیزی که هنوز نمی‌دانیم',
    prompt: 'چه چیزهایی دربارهٔ عدد π اثبات شده، چه مشاهده شده و چه هنوز ناشناخته است؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'فصل ۶: آیا این الگوها معنا دارند؟',
    hideDefaultFooterNext: true,
    transition: { effect: 'fade', durationMs: 260 },
  },
  {
    id: 'ch6-hidden-number',
    chapterId: 'ch6-meaning',
    orderInChapter: 1,
    title: 'آیا شماره من در π هست؟',
    prompt: 'اگر شماره‌ای را در ارقام π پیدا کنیم، آیا این اتفاق عجیب است؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'از عدد به کلمه',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch6-hidden-encoding',
    chapterId: 'ch6-meaning',
    orderInChapter: 2,
    title: 'از عدد به کلمه',
    prompt: 'چطور می‌توان حروف را با یک قرارداد ثابت به عدد تبدیل کرد؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'جستجوی یک کلمه در π',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch6-hidden-word',
    chapterId: 'ch6-meaning',
    orderInChapter: 3,
    title: 'پیام کوتاه در π',
    prompt: 'حالا ببین آیا کلمه یا عبارت کوتاه تو در ۱۰۰٬۰۰۰ رقم π پیدا می‌شود.',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'یک جملهٔ کامل چطور؟',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch6-hidden-sentence',
    chapterId: 'ch6-meaning',
    orderInChapter: 4,
    title: 'یک جمله کامل چطور؟',
    prompt: 'اگر تک‌تک کلمه‌ها پیدا شوند، آیا کل جمله به‌صورت پیوسته آنجاست؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'آیا یک مکالمه هم ممکن است؟',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch6-hidden-conversation',
    chapterId: 'ch6-meaning',
    orderInChapter: 5,
    title: 'یک مکالمه چطور؟',
    prompt: 'وقتی یک گفت‌وگو را با ترتیب دقیق کنار هم می‌گذاریم چه می‌شود؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'یک کتاب کامل چطور؟',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch6-hidden-book',
    chapterId: 'ch6-meaning',
    orderInChapter: 6,
    title: 'یک کتاب کامل چطور؟',
    prompt: 'اگر یک کتاب را به رشتهٔ عددی تبدیل کنیم، چرا جستجوی واقعی آن اینجا شدنی نیست؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'آیا این یعنی پیام پنهان است؟',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch6-hidden-meaning',
    chapterId: 'ch6-meaning',
    orderInChapter: 7,
    title: 'آیا این یعنی π می‌خواسته پیامی بگوید؟',
    prompt: 'بین وجود یک رشته، تفسیر انسانی و قصد پیام چه فرقی است؟',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'جمع‌بندی فصل ۶ و کل پروژه',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'ch6-hidden-wrap',
    chapterId: 'ch6-meaning',
    orderInChapter: 8,
    title: 'جمع‌بندی پایانی',
    prompt: 'پیدا شدن یک رشته در ارقام π واقعاً چه چیزی را ثابت می‌کند و چه چیزی را نه؟',
    presentation: 'centered',
    completionMode: 'explicit',
    canRevisit: true,
    supportsReset: true,
    hideDefaultFooterNext: true,
    continueLabel: 'ورود به آزمایشگاه و چالش نهایی',
    transition: { effect: 'fade', durationMs: 280 },
  },
  {
    id: 'lab-hub',
    chapterId: 'ch7-final-lab',
    orderInChapter: 1,
    title: 'خودت امتحان کن',
    prompt: 'یکی از چهار آزمایش مستقل را انتخاب کن و آزادانه امتحان کن.',
    presentation: 'stage',
    completionMode: 'interaction',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'ادامه: مقایسهٔ آزمایش‌ها',
    hideDefaultFooterNext: true,
    transition: { effect: 'fade', durationMs: 220 },
  },
  {
    id: 'lab-compare',
    chapterId: 'ch7-final-lab',
    orderInChapter: 2,
    title: 'مقایسهٔ آزمایش‌ها',
    prompt: 'چرا نمی‌توان نتیجه یک دنباله تصادفی را مستقیماً به π تعمیم داد؟',
    presentation: 'stage',
    completionMode: 'immediate',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'مرحلهٔ بعد: چالش نهایی با سارا',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'lab-challenge',
    chapterId: 'ch7-final-lab',
    orderInChapter: 3,
    title: 'چالش نهایی با سارا',
    prompt: 'به شش پرسش گفت‌وگویی سارا بهترین توضیح ممکن را بده.',
    presentation: 'centered',
    completionMode: 'explicit',
    canRevisit: true,
    supportsReset: true,
    continueLabel: 'مشاهدهٔ نتیجه‌گیری نهایی',
    hideDefaultFooterNext: true,
    transition: { effect: 'slide', durationMs: 240 },
  },
  {
    id: 'lab-conclusion',
    chapterId: 'ch7-final-lab',
    orderInChapter: 4,
    title: 'نتیجه‌گیری نهایی پروژه',
    prompt: 'در این سفر چه کشف کردیم و کدام پرسش هنوز باز است؟',
    presentation: 'centered',
    completionMode: 'immediate',
    canRevisit: true,
    supportsReset: false,
    hideDefaultFooterNext: true,
    transition: { effect: 'fade', durationMs: 260 },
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
