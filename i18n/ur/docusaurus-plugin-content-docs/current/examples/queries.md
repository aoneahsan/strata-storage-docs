---
title: "محفوظ ویلیوز پر کوئری"
topics: [examples, query]
description: "Strata Storage کی ڈی کوڈ کی ہوئی ویلیوز پر سپورٹ شدہ آپریٹرز اور نتیجے کے آپشنز سے کوئری، براؤزر کی مکمل مثال کے ساتھ؛ اور حد: کی، ریپر یا انڈیکس پر کوئری نہیں۔"
---

# محفوظ ویلیوز پر کوئری

Strata Storage کا `query()` چنے ہوئے اڈاپٹر سے ویلیوز پڑھتا ہے اور ڈی کوڈ کی ہوئی ویلیو کے فیلڈز سے ملان کرتا ہے۔ یہ اسٹوریج کی کیز، ریپر کے میٹا ڈیٹا یا ڈیٹابیس کے انڈیکس پر کوئری نہیں کرتا۔

- [براؤزر میں لکھ کر واپس پڑھنا](#round-trip)
- [آپریٹرز اور نتیجے کے آپشنز](#operators)
- [حدود](#limits)

<a id="round-trip"></a>
## 🔎 براؤزر میں لکھ کر واپس پڑھنا {#round-trip}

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

`query()` کو دیے گئے آبجیکٹ میں ویلیو کے فیلڈز کے نام سیدھے لکھے جاتے ہیں۔ `value.status` نہیں، `status` لکھیں؛ لوٹائی گئی `key` ویلیو سے باہر ہے اور شرط کا فیلڈ نہیں ہے۔

<a id="operators"></a>
## 🧭 آپریٹرز اور نتیجے کے آپشنز {#operators}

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

موازنے کے لیے `$eq`، `$ne`، `$gt`، `$gte`، `$lt`، `$lte`، `$in`، `$nin`، `$regex`، `$exists` اور `$type` کی سپورٹ ہے۔ `$and`، `$or` اور `$not` شرطوں کو ملاتے ہیں۔ فیلڈ میں فہرست ہو تو `$in` تب ملتا ہے جب دی گئی کوئی بھی ویلیو اس فہرست میں ہو؛ یہ Strata کے ریپر کے ٹیگز نہیں دیکھتا۔

`sort`، `skip` اور `limit` ملان کے بعد لوٹنے والی فہرست کی شکل طے کرتے ہیں۔ `select` ویلیو کے فیلڈز چنتا ہے۔ نتیجہ `{ key, value }` ریکارڈز کی فہرست ہی رہتا ہے۔

<a id="limits"></a>
## ⚠️ حدود {#limits}

`query()` چنے ہوئے اڈاپٹر کی کیز ایک ایک کر کے دیکھتا ہے اور ان کی ویلیوز ڈی کوڈ کرتا ہے۔ `indexedDB` اور `sqlite` اڈاپٹرز `StrataConfig` کے ذریعے ڈیٹابیس کے انڈیکس نہیں دیتے۔ ڈیٹا بہت یا مشترکہ ہو تو کوئری اور حساب اپنے سرور پر کریں؛ کلائنٹ کی طرف کا یہ API محدود مقامی ڈیٹا کے لیے ہے۔
