---
title: "الانتقال من localForage إلى Strata Storage"
sidebar_label: "من localForage"
description: "استبدال getItem وsetItem في localForage باستدعاءات Strata Storage، ونسخ قيم IndexedDB الموجودة، والتحقق منها قبل مسح المخزن القديم."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# الانتقال من localForage

يقدم كل من localForage وStrata Storage استدعاءات مفتاح/قيمة غير متزامنة فوق IndexedDB. إذا كان التطبيق لا يعمل إلا في المتصفح وكان localForage يؤدي الغرض، فلا داعي للانتقال. تظهر الفائدة عندما تُنشر الشيفرة نفسها تحت Capacitor أيضًا، أو عندما يُراد `sessionStorage` أو ملفات تعريف الارتباط أو عنوان URL خلف الاستدعاء نفسه.

## استدعاءات localForage بأسمائها الجديدة {#localforage-calls-renamed}

| localForage | Strata Storage |
|---|---|
| `localforage.setItem(key, value)` | `storage.set(key, value)` |
| `localforage.getItem(key)` | `storage.get(key)` |
| `localforage.removeItem(key)` | `storage.remove(key)` |
| `localforage.keys()` | `storage.keys()` |
| `localforage.clear()` | `storage.clear()` |
| `localforage.config({ driver })` | `defineStorage({ defaultStorages })` |

لا توجد `iterate()`: تُستدعى `keys()` و`get()` في حلقة، أو تُستخدم [`query()`](../guides/features/queries.md) عند التصفية حسب حقل في القيمة.

## نقل القيم الموجودة {#carry-existing-values-over}

لا تتشارك المكتبتان قاعدة بيانات واحدة. يفتح محوّل IndexedDB في Strata قاعدته الخاصة (`StrataStorage` ما لم يُضبط `dbName`)، فيلزم نسخ القيم الموجودة مرة واحدة. يُشغَّل هذا عند بدء التطبيق قبل أن يقرأ أي شيء المفاتيح المنقولة.

```ts
import localforage from 'localforage';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'localStorage', 'memory'] });

export async function moveFromLocalForage(): Promise<void> {
  if (await storage.get<boolean>('moved:localforage')) return;
  for (const key of await localforage.keys()) {
    await storage.set(key, await localforage.getItem(key));
  }
  await storage.set('moved:localforage', true);
}
```

يُكتب العلم في النهاية، فإذا أُغلقت علامة التبويب في منتصف العملية أُعيد النسخ عند البدء التالي بدل تخطي ما بقي.

## قبل مسح المخزن القديم {#before-you-clear-the-old-store}

ينبغي قراءة بضعة مفاتيح حقيقية عبر `storage.get()`. وإذا كانت بين القيم كائنات `Blob`، فتُقرأ واحدة منها أيضًا: تستطيع IndexedDB حفظها، ولا يستطيع ذلك البديل الاحتياطي `localStorage`. وبعد الاطمئنان، يُنشر `await localforage.clear()` في إصدار لاحق، حتى يجد التراجع بياناته.

إضافة المخازن الأصلية خطوة منفصلة: التفاصيل في [إعداد Capacitor](../migration.md#capacitor-setup)، مع التحقق من القراءة على [جهاز](../guides/platforms/device-verification.md).

## ما تقوله صفحات localForage {#what-localforages-pages-say}

قُرئ في 24 ديسمبر 2026 من README الخاص بـ localForage وصفحته على npm. لا يذكر أي منهما sessionStorage ولا ملفات تعريف الارتباط ولا URL ولا iOS Keychain ولا التخزين الآمن على Android ولا التفضيلات الأصلية، فتُركت تلك الصفوف؛ ولدى Strata محوّل لكل منها. وهذا السكوت ليس دليلًا على أن المكتبة لا تستطيع ذلك. [التحقق من localForage مباشرة](https://github.com/localForage/localForage) للتأكد، أو المقارنة في [صفحة المقارنة جنبًا إلى جنب](https://stratastorage.aoneahsan.com/compare/localforage).

| المخزن أو القدرة | localForage | Strata Storage |
|---|---|---|
| localStorage | نعم ([المصدر](https://github.com/localForage/localForage/blob/master/README.md)، 24 ديسمبر 2026) | نعم |
| IndexedDB | نعم ([المصدر](https://github.com/localForage/localForage/blob/master/README.md)، 24 ديسمبر 2026) | نعم |
| مخازن الويب والمخازن الأصلية خلف API واحد | لا. يقول README إنها مصممة للعمل في المتصفح؛ ولا يصف أي مخزن أصلي ([المصدر](https://github.com/localForage/localForage/blob/master/README.md)، 24 ديسمبر 2026) | نعم |
| بلا اعتماديات وقت التشغيل | لا. تعتمد على lie ‏([المصدر](https://registry.npmjs.org/localforage/latest)، 24 ديسمبر 2026) | نعم |

| معلومة عن الحزمة | localForage | Strata Storage |
|---|---|---|
| الترخيص | Apache-2.0 ([المصدر](https://registry.npmjs.org/localforage/latest)) | MIT ([المصدر](https://registry.npmjs.org/strata-storage/latest)) |
| إصدار npm | 1.10.0 | 5.0.1 |
| حجم الحزمة | 9,904 بايت بعد gzip، و30,559 بعد التصغير، الإصدار 1.10.0، 24 ديسمبر 2026 | 23,285 بايت بعد gzip، و83,954 بعد التصغير، الإصدار 5.0.1، 25 ديسمبر 2026 |
| التنزيلات الأسبوعية | 10,120,037، من 16 ديسمبر 2026 إلى 22 ديسمبر 2026 ([المصدر](https://api.npmjs.org/downloads/point/last-week/localforage)) | 220، من 16 ديسمبر 2026 إلى 22 ديسمبر 2026 ([المصدر](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

قسنا الحجمين بأنفسنا في 24 ديسمبر 2026: ‏esbuild 0.28.2، نقطة الدخول الرئيسية كاملة، مصغّرة، دون الاعتماديات النظيرة، ثم gzip.
