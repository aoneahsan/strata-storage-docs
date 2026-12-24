---
title: "واجهة الاستعلام: المعاملات والخيارات"
sidebar_label: "واجهة الاستعلام"
description: "واجهة query()‎ في Strata Storage: المعاملات المدعومة، وخيارات الاستعلام، وأمثلة على حقول القيمة والتركيب المنطقي، ولماذا لا تُصفّى المفاتيح هنا."
---
# واجهة الاستعلام

قدرات متقدمة للاستعلام في البيانات المخزّنة وتصفيتها.

## نظرة عامة {#overview}

يتضمن Strata Storage محرك استعلام بلا اعتماديات بمعاملات شبيهة بـ MongoDB. يطابق الاستعلام **قيمة المستخدم بعد فك ترميزها**، أي الكائن نفسه الممرر إلى `set()`، باستخدام **أسماء الحقول المجردة** (مثل `{ price: { $gte: 10 } }`، أو مسار بنقاط مثل `{ 'address.city': 'NYC' }` لحقل متداخل).

دالة الاستعلام الوحيدة هي `query(condition, options?)`. وتعيد مصفوفة من كائنات `{ key, value }`.

> **ما لا يمكن الاستعلام عنه.** لا ترى `query()` إلا القيمة المخزّنة. حقول الغلاف `key` و`tags` و`created` و`updated` و`expires` و`metadata` **لا** يمكن الاستعلام عنها؛ فشرط مثل `{ tags: { $in: ['work'] } }` أو `{ 'value.price': 1 }` لا يطابق شيئًا. للتصفية حسب المفتاح تُستخدم `storage.keys(pattern)`؛ وللتعامل مع العناصر الموسومة تُستخدم `storage.clear({ tags: ['work'] })`.

> **لا** توجد دالة `queryKeys()` ولا `queryValues()`. تُستخرج المفاتيح أو القيم من النتائج: `(await storage.query(...)).map(r => r.key)`.

> **لا يحتاج** الاستعلام إلى إعدادات؛ فلا توجد كتلة إعدادات `query`. تُخزَّن البيانات بـ `set()` وتُستدعى `query()`.

## مثال سريع {#quick-example}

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

## تخزين البيانات {#storing-data}

تصفّي `query()` حسب الحقول **داخل** القيمة المخزّنة، فينبغي وضع كل ما يُراد التصفية به في كائن القيمة:

```typescript
await storage.set('doc1', { title: 'Meeting Notes', category: 'work', priority: 1 });
await storage.set('doc2', { title: 'Personal Reminder', category: 'personal', priority: 3 });
await storage.set('doc3', { title: 'Project Plan', category: 'work', priority: 2 });
```

> لا يزال خيار `tags` في `set()` ‏(`{ tags: ['work'] }`) مفيدًا، لكن العناصر الموسومة تُختار عبر `storage.clear({ tags })`، لا `query()`.

## المعاملات المدعومة {#supported-operators}

يدعم محرك الاستعلام هذه المعاملات **فقط**:

| المعامل | المعنى |
|----------|---------|
| `$eq` / `$ne` | يساوي / لا يساوي |
| `$gt` / `$gte` / `$lt` / `$lte` | مقارنة أرقام / نصوص / تواريخ |
| `$in` / `$nin` | القيمة (ليست) واحدة من مصفوفة؛ وللحقل الذي قيمته مصفوفة (مثل مصفوفة `roles` داخل القيمة) تحدث المطابقة إذا احتوى الحقل أيًا من القيم المذكورة |
| `$regex` | مطابقة تعبير نمطي على حقل نصي |
| `$exists` | الحقل موجود / غير موجود |
| `$type` | الحقل من نوع JS معيّن (`'string'` و`'number'` و`'array'` و`'date'` وغيرها) |
| `$and` / `$or` / `$not` | تركيب منطقي للشروط الفرعية |

> **لا** يوجد `$startsWith` ولا `$endsWith` ولا `$contains` ولا `$between`. تُستخدم `$regex` لمطابقة البادئة (`{ $regex: '^value' }`) أو الجزء (`{ $regex: 'value' }`)، و`$gte` مع `$lte` للنطاقات.

## query(condition, options?) {#querycondition-options}

استعلام عن البيانات بشرط:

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

الحصول على المفاتيح أو القيم المطابقة وحدها من النتائج:

```typescript
const matches = await storage.query({ category: 'work' });
const keys = matches.map(r => r.key);     // ['doc1', 'doc3']
const values = matches.map(r => r.value); // [{...}, {...}]
```

## أمثلة الاستعلام {#query-examples}

### التصفية حسب المفتاح (ليس عبر `query()`) {#filtering-by-key-not-via-query}

لا تستطيع `query()` التصفية حسب المفتاح؛ فـ `key` حقل في الغلاف وليس جزءًا من القيمة المخزّنة. لمطابقة المفاتيح تُستخدم `storage.keys(pattern)`:

```typescript
// Keys starting with 'user:'
await storage.keys('user:');

// Keys matching a RegExp
await storage.keys(/^user:.*$/);
```

### مطابقة حقول القيمة {#match-value-fields}

تُستخدم أسماء الحقول المجردة؛ وللحقل المتداخل يُستخدم مسار بنقاط من جذر القيمة (مثل `'address.city'`).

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

### التركيب المنطقي {#logical-composition}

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

> **لا يمكن الاستعلام عن الوسوم.** الشرط على `tags` لا يطابق شيئًا. للتعامل مع العناصر الموسومة تُستخدم `storage.clear({ tags: ['work'] })`.

### جمع المعايير {#combine-criteria}

```typescript
// Multiple value fields are ANDed together
await storage.query({
  status: 'published',
  category: 'work'
});
```

## خيارات الاستعلام {#query-options}

تقبل `query()` معاملًا ثانيًا اختياريًا للترتيب وترقيم الصفحات واختيار الحقول. تُستخدم **أسماء حقول القيمة المجردة** في كل مكان (يحلها المحرك على القيمة المخزّنة).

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

## مثال واقعي {#real-world-example}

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

## الأداء {#performance}

- تقرأ `query()` كل مفتاح في المحوّل المستهدف وتفك ترميزه، ثم تصفّي في الذاكرة؛ ولا يوجد فهرس.
- ينبغي تضييق المجموعة أولًا: اختيار مكان تخزين واحد بـ `{ storage }`، أو تصفية المفاتيح مسبقًا بـ `storage.keys(pattern)`.
- تُستخدم `limit` / `skip` لتقسيم النتائج الكبيرة إلى صفحات.

## مرجع API {#api-reference}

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

## انظر أيضًا {#see-also}

- [واجهة TTL](./ttl.md)
- [واجهة المزامنة](./sync.md)
- [واجهة الترحيل](./migration.md)
