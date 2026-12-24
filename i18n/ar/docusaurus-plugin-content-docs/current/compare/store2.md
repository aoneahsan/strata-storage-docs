---
title: "الانتقال من store2 إلى Strata Storage"
sidebar_label: "من store2"
description: "استبدال store.get وstore.set في store2 بالاستدعاءات المتزامنة في Strata Storage، ومقابلة namespace، ونسخ قيم localStorage دون المساس بمفاتيح Strata."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# الانتقال من store2

مكتبة store2 متزامنة، وكذلك استدعاءات `localStorage` و`sessionStorage` في Strata، فمعظم العمل إعادة تسمية. وفي موقع لا يستخدم إلا هاتين المنطقتين، تكون store2 الحزمة الأصغر ولا يضيف الانتقال شيئًا. لا يستحق الانتقال جهده إلا عندما تحتاج القيم أيضًا إلى IndexedDB أو ملف تعريف ارتباط أو عنوان URL أو مخزن أصلي.

## إعادة التسمية، استدعاءً باستدعاء {#the-rename-call-by-call}

| store2 | Strata Storage |
|---|---|
| `store.set(key, value)` | `storage.setSync(key, value, { storage: 'localStorage' })` |
| `store.get(key)` | `storage.getSync(key, { storage: 'localStorage' })` |
| `store.remove(key)` | `storage.removeSync(key, { storage: 'localStorage' })` |
| `store.has(key)` | `storage.hasSync(key, { storage: 'localStorage' })` |
| `store.keys()` | `storage.keysSync(undefined, { storage: 'localStorage' })` |
| `store.session.set(key, value)` | `storage.setSync(key, value, { storage: 'sessionStorage' })` |
| `store.namespace('cart').set(key, value)` | `storage.setSync(key, value, { storage: 'localStorage', namespace: 'cart' })` |

لا تستطيع الاستدعاءات المتزامنة التشفير أو الضغط. يحتاج ذلك إلى `set()` و`get()` غير المتزامنتين.

## نسخ الموجود {#copy-whats-there}

تحفظ store2 نصوص JSON عادية تحت المفتاح كما هو. ويكتب Strata تحت البادئة `strata:` داخل غلافه الخاص، فيمكن أن يتشاركا `localStorage` أثناء النسخ. ترى `store.getAll()` كل مفتاح في المنطقة، بما فيها مفاتيح Strata، فينبغي تخطي هذه.

```ts
import store from 'store2';
import { DEFAULT_WEB_KEY_PREFIX, defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['localStorage', 'memory'] });

export function moveFromStore2(): void {
  if (storage.getSync<boolean>('moved:store2')) return;
  for (const [key, value] of Object.entries(store.getAll())) {
    if (!key.startsWith(DEFAULT_WEB_KEY_PREFIX)) storage.setSync(key, value);
  }
  storage.setSync('moved:store2', true);
}
```

تبقى المفاتيح القديمة في مكانها حتى إزالتها، وقد يكون بعضها ملكًا لشيفرة أخرى، فينبغي سرد المطلوب حذفه بالاسم. تشرح [ملكية المفاتيح](../configuration.md#key-ownership) ما الذي يمسه Strata وما الذي لا يمسه.

ولنقل قيمة خام واحدة وحذف الأصل في الخطوة نفسها، تؤدي `storage.importRawSync('theme', 'theme', { storage: 'localStorage' })` ذلك، لكنها تُبقي النص الخام، فيلزم استدعاء `JSON.parse` على ما تعيده القراءة.

## كما تصف store2 نفسها {#store2s-own-description}

من README وصفحة npm الخاصين بـ store2، كما قُرئا في 24 ديسمبر 2026: ‏localStorage وsessionStorage، بلا اعتماديات وقت التشغيل. ويصف README على الفرع الرئيسي الآن أيضًا منطقة لملفات تعريف الارتباط ومنطقة IndexedDB غير متزامنة للنسخ المرشحة للإصدار 3.0.0؛ أما 2.14.4، وهو الإصدار الذي يثبّته `npm install store2`، فليستا فيه. ولا يُذكر URL ولا المخازن الأصلية ولا API واحد للويب والأصلي، فأُخفيت تلك الصفوف هنا. وعدم الذكر لا يعني عدم الوجود. [التحقق من store2 مباشرة](https://github.com/nbubna/store)، أو فتح [صفحة المقارنة جنبًا إلى جنب](https://stratastorage.aoneahsan.com/compare/store2).

| المخزن أو القدرة | store2 | Strata Storage |
|---|---|---|
| localStorage | نعم ([المصدر](https://github.com/nbubna/store/blob/main/README.md)، 24 ديسمبر 2026) | نعم |
| IndexedDB | جزئيًا. يصف README على الفرع الرئيسي منطقة IndexedDB غير متزامنة، `store2/indexeddb`، مع النسخ المرشحة للإصدار 3.0.0 تحت وسم `next` في npm؛ ولا يذكرها 2.14.4، وهو إصدار `latest` ‏([المصدر](https://github.com/nbubna/store/blob/main/README.md)، 24 ديسمبر 2026) | نعم |
| sessionStorage | نعم ([المصدر](https://github.com/nbubna/store/blob/main/README.md)، 24 ديسمبر 2026) | نعم |
| ملفات تعريف الارتباط | جزئيًا. يصف README على الفرع الرئيسي منطقتين لملفات تعريف الارتباط، `store2/cookie` و`store2/cookies`، مع النسخ المرشحة للإصدار 3.0.0 تحت وسم `next` في npm؛ ولا يذكرهما 2.14.4، وهو إصدار `latest` ‏([المصدر](https://github.com/nbubna/store/blob/main/README.md)، 24 ديسمبر 2026) | نعم |
| بلا اعتماديات وقت التشغيل | نعم ([المصدر](https://registry.npmjs.org/store2/latest)، 24 ديسمبر 2026) | نعم |

| معلومة عن الحزمة | store2 | Strata Storage |
|---|---|---|
| الترخيص | MIT ([المصدر](https://registry.npmjs.org/store2/latest)) | MIT ([المصدر](https://registry.npmjs.org/strata-storage/latest)) |
| إصدار npm | 2.14.4 | 5.0.0 |
| حجم الحزمة | 1,984 بايت بعد gzip، و5,096 بعد التصغير، الإصدار 2.14.4، 24 ديسمبر 2026 | 23,101 بايت بعد gzip، و83,615 بعد التصغير، الإصدار 5.0.0، 24 ديسمبر 2026 |
| التنزيلات الأسبوعية | 2,905,942، من 16 ديسمبر 2026 إلى 22 ديسمبر 2026 ([المصدر](https://api.npmjs.org/downloads/point/last-week/store2)) | 220، من 16 ديسمبر 2026 إلى 22 ديسمبر 2026 ([المصدر](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

قسنا الحجمين بأنفسنا في 24 ديسمبر 2026: ‏esbuild 0.28.2، نقطة الدخول الرئيسية كاملة، مصغّرة، دون الاعتماديات النظيرة، ثم gzip.
