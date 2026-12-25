---
title: "الانتقال من idb-keyval إلى Strata Storage"
sidebar_label: "من idb-keyval"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "الانتقال من idb-keyval إلى Strata Storage: أفعال get وset وdel نفسها، ونقل العناصر الموجودة، وما يزيده الحجم مقابل الصلاحية والتشفير."
---

# الانتقال من idb-keyval

حجم idb-keyval جزء صغير من حجم Strata Storage (الأرقام أدناه). إذا كان المطلوب مفاتيح وقيمًا في IndexedDB فقط، فالبقاء عليه أفضل. ما يبرر الانتقال هو مدة الصلاحية أو التشفير أو المزامنة بين علامات التبويب التي ستُكتب حوله يدويًا لولا ذلك، أو قيم يجب أن تصل إلى مخزن أصلي أيضًا.

## الأفعال نفسها، وخيار إضافي واحد {#same-verbs-one-extra-option}

| idb-keyval | Strata Storage |
|---|---|
| `set(key, value)` | `storage.set(key, value, { storage: 'indexedDB' })` |
| `get(key)` | `storage.get(key, { storage: 'indexedDB' })` |
| `del(key)` | `storage.remove(key, { storage: 'indexedDB' })` |
| `keys()` | `storage.keys(undefined, { storage: 'indexedDB' })` |
| `clear()` | `storage.clear({ storage: 'indexedDB' })` |
| `createStore(db, store)` | `defineStorage({ adapters: { indexedDB: { dbName } } })` |

يغني `defaultStorages: ['indexedDB']` عن تكرار خيار `storage` في كل استدعاء. ولا مقابل مباشرًا لـ `setMany` و`getMany` و`update`: تُكرَّر `set()` و`get()` في حلقة.

## نقل العناصر الموجودة {#carry-existing-entries-over}

يقبل idb-keyval أي مفتاح صالح في IndexedDB: أرقامًا وتواريخ ومصفوفات إلى جانب النصوص. ومفاتيح Strata نصوص، فيلزم تقرير ما تصير إليه البقية. يُبقي هذا المثال النصوص ويحوّل الأرقام إلى نصوص.

```ts
import { entries } from 'idb-keyval';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'memory'] });

export async function moveFromIdbKeyval(): Promise<void> {
  if (await storage.get<boolean>('moved:idb-keyval')) return;
  for (const [key, value] of await entries()) {
    if (typeof key === 'string' || typeof key === 'number') {
      await storage.set(String(key), value);
    }
  }
  await storage.set('moved:idb-keyval', true);
}
```

## ما يترتب على الانتقال {#what-you-take-on}

المقابل هو استبدال 830 بايت بحزمة أكبر؛ وفي الجدول أدناه القياسان معًا. ميزات مثل [TTL](../guides/features/ttl.md) و[التشفير](../guides/features/encryption.md) متوقفة حتى طلبها، فتتصرف `set()` البسيطة كما كانت.

تُحذف القاعدة القديمة بـ `clear()` من idb-keyval في إصدار لاحق، بعد قراءة مفاتيح حقيقية بنجاح.

## ‏idb-keyval كما يصفه README {#idb-keyval-as-its-readme-puts-it}

جرى التحقق في 24 ديسمبر 2026. يتناول README الخاص بـ idb-keyval ‏IndexedDB، ولا تسرد صفحته على npm أي اعتماديات. ولا يُذكر هناك localStorage ولا sessionStorage ولا ملفات تعريف الارتباط ولا URL ولا أي مخزن أصلي ولا API واحد للويب والأصلي، فتُركت تلك الصفوف الثمانية. [التحقق من idb-keyval مباشرة](https://github.com/jakearchibald/idb-keyval) للتأكد؛ وفي [صفحة المقارنة جنبًا إلى جنب](https://stratastorage.aoneahsan.com/compare/idb-keyval) المكتبتان كاملتين.

| المخزن أو القدرة | idb-keyval | Strata Storage |
|---|---|---|
| IndexedDB | نعم ([المصدر](https://github.com/jakearchibald/idb-keyval/blob/main/README.md)، 24 ديسمبر 2026) | نعم |
| بلا اعتماديات وقت التشغيل | نعم ([المصدر](https://registry.npmjs.org/idb-keyval/latest)، 24 ديسمبر 2026) | نعم |

| معلومة عن الحزمة | idb-keyval | Strata Storage |
|---|---|---|
| الترخيص | Apache-2.0 ([المصدر](https://registry.npmjs.org/idb-keyval/latest)) | MIT ([المصدر](https://registry.npmjs.org/strata-storage/latest)) |
| إصدار npm | 6.3.0 | 5.0.1 |
| حجم الحزمة | 830 بايت بعد gzip، و2,085 بعد التصغير، الإصدار 6.3.0، 24 ديسمبر 2026 | 23,285 بايت بعد gzip، و83,954 بعد التصغير، الإصدار 5.0.1، 25 ديسمبر 2026 |
| التنزيلات الأسبوعية | 18,711,336، من 16 ديسمبر 2026 إلى 22 ديسمبر 2026 ([المصدر](https://api.npmjs.org/downloads/point/last-week/idb-keyval)) | 220، من 16 ديسمبر 2026 إلى 22 ديسمبر 2026 ([المصدر](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

قسنا الحجمين بأنفسنا في 24 ديسمبر 2026: ‏esbuild 0.28.2، نقطة الدخول الرئيسية كاملة، مصغّرة، دون الاعتماديات النظيرة، ثم gzip.
