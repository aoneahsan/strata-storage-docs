---
title: "الانتقال من idb إلى Strata Storage"
sidebar_label: "من idb"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "متى يُستبدل IndexedDB المغلّف بـ Promise في idb باستدعاءات المفاتيح والقيم في Strata Storage: المخزن والمفتاح يصيران نصًا واحدًا، ونسخ مخزن كائنات، وما يُفقد."
---

# الانتقال من idb

idb هو IndexedDB مع Promise: تبقى مخازن الكائنات والفهارس والمؤشرات والمعاملات في متناول اليد. ويخفي Strata ذلك كله، فمن يستخدمها عن قصد لا يناسبه هذا الانتقال. وهو مناسب عندما لا يُستدعى إلا `get` و`put`، ولا رغبة في التفكير بمصطلحات IndexedDB، أو عندما تُطلب القيمة في مكان آخر أيضًا.

## المخزن والمفتاح يصيران نصًا واحدًا {#store-and-key-become-one-string}

| idb | Strata Storage |
|---|---|
| `db.put('drafts', value, key)` | `storage.set('drafts:' + key, value)` |
| `db.get('drafts', key)` | `storage.get('drafts:' + key)` |
| `db.delete('drafts', key)` | `storage.remove('drafts:' + key)` |
| `db.getAllKeys('drafts')` | `storage.keys(/^drafts:/)` |
| `db.getFromIndex(...)` | `storage.query({ field: value })`، مسح بلا فهرس |
| `db.transaction(...)` | لا مقابل: كل استدعاء قائم بذاته |
| `upgrade()` في `openDB` | غير لازم: لا يوجد مخطط لترقيم إصداره |

إذا كان يجب أن تنجح كتابتان معًا أو تفشلا معًا، فالبقاء على idb لتلك البيانات أفضل. سبب البادئة في المفتاح أن لدى Strata فضاء مفاتيح واحدًا لكل محوّل بدل مخازن كائنات مسماة؛ و[`namespace`](../configuration.md) هي الطريقة الأخرى للفصل بينها.

## نسخ مخزن كائنات واحد {#copy-one-object-store}

```ts
import { openDB } from 'idb';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'memory'] });

export async function moveDrafts(): Promise<void> {
  if (await storage.get<boolean>('moved:idb-drafts')) return;
  const db = await openDB('app');
  for (const key of await db.getAllKeys('drafts')) {
    await storage.set(`drafts:${String(key)}`, await db.get('drafts', key));
  }
  db.close();
  await storage.set('moved:idb-drafts', true);
}
```

استدعاء `openDB` بلا إصدار يفتح القاعدة كما هي ولا يشغّل أي ترقية. ولقاعدة Strata اسم مختلف، فتبقى القاعدة القديمة كما هي حتى استدعاء `deleteDB` من idb في إصدار لاحق، بعد قراءة مفاتيح حقيقية بشكل صحيح.

## ما يوثّقه idb {#what-idb-documents}

قرأنا README وصفحة npm الخاصين بـ idb في 24 ديسمبر 2026. يصفان IndexedDB بلا اعتماديات وقت التشغيل، ويتوقفان عند ذلك. لا ترد مخازن الويب الأخرى ولا URL ولا المخازن الأصلية ولا API مشترك للويب والأصلي، فلا تظهر تلك الصفوف في هذا الجدول. [التحقق من idb مباشرة](https://github.com/jakearchibald/idb)، أو المقارنة في [صفحة المقارنة جنبًا إلى جنب](https://stratastorage.aoneahsan.com/compare/idb).

| المخزن أو القدرة | idb | Strata Storage |
|---|---|---|
| IndexedDB | نعم ([المصدر](https://github.com/jakearchibald/idb/blob/main/README.md)، 24 ديسمبر 2026) | نعم |
| بلا اعتماديات وقت التشغيل | نعم ([المصدر](https://registry.npmjs.org/idb/latest)، 24 ديسمبر 2026) | نعم |

| معلومة عن الحزمة | idb | Strata Storage |
|---|---|---|
| الترخيص | ISC ([المصدر](https://registry.npmjs.org/idb/latest)) | MIT ([المصدر](https://registry.npmjs.org/strata-storage/latest)) |
| إصدار npm | 8.0.4 | 5.0.0 |
| حجم الحزمة | 1,488 بايت بعد gzip، و3,599 بعد التصغير، الإصدار 8.0.4، 24 ديسمبر 2026 | 23,101 بايت بعد gzip، و83,615 بعد التصغير، الإصدار 5.0.0، 24 ديسمبر 2026 |
| التنزيلات الأسبوعية | 40,982,312، من 16 ديسمبر 2026 إلى 22 ديسمبر 2026 ([المصدر](https://api.npmjs.org/downloads/point/last-week/idb)) | 220، من 16 ديسمبر 2026 إلى 22 ديسمبر 2026 ([المصدر](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

قسنا الحجمين بأنفسنا في 24 ديسمبر 2026: ‏esbuild 0.28.2، نقطة الدخول الرئيسية كاملة، مصغّرة، دون الاعتماديات النظيرة، ثم gzip.
