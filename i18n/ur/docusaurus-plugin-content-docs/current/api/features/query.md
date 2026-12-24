---
title: "کوئری API: آپریٹرز اور آپشنز"
sidebar_label: "کوئری API"
description: "Strata Storage کا query()‎ API: سپورٹ شدہ آپریٹرز، کوئری کے آپشنز، ویلیو کے فیلڈز اور منطقی جوڑ کی مثالیں، اور یہاں کی سے فلٹر کیوں نہیں ہوتا۔"
---
# کوئری API

محفوظ ڈیٹا پر ایڈوانسڈ کوئری اور فلٹر۔

## جائزہ {#overview}

Strata Storage میں MongoDB جیسے آپریٹرز والا کوئری انجن ہے، جس کی کوئی ڈیپنڈنسی نہیں۔ کوئری **ڈی کوڈ کی ہوئی صارف کی ویلیو** سے ملان کرتی ہے، یعنی عین اسی آبجیکٹ سے جو آپ نے `set()` کو دیا تھا، اور **صرف فیلڈز کے نام** سے (مثلاً `{ price: { $gte: 10 } }`، یا اندر کے فیلڈ کے لیے `{ 'address.city': 'NYC' }` جیسا نقطوں والا پاتھ)۔

کوئری کا ایک ہی میتھڈ ہے: `query(condition, options?)`۔ یہ `{ key, value }` آبجیکٹس کی فہرست لوٹاتا ہے۔

> **کس پر کوئری نہیں ہو سکتی۔** `query()` کو صرف محفوظ ویلیو نظر آتی ہے۔ ریپر کے فیلڈز `key`، `tags`، `created`، `updated`، `expires` اور `metadata` پر کوئری **نہیں** ہو سکتی؛ `{ tags: { $in: ['work'] } }` یا `{ 'value.price': 1 }` جیسی شرط سے کچھ نہیں ملتا۔ کی سے چھاننا ہو تو `storage.keys(pattern)`؛ ٹیگ والی چیزوں پر کام کرنا ہو تو `storage.clear({ tags: ['work'] })` استعمال کریں۔

> `queryKeys()` یا `queryValues()` نام کا کوئی میتھڈ **نہیں** ہے۔ نتائج سے کیز یا ویلیوز نکال لیں: `(await storage.query(...)).map(r => r.key)`۔

> کوئری کو **کوئی کنفیگریشن نہیں چاہیے**؛ `query` نام کا کنفیگریشن بلاک نہیں ہے۔ بس `set()` سے ڈیٹا رکھیں اور `query()` کال کریں۔

## فوری مثال {#quick-example}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();

await storage.set('user:1', { name: 'John', age: 30, role: 'admin' });
await storage.set('user:2', { name: 'Jane', age: 25, role: 'user' });
await storage.set('user:3', { name: 'Bob', age: 35, role: 'user' });

// Match against the stored value with bare field names + operators
const results = await storage.query({
  role: 'user',
  age: { $gte: 30 },
});
// → [{ key: 'user:3', value: { name: 'Bob', age: 35, role: 'user' } }]
```

## ڈیٹا رکھنا {#storing-data}

`query()` محفوظ ویلیو کے **اندر** کے فیلڈز پر فلٹر کرتا ہے، اس لیے جس پر بھی فلٹر کرنا ہو اسے ویلیو کے آبجیکٹ میں رکھیں:

```typescript
await storage.set('doc1', { title: 'Meeting Notes', category: 'work', priority: 1 });
await storage.set('doc2', { title: 'Personal Reminder', category: 'personal', priority: 3 });
await storage.set('doc3', { title: 'Project Plan', category: 'work', priority: 2 });
```

> `set()` کا `tags` آپشن (`{ tags: ['work'] }`) اب بھی کام کا ہے، مگر ٹیگ والی چیزیں `query()` سے نہیں، `storage.clear({ tags })` سے چنی جاتی ہیں۔

## سپورٹ شدہ آپریٹرز {#supported-operators}

کوئری انجن **صرف** ان آپریٹرز کی سپورٹ کرتا ہے:

| آپریٹر | مطلب |
|----------|---------|
| `$eq` / `$ne` | برابر / برابر نہیں |
| `$gt` / `$gte` / `$lt` / `$lte` | نمبر / سٹرنگ / تاریخ کا موازنہ |
| `$in` / `$nin` | ویلیو فہرست میں سے ایک ہے (یا نہیں ہے)؛ جس فیلڈ میں فہرست ہو (مثلاً ویلیو کے اندر `roles`)، وہ تب ملتا ہے جب اس میں دی گئی کوئی بھی ویلیو ہو |
| `$regex` | سٹرنگ فیلڈ پر ریگولر ایکسپریشن کا ملان |
| `$exists` | فیلڈ موجود ہے / نہیں ہے |
| `$type` | فیلڈ کسی JS ٹائپ کا ہے (`'string'`، `'number'`، `'array'`، `'date'`، ...) |
| `$and` / `$or` / `$not` | چھوٹی شرطوں کا منطقی جوڑ |

> `$startsWith`، `$endsWith`، `$contains` یا `$between` **نہیں** ہیں۔ شروع (`{ $regex: '^value' }`) یا بیچ کے حصے (`{ $regex: 'value' }`) کے ملان کے لیے `$regex`، اور دائرے کے لیے `$gte` + `$lte` استعمال کریں۔

## query(condition, options?) {#querycondition-options}

شرط کی بنیاد پر ڈیٹا کی کوئری:

```typescript
const results = await storage.query({
  category: 'work'
});

