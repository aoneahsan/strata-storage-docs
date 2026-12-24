---
title: "الانتقال من Dexie.js إلى Strata Storage"
sidebar_label: "من Dexie.js"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "متى تصلح قاعدة Dexie.js لتصبح بيانات مفاتيح وقيم في Strata Storage: مقابلة استدعاءات الجداول بالمفاتيح، ونسخ جدول وقراءته، ومتى يكون البقاء على Dexie أفضل."
---

# الانتقال من Dexie.js

Dexie.js قاعدة بيانات: مخططات مرقّمة بالإصدار، وفهارس، وكتابة جماعية، واستعلامات حية. وStrata Storage طبقة مفاتيح وقيم. إذا كانت الاستعلامات تعتمد على الفهارس أو كانت الجداول تضم آلافًا كثيرة من الصفوف، فالبقاء على Dexie أفضل: تقرأ `storage.query()` كل مفتاح في المخزن وتفك ترميزه بدل استخدام فهرس. يناسب هذا الدليل حالة أصغر، انتهى فيها Dexie إلى حفظ إعدادات ومسودات وذاكرات مؤقتة مع حاجة إلى مخازن أصلية أيضًا.

## من استدعاءات الجداول إلى المفاتيح {#from-table-calls-to-keys}

| Dexie.js | Strata Storage |
|---|---|
| `db.table('drafts').put(row)` | `storage.set('draft:' + row.id, row)` |
| `db.table('drafts').get(id)` | `storage.get('draft:' + id)` |
| `db.table('drafts').delete(id)` | `storage.remove('draft:' + id)` |
| `db.table('drafts').where(...)` | `storage.query({ type: 'draft', ... })` |
| `liveQuery(...)` | `storage.subscribe(callback)` |
| `db.version(n).stores(...)` | لا مقابل: لا يوجد مخطط |

تطابق الاستعلامات حقول القيمة المخزّنة، لا مفتاحها ولا وسومها، فوضع حقل `type` في كل قيمة هو طريقة اختيار نوع واحد من السجلات ([دليل الاستعلام](../guides/features/queries.md)).

## نسخ جدول واحد {#copy-one-table}

```ts
import Dexie from 'dexie';
import { defineStorage } from 'strata-storage';

interface Draft {
  id: number;
  title: string;
  updatedAt: number;
}

const db = new Dexie('app');
db.version(1).stores({ drafts: 'id,updatedAt' });

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'memory'] });

export async function moveDrafts(): Promise<void> {
  if (await storage.get<boolean>('moved:dexie-drafts')) return;
  const rows = await db.table<Draft, number>('drafts').toArray();
  for (const row of rows) {
    await storage.set(`draft:${row.id}`, { ...row, type: 'draft' }, { tags: ['drafts'] });
  }
  await storage.set('moved:dexie-drafts', true);
}
```

## قراءته من جديد {#reading-it-back}

```ts
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ defaultStorages: ['indexedDB', 'memory'] });
const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

const recent = await storage.query<{ title: string }>({ type: 'draft', updatedAt: { $gt: weekAgo } });
console.log(recent.map(({ key, value }) => `${key}: ${value.title}`));

await storage.clear({ tags: ['drafts'] });
```

النتائج غير مرتبة بفهرس، فيلزم ترتيبها في الشيفرة. وينبغي قياس زمن استعلام على كمية واقعية من البيانات قبل حذف شيفرة Dexie.

## ‏Dexie.js من صفحاته {#dexiejs-from-its-own-pages}

حتى 24 ديسمبر 2026، يؤكد README وصفحة npm الخاصان بـ Dexie دعم IndexedDB وعدم وجود اعتماديات وقت التشغيل. ولا يذكران localStorage ولا sessionStorage ولا ملفات تعريف الارتباط ولا URL ولا Keychain ولا التخزين الآمن على Android ولا التفضيلات الأصلية ولا API واحدًا لمخازن الويب والأصلي، فلا تظهر تلك الصفوف. وسكوت الصفحة عن أمر لا يعني أن المكتبة تفتقر إليه: [التحقق من Dexie.js مباشرة](https://dexie.org)، أو فتح [صفحة المقارنة جنبًا إلى جنب](https://stratastorage.aoneahsan.com/compare/dexie).

| المخزن أو القدرة | Dexie.js | Strata Storage |
|---|---|---|
| IndexedDB | نعم ([المصدر](https://github.com/dexie/Dexie.js/blob/master/README.md)، 24 ديسمبر 2026) | نعم |
| بلا اعتماديات وقت التشغيل | نعم ([المصدر](https://registry.npmjs.org/dexie/latest)، 24 ديسمبر 2026) | نعم |

| معلومة عن الحزمة | Dexie.js | Strata Storage |
|---|---|---|
| الترخيص | Apache-2.0 ([المصدر](https://registry.npmjs.org/dexie/latest)) | MIT ([المصدر](https://registry.npmjs.org/strata-storage/latest)) |
| إصدار npm | 4.4.7 | 5.0.0 |
| حجم الحزمة | 32,804 بايت بعد gzip، و100,611 بعد التصغير، الإصدار 4.4.7، 24 ديسمبر 2026 | 23,101 بايت بعد gzip، و83,615 بعد التصغير، الإصدار 5.0.0، 24 ديسمبر 2026 |
| التنزيلات الأسبوعية | 3,783,372، من 16 ديسمبر 2026 إلى 22 ديسمبر 2026 ([المصدر](https://api.npmjs.org/downloads/point/last-week/dexie)) | 220، من 16 ديسمبر 2026 إلى 22 ديسمبر 2026 ([المصدر](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

قسنا الحجمين بأنفسنا في 24 ديسمبر 2026: ‏esbuild 0.28.2، نقطة الدخول الرئيسية كاملة، مصغّرة، دون الاعتماديات النظيرة، ثم gzip.
