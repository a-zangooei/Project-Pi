# از تصادف تا بی‌نهایت (Project-Pi)

یک تجربهٔ آموزشی تعاملی، فارسی (راست‌به‌چپ) و کاملاً سمت کاربر دربارهٔ تصادف، احتمال، بی‌نهایت، ارقام واقعی عدد **π** و خطای معنا‌تراشی در الگوها.

تمام محاسبات، شبیه‌سازی‌ها و جست‌وجوهای عدد π به‌صورت محلی درون مرورگر انجام می‌شوند و هیچ عددی که کاربر وارد می‌کند (مثل تاریخ تولد) به سرور یا نشانی قابل‌اشتراک‌گذاری (URL) ارسال نمی‌شود.

---

## نمای کلی ساختار فعلی

پروژه اکنون بر پایهٔ یک معماری **صحنه‌محور** با **۷ فصل** و **۲۷ صحنهٔ تعاملی** (با بارگذاری تنبل / Lazy Loading) اجرا می‌شود:

| گام | شناسه فصل | تعداد صحنه | موضوع |
| :---: | :--- | :---: | :--- |
| ۱ | `ch0-opening` | ۱ | آغاز: یک عدد آشنا در دریای رقم‌ها |
| ۲ | `ch1-coin` | ۳ | سکه و خطای شهود |
| ۳ | `ch2-digits` | ۳ | از سکه تا پنجره‌های رقم و هم‌پوشانی (`111` و `123`) |
| ۴ | `ch3-infinity` | ۵ | بی‌نهایت چه چیزی را عوض می‌کند؟ |
| ۵ | `ch4-infinite-random` | ۵ | دنبالهٔ تصادفیِ بسیار طولانی |
| ۶ | `ch5-pi` | ۵ | بررسی واقعی ۱۰۰٬۰۰۰ رقم اولِ عدد π |
| ۷ | `ch6-meaning` | ۵ | الگو، معنا و تصادف (و جمع‌بندی مسیر) |

---

## نقشهٔ پوشه‌ها و فایل‌های کلیدی

```text
src/
├── experience/                 # هستهٔ مدیریت صحنه‌ها، پیشرفت و جریان روایت
│   ├── types.ts                # قراردادهای TypeScript برای فصل، صحنه و وضعیت
│   ├── registry.ts             # ثبت ۷ فصل و ۲۷ صحنه (مرجع اصلی مسیر)
│   ├── sceneComponents.ts      # نگاشت تنبل (React.lazy) شناسه‌های صحنه به کامپوننت‌ها
│   ├── flowEngine.ts           # منطق خالص حرکت جلو/عقب، تکمیل فصل و بازنشانی ایزوله
│   ├── persistence.ts          # ذخیره و بازیابی localStorage + مهاجرت از شناسه‌های قدیمی
│   ├── ExperienceContext.tsx   # Provider سراسری وضعیت و همگام‌سازی امن URL
│   ├── useBeatController.ts    # هوک نمایش تدریجی (Beat)
│   ├── storyFlow.ts            # منطق خالص نمایانی قالب ۶مرحله‌ای روایت
│   └── usePrefersReducedMotion.ts
├── components/
│   ├── stage/                  # لایهٔ مشترک و قالب‌های استاندارد فاز ۱
│   │   ├── index.ts            # نقطهٔ export یکپارچهٔ اجزای مشترک صحنه
│   │   ├── SceneStage.tsx      # قاب اصلی صحنه با گذارها و اعلان دسترس‌پذیری
│   │   ├── StoryScene.tsx      # قالب استاندارد ۶مرحله‌ای روایت (پرسش تا ادامه)
│   │   ├── ExperimentBox.tsx   # قاب استاندارد آزمایش‌های مستقل (ستونی / دوتکه)
│   │   ├── PiSearchBox.tsx     # جست‌وجوگر مشترک، صادقانه و تنبلِ عدد π
│   │   ├── CenteredDigitRibbon.tsx # نوار تک‌ردیفه و مرکزچین ارقام (LTR ایزوله)
│   │   ├── NarrativeBlock.tsx  # تیتر، متن کوتاه، ResultSummary و OptionalDeepDive («بیشتر بدانیم»)
│   │   ├── InteractionPrimitives.tsx # ChoiceGroup، DiscoveryHighlight، VisualComparison و…
│   │   └── ProgressiveReveal.tsx
│   ├── scenes/                 # کامپوننت صحنه‌های فصل‌های ۰ تا ۶ (ch0 .. ch6)
│   ├── Header.tsx              # سربرگ مینیمال + باز کردن تنظیمات بذر
│   ├── ChapterNav.tsx          # ناوبری فصل‌ها و نقطه‌های پیشرفت صحنه
│   ├── ExperimentDrawer.tsx    # کشوی بذر آزمایش، بازنشانی و اشتراک‌گذاری امن
│   ├── SceneErrorBoundary.tsx  # مرز بازیابی خطا برای هر صحنه
│   └── PiDigitMapCanvas.tsx    # نقشهٔ دوبعدی ۱۰۰٬۰۰۰ رقم π
├── lib/                        # موتورهای خالص ریاضی و ابزارها (جدا از React)
│   ├── prng.ts                 # مولّد تکرارپذیر cyrb128 + Mulberry32 (شامل shuffleDeterministic)
│   ├── probability.ts          # احتمال دقیق الگوی رقمی با اتوماتون KMP
│   ├── coinToss.ts             # احتمال و شبیه‌سازی رگبار سکه
│   ├── infinityLab.ts          # موتور فصل‌های ۳ و ۴ (فرصت‌های زیاد و جریان رقم)
│   ├── investigationLab.ts     # جست‌وجوی تک‌گذرهٔ محدوده‌محور π، describePiSearchOutcome و موتور فصل ۶
│   ├── piSearch.ts             # نرمال‌سازی ارقام فارسی/عربی، اعتبارسنجی و indexOf با هم‌پوشانی
│   ├── piChallenge.ts          # محاسبهٔ آمار تولد، معمای 111 و 123 و مختصات نقشهٔ π
│   ├── patterns.ts             # ساخت قالب‌های عددی تاریخ و توابع تقویم شمسی
│   ├── persianFormat.ts        # قالب‌بندی اعداد و درصدهای فارسی
│   └── urlState.ts             # سریال‌سازی و خواندن امن پارامترهای URL (فقط پیش‌تنظیم‌ها)
└── data/
    ├── piDigits.ts             # ۱۰۰٬۰۰۰ رقم واقعی بعد از ممیز عدد π (بستهٔ جدا و تنبل)
    ├── usePiDigits.ts          # هوک بارگذاری تنبل و کش‌شدهٔ فایل رقم‌های π
    └── piTeaser.ts             # برش کوتاه تأییدشده برای صحنهٔ آغازین
```