console.log(results);
// [
//   { key: 'doc1', value: {...} },
//   { key: 'doc3', value: {...} }
// ]
```

نتائج سے صرف ملنے والی کیز یا ویلیوز لیں:

```typescript
const matches = await storage.query({ category: 'work' });
const keys = matches.map(r => r.key);     // ['doc1', 'doc3']
const values = matches.map(r => r.value); // [{...}, {...}]
```

## کوئری کی مثالیں {#query-examples}

### کی سے چھاننا (`query()` سے نہیں) {#filtering-by-key-not-via-query}

`query()` کی سے نہیں چھان سکتا؛ `key` ریپر کا فیلڈ ہے، محفوظ ویلیو کا حصہ نہیں۔ کیز کے ملان کے لیے `storage.keys(pattern)` استعمال کریں:

```typescript
// Keys starting with 'user:'
await storage.keys('user:');

// Keys matching a RegExp
await storage.keys(/^user:.*$/);
```

### ویلیو کے فیلڈز کا ملان {#match-value-fields}

صرف فیلڈز کے نام لکھیں؛ اندر کے فیلڈ کے لیے ویلیو کی جڑ سے نقطوں والا پاتھ دیں (مثلاً `'address.city'`)۔

```typescript
// Price between 10 and 100 (ranges use $gte + $lte)
await storage.query({
  price: { $gte: 10, $lte: 100 }
});

// Substring match on a value field (substring matching uses $regex)
await storage.query({
  title: { $regex: 'Meeting' }
});

// Field presence and type
await storage.query({
  email: { $exists: true, $type: 'string' }
});

// Nested field
await storage.query({
  'address.city': 'NYC'
});
```

### منطقی جوڑ {#logical-composition}

```typescript
// AND across value fields
await storage.query({
  $and: [
    { category: 'work' },
    { priority: { $lte: 2 } }
  ]
});

// OR
await storage.query({
  $or: [
    { category: 'work' },
    { category: 'project' }
  ]
});

// NOT
await storage.query({
  $not: { category: 'archived' }
});
```

> **ٹیگز پر کوئری نہیں ہو سکتی۔** `tags` پر لگی شرط سے کچھ نہیں ملتا۔ ٹیگ والی چیزوں پر کام کرنے کے لیے `storage.clear({ tags: ['work'] })` استعمال کریں۔

### کئی شرطیں ملانا {#combine-criteria}

```typescript
// Multiple value fields are ANDed together
await storage.query({
  status: 'published',
  category: 'work'
});
```

## کوئری کے آپشنز {#query-options}

`query()` دوسرا، اختیاری آرگیومنٹ لیتا ہے: ترتیب لگانے، صفحات بنانے اور فیلڈز چننے کے لیے۔ ہر جگہ **ویلیو کے فیلڈز کے سادہ نام** لکھیں (انجن انہیں محفوظ ویلیو پر ڈھونڈتا ہے)۔

```typescript
interface QueryOptions {
  sort?: string | Record<string, 1 | -1>; // bare value field(s); 1 = asc, -1 = desc
  skip?: number;                          // skip N results (pagination)
  limit?: number;                         // cap result count
  select?: string[];                      // project only these value fields
}
// `storage?: StorageType` (from StorageOptions) is also accepted to restrict the query to one backend.
```

```typescript
// Page 2 of work docs, highest priority first, only the title field
await storage.query(
  { category: 'work' },
  { sort: { priority: -1 }, skip: 20, limit: 10, select: ['title'] }
);
```

## عملی مثال {#real-world-example}

```typescript
import { defineStorage, type Strata } from 'strata-storage';

interface Doc {
  title: string;
  category: string;
  createdAt: number;
}

class DocumentStore {
  private storage: Strata = defineStorage();

  async saveDocument(id: string, doc: Doc) {
    // Put filterable fields inside the value
    await this.storage.set(`doc:${id}`, doc);
  }

  async findByCategory(category: string) {
    return this.storage.query<Doc>({ category });
  }

  async findWorkDocuments() {
    return this.storage.query<Doc>(
      { category: 'work' },
      { sort: { createdAt: -1 } }
    );
  }

  async searchByTitle(term: string) {
    // Substring matching uses $regex
    return this.storage.query<Doc>({
      title: { $regex: term }
    });
  }
}

// Usage
const docs = new DocumentStore();
await docs.saveDocument('1', { title: 'Plan', category: 'work', createdAt: Date.now() });
const work = await docs.findWorkDocuments();
```

## کارکردگی {#performance}

- `query()` چنے ہوئے اڈاپٹر کی ہر کی پڑھ کر ڈی کوڈ کرتا ہے، پھر میموری میں چھانتا ہے؛ کوئی انڈیکس نہیں ہے۔
- پہلے دائرہ چھوٹا کریں: `{ storage }` سے ایک اسٹوریج چنیں، یا `storage.keys(pattern)` سے کیز پہلے ہی چھان لیں۔
- بڑے نتائج کو صفحات میں بانٹنے کے لیے `limit` / `skip` استعمال کریں۔

## API حوالہ {#api-reference}

```typescript
// Each field maps to a literal value or an operators object.
type QueryCondition = {
  [field: string]: unknown | QueryOperators;
};

interface QueryOperators {
  $eq?: unknown;
  $ne?: unknown;
  $gt?: number | string;
  $gte?: number | string;
  $lt?: number | string;
  $lte?: number | string;
  $in?: unknown[];
  $nin?: unknown[];
  $regex?: string | RegExp;
  $exists?: boolean;
  $type?: string;
  $and?: QueryCondition[];
  $or?: QueryCondition[];
  $not?: QueryCondition;
}

// query() resolves to:
type QueryResult<T> = Array<{ key: string; value: T }>;
```

## یہ بھی دیکھیں {#see-also}

- [TTL API](./ttl.md)
- [سنک API](./sync.md)
- [مائیگریشن API](./migration.md)
