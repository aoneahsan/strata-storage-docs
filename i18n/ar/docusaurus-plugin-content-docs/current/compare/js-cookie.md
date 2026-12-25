---
title: "الانتقال من js-cookie إلى Strata Storage"
sidebar_label: "من js-cookie"
description: "استبدال القراءة والكتابة في js-cookie بمحوّل ملفات تعريف الارتباط في Strata Storage، ومقابلة السمات، ولماذا ينبغي أن تبقى الملفات التي يقرؤها الخادم على js-cookie."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# الانتقال من js-cookie

يُقرأ هذا قبل أي تغيير: يخزّن محوّل ملفات تعريف الارتباط في Strata غلاف JSON تحت بادئة `strata_`، لا القيمة المجردة. فلن يجدها خادم ولا أي سكربت آخر يقرأ `theme=dark`. الملفات التي يقرؤها أي طرف آخر ينبغي أن تبقى على js-cookie. ولا يُنقل إلا ما تقرؤه شيفرة العميل وحدها.

## كل استدعاء في js-cookie وصيغته في Strata {#each-js-cookie-call-and-its-strata-form}

| js-cookie | Strata Storage |
|---|---|
| `Cookies.set(name, value)` | `storage.set(name, value, { storage: 'cookies' })` |
| `Cookies.get(name)` | `storage.get(name, { storage: 'cookies' })` |
| `Cookies.remove(name)` | `storage.remove(name, { storage: 'cookies' })` |
| `Cookies.set(name, value, { expires: 7 })` | `storage.set(name, value, { storage: 'cookies', ttl: 7 * 86_400_000 })` |
| `{ secure, sameSite }` | `adapters: { cookies: { secure, sameSite } }`، تُضبط مرة على المثيل |
| `{ domain, path }` | `new CookieAdapter('strata_', { domain, path })` ‏([محوّل ملفات تعريف الارتباط](../api/adapters/web/cookies.md)) |

يُحسب `expires` في js-cookie بالأيام؛ ويُحسب `ttl` بالمللي ثانية. وليس `secure` و`sameSite` هنا خيارين لكل استدعاء.

## نقل ملفات محددة بالاسم {#move-named-cookies}

تعيد `Cookies.get()` كل ملف تعريف ارتباط تراه الصفحة، بما فيها ما يخص غير التطبيق، فينبغي سرد المطلوب بالاسم.

```ts
import Cookies from 'js-cookie';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ adapters: { cookies: { secure: true, sameSite: 'lax' } } });

const OURS = ['theme', 'language'];

export async function moveCookies(): Promise<void> {
  for (const name of OURS) {
    const value = Cookies.get(name);
    if (value === undefined) continue;
    await storage.set(name, value, { storage: 'cookies', ttl: 30 * 86_400_000 });
    Cookies.remove(name);
  }
}
```

لا يفصح js-cookie عن موعد انتهاء الملف، فعلى النسخ أن يختار موعدًا. وإزالة الملف القديم في المرور نفسه تجعل تكرار الحلقة آمنًا. وإذا ضُبط `path` أو `domain` عند كتابته، فيُمرران بالقيم نفسها إلى `Cookies.remove`، وإلا بقي الملف القديم.

يبلّغ المحوّل عن حد 4 KB لكل ملف، ويأخذ الغلاف جزءًا منه، فينبغي تجربة أطول قيمة. ولا تستطيع JavaScript كتابة ملفات `HttpOnly` بأي من المكتبتين، ولا مكان لأسرار الجلسة في هذه الملفات.

## ‏js-cookie كما هو موثّق {#js-cookie-on-paper}

جرى التحقق في 24 ديسمبر 2026. يتناول README الخاص بـ js-cookie ملفات تعريف الارتباط ولا شيء غيرها، فلا يقول شيئًا عن localStorage ولا IndexedDB ولا sessionStorage ولا URL ولا المخازن الأصلية ولا API واحد للويب والأصلي. حذفنا تلك الصفوف بدل ملئها بعبارة «غير مذكور». [التحقق من js-cookie مباشرة](https://github.com/js-cookie/js-cookie)، أو رؤية الاثنتين معًا في [صفحة المقارنة جنبًا إلى جنب](https://stratastorage.aoneahsan.com/compare/js-cookie).

| المخزن أو القدرة | js-cookie | Strata Storage |
|---|---|---|
| ملفات تعريف الارتباط | نعم ([المصدر](https://github.com/js-cookie/js-cookie/blob/main/README.md)، 24 ديسمبر 2026) | نعم |
| بلا اعتماديات وقت التشغيل | نعم ([المصدر](https://registry.npmjs.org/js-cookie/latest)، 24 ديسمبر 2026) | نعم |

| معلومة عن الحزمة | js-cookie | Strata Storage |
|---|---|---|
| الترخيص | MIT ([المصدر](https://registry.npmjs.org/js-cookie/latest)) | MIT ([المصدر](https://registry.npmjs.org/strata-storage/latest)) |
| إصدار npm | 3.0.8 | 5.0.1 |
| حجم الحزمة | 876 بايت بعد gzip، و1,639 بعد التصغير، الإصدار 3.0.8، 24 ديسمبر 2026 | 23,285 بايت بعد gzip، و83,954 بعد التصغير، الإصدار 5.0.1، 25 ديسمبر 2026 |
| التنزيلات الأسبوعية | 48,285,252، من 16 ديسمبر 2026 إلى 22 ديسمبر 2026 ([المصدر](https://api.npmjs.org/downloads/point/last-week/js-cookie)) | 220، من 16 ديسمبر 2026 إلى 22 ديسمبر 2026 ([المصدر](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

قسنا الحجمين بأنفسنا في 24 ديسمبر 2026: ‏esbuild 0.28.2، نقطة الدخول الرئيسية كاملة، مصغّرة، دون الاعتماديات النظيرة، ثم gzip.
