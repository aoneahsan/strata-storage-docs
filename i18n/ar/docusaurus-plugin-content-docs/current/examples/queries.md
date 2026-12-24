---
title: "الاستعلام في القيم المخزّنة"
topics: [examples, query]
description: "الاستعلام في قيم Strata Storage بعد فك ترميزها بالمعاملات المدعومة وخيارات النتائج، وحدوده: لا استعلام في المفاتيح أو الغلاف أو الفهارس."
---

# الاستعلام في القيم المخزّنة

تقرأ `query()` في Strata Storage القيم من المحوّل المختار وتطابق حقول القيمة بعد فك ترميزها. ولا تستعلم في مفاتيح التخزين ولا بيانات الغلاف الوصفية ولا فهارس قاعدة البيانات.

- [كتابة ثم قراءة في المتصفح](#round-trip)
- [المعاملات وخيارات النتائج](#operators)
- [الحدود](#limits)

<a id="round-trip"></a>
## 🔎 كتابة ثم قراءة في المتصفح {#round-trip}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('member:1', {
  name: 'Sam', status: 'active', age: 27, tags: ['team'],
}, { storage: 'memory' });
await storage.set('member:2', {
  name: 'Lee', status: 'paused', age: 19, tags: ['trial'],
}, { storage: 'memory' });

const active = await storage.query<{
  name: string;
  status: string;
  age: number;
  tags: string[];
}>({ status: 'active' }, { storage: 'memory' });
// active contains { key: 'member:1', value: { ... } }
```

يسمّي الكائن الممرر إلى `query()` حقول القيمة مباشرة. يُستخدم `status` لا `value.status`؛ و`key` المعاد يقع خارج القيمة وليس حقلًا للشرط.

<a id="operators"></a>
## 🧭 المعاملات وخيارات النتائج {#operators}

```typescript
const adultsInTeam = await storage.query<{
  name: string;
  status: string;
  age: number;
  tags: string[];
}>({
  age: { $gte: 18 },
  tags: { $in: ['team'] },
}, {
  storage: 'memory',
  sort: { age: -1 },
  skip: 0,
  limit: 10,
});
```

تشمل المقارنات المدعومة `$eq` و`$ne` و`$gt` و`$gte` و`$lt` و`$lte` و`$in` و`$nin` و`$regex` و`$exists` و`$type`. وتجمع `$and` و`$or` و`$not` الشروط. تطابق `$in` حقلًا من نوع مصفوفة عندما تظهر فيه أي قيمة من القيم المذكورة؛ ولا تفحص وسوم الغلاف في Strata.

تشكّل `sort` و`skip` و`limit` المصفوفة المعادة بعد المطابقة. وتختار `select` حقولًا من القيمة. وتبقى النتيجة مصفوفة من سجلات `{ key, value }`.

<a id="limits"></a>
## ⚠️ الحدود {#limits}

تمسح `query()` مفاتيح المحوّل المختار وتفك ترميز قيمها. ولا يتيح محوّلا `indexedDB` و`sqlite` فهارس قاعدة البيانات عبر `StrataConfig`. لمجموعات البيانات الكبيرة أو المشتركة، يجري الاستعلام والتجميع على الخادم؛ فهذه الواجهة لدى العميل مخصصة لبيانات محلية محدودة.