---

## راهنمای ساخت صحنه و آزمایش در فازهای بعدی

### ۱. ساخت یک صحنهٔ روایت ۶مرحله‌ای (`StoryScene`)
قالب `StoryScene` (قابل import از `src/components/stage`) جریان استاندارد زیر را با لحن ساده و صمیمی مدیریت می‌کند و نیازی به بازنویسی منطق نمایش تدریجی ندارد:

`پرسش ساده` ← `حدس اختیاری` ← `آزمایش کوتاه` ← `نتیجهٔ دیداری` ← `نکتهٔ کوتاه + بیشتر بدانیم` ← `ادامه / قبلی`

```tsx
import { ExperimentBox, StoryScene } from '../../stage';
import type { SceneComponentProps } from '../../../experience/types';

const MyScene: React.FC<SceneComponentProps<{ guess: string | null; beat: number }>> = ({
  sceneState,
  setSceneState,
  goNext,
  goPrev,
}) => (
  <StoryScene
    question="اگر یک سکه را ۲۰ بار بیندازیم، چه اتفاقی می‌افتد؟"
    prediction={{
      options: [
        { id: 'rare', label: 'بعید است ۴ شیر پشت‌سرهم بیاید' },
        { id: 'common', label: 'ممکن است راحت اتفاق بیفتد' },
      ],
      selectedId: sceneState.guess ?? null,
      onSelect: (guess) => setSceneState({ ...sceneState, guess }),
      columns: 2,
    }}
    beat={sceneState.beat}
    onBeatChange={(beat) => setSceneState({ ...sceneState, beat })}
    experiment={({ revealResult, revealDiscovery }) => (
      <ExperimentBox
        goal="ببینیم در ۲۰ پرتاب واقعی چه رگباری ساخته می‌شود"
        visual={<div>{/* نمایش دیداری سکه‌ها */}</div>}
        controls={
          <button
            type="button"
            onClick={() => {
              revealResult();
              revealDiscovery();
            }}
          >
            سکه‌ها را بینداز
          </button>
        }
        onReset={() => setSceneState({ guess: null, beat: 0 })}
      />
    )}
    discovery="با بیشتر شدن تعداد پرتاب‌ها، دیدن رگبارهای کوتاه خیلی عادی‌تر از چیزی است که فکر می‌کنیم."
    deepDive={<p>توضیح دقیق‌تر و اختیاری ریاضی فقط اینجا قرار می‌گیرد و به‌طور پیش‌فرض بسته است.</p>}
    onContinue={goNext}
    onBack={goPrev}
  />
);
```

اگر صحنه مرحلهٔ حدس نداشته باشد، کافی است prop `prediction` را ندهید تا کاربر مستقیم وارد مرحلهٔ آزمایش شود.

### ۲. افزودن صحنه به یک فصل
1. کامپوننت صحنه را در `src/components/scenes/chX/` بسازید.
2. فرادادهٔ صحنه را در `src/experience/registry.ts` ثبت کنید و شناسهٔ آن را به `sceneIds` فصل مربوط بیفزایید.
3. import تنبل آن را در `src/experience/sceneComponents.ts` اضافه کنید.

### ۳. استفادهٔ مجدد از جست‌وجوگر صادقانهٔ π (`PiSearchBox` و `usePiDigits`)
- از `PiSearchBox` (در `src/components/stage`) برای جست‌وجوی سریع در ارقام محلی π استفاده کنید. اگر prop `digits` را ندهید، فایل ۱۰۰٬۰۰۰ رقمی به‌صورت خودکار و تنبل از طریق `src/data/usePiDigits.ts` خوانده می‌شود تا اندازهٔ بستهٔ اولیه رشد نکند.
- از `searchPiWithinScope` و `describePiSearchOutcome` (در `src/lib/investigationLab.ts`) برای اطمینان از جست‌وجوی تک‌گذره، اعلام دقیق محدودهٔ متناهی بررسی‌شده و پرهیز از ادعای نادرست «وجود ندارد» استفاده کنید.
- اگر فقط به نمایش مرکزچین و چپ‌به‌راست ارقام نیاز دارید، از `CenteredDigitRibbon` در `src/components/stage` بهره ببرید.

### ۴. حریم خصوصی و اشتراک‌گذاری نشانی (URL)
ماژول `src/lib/urlState.ts` فقط تنظیمات پیش‌تنظیم‌شدهٔ آزمایش (`seed`, `step`, `scene`, `k`, `n`, `m`, `run`, `event`, `scope`, `dp`, `sp`) را می‌پذیرد. هیچ الگوی تایپ‌شدهٔ شخصی یا تاریخ تولد کاربر هرگز در نشانی قرار نمی‌گیرد و تمام جست‌وجوهای π صرفاً در حافظهٔ محلی مرورگر باقی می‌مانند.

---

## تغییرات پالایشی فاز ۱

موارد منسوخ و جایگزین‌شدهٔ زیر در آماده‌سازی فاز ۱ حذف شدند (با حفظ کامل همهٔ قابلیت‌های فعال):
- `runMultiPatternExperiment` از `src/lib/patterns.ts` (جایگزین‌شده با شبیه‌ساز جفتی و یکنوای `runPairedMultiPatternSimulation` در `src/lib/investigationLab.ts`).
- `generateSeededSixDigitPattern` از `src/lib/patterns.ts` (جایگزین‌شده با `generateSeededPiCandidate`).
- توابع بلااستفادهٔ تقویم میلادی (`GREGORIAN_MONTHS`, `getGregorianMonthDays`, `jalaliToGregorian`, `gregorianToJalali`) از `src/lib/patterns.ts` (توابع تقویم شمسی و `buildDatePatternFormats` حفظ شده‌اند).
- `generatePiOrRandomRounds` از `src/lib/piChallenge.ts` (مربوط به ویجت قدیمی حذف‌شده).

*(دکمهٔ `PressHoldOrTapButton` در فصل‌های ۰ و ۱ فعال است و بنابراین در فاز ۱ حفظ شد.)*

---

## دستورات توسعه و بررسی

```bash
npm run dev      # اجرای سرور توسعه روی پورت 3000
npm run lint     # بررسی خطاهای تایپ TypeScript (tsc --noEmit)
npm test         # اجرای آزمون‌های واحد با tsx --test
npm run build    # ساخت نسخهٔ تولید در پوشهٔ dist/
npm run preview  # پیش‌نمایش نسخهٔ ساخته‌شده
```

> **یادداشت دربارهٔ استقرار (CI):** در ریشهٔ مخزن فایل `bun.lock` قرار دارد و فایل `package-lock.json` موجود نیست، اما گردش‌کار `.github/workflows/deploy.yml` همچنان از `cache: npm` و `npm ci` استفاده می‌کند. در فاز ۱ برای جلوگیری از تغییر ناخواسته در CI به آن دست زده نشده است؛ پیش از انتشار خودکار روی GitHub Actions بهتر است این دو با هم هم‌تراز شوند (تولید `package-lock.json` یا مهاجرت گردش‌کار به `bun`).
