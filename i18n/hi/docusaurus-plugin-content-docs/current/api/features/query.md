---
title: "क्वेरी API: ऑपरेटर और विकल्प"
sidebar_label: "क्वेरी API"
description: "Strata Storage का query() API: सपोर्ट किए ऑपरेटर, क्वेरी के विकल्प, वैल्यू के फ़ील्ड और तर्क जोड़ने के उदाहरण, और यहाँ की से फ़िल्टर क्यों नहीं होता।"
---
# क्वेरी API

स्टोर किए डेटा पर उन्नत क्वेरी और फ़िल्टर।

## एक नज़र में {#overview}

Strata Storage में MongoDB जैसे ऑपरेटर वाला क्वेरी इंजन है, जिसकी कोई डिपेंडेंसी नहीं। क्वेरी **डीकोड की हुई यूज़र वैल्यू** से मिलान करती है, यानी ठीक उसी ऑब्जेक्ट से जो आपने `set()` को दिया था, और **सिर्फ़ फ़ील्ड के नाम** से (जैसे `{ price: { $gte: 10 } }`, या अंदर के फ़ील्ड के लिए `{ 'address.city': 'NYC' }` जैसा डॉट वाला पाथ)।

क्वेरी का एक ही मेथड है: `query(condition, options?)`। यह `{ key, value }` ऑब्जेक्ट की सूची लौटाता है।

> **किस पर क्वेरी नहीं हो सकती।** `query()` को सिर्फ़ स्टोर की हुई वैल्यू दिखती है। रैपर के फ़ील्ड `key`, `tags`, `created`, `updated`, `expires` और `metadata` पर क्वेरी **नहीं** हो सकती; `{ tags: { $in: ['work'] } }` या `{ 'value.price': 1 }` जैसी शर्त से कुछ नहीं मिलता। की से छाँटना हो, तो `storage.keys(pattern)`; टैग वाली चीज़ों पर काम करना हो, तो `storage.clear({ tags: ['work'] })` इस्तेमाल करें।

> `queryKeys()` या `queryValues()` नाम का कोई मेथड **नहीं** है। नतीजों से कीज़ या वैल्यू निकाल लें: `(await storage.query(...)).map(r => r.key)`।

> क्वेरी को **कोई कॉन्फ़िगरेशन नहीं चाहिए**; `query` नाम का कॉन्फ़िगरेशन ब्लॉक नहीं है। बस `set()` से डेटा रखें और `query()` कॉल करें।

## झटपट उदाहरण {#quick-example}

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

## डेटा रखना {#storing-data}

`query()` स्टोर की हुई वैल्यू के **अंदर** के फ़ील्ड पर फ़िल्टर करता है, इसलिए जिस पर भी फ़िल्टर करना हो, उसे वैल्यू के ऑब्जेक्ट में रखें:

```typescript
await storage.set('doc1', { title: 'Meeting Notes', category: 'work', priority: 1 });
await storage.set('doc2', { title: 'Personal Reminder', category: 'personal', priority: 3 });
await storage.set('doc3', { title: 'Project Plan', category: 'work', priority: 2 });
```

> `set()` का `tags` विकल्प (`{ tags: ['work'] }`) अब भी काम का है, पर टैग वाली चीज़ें `query()` से नहीं, `storage.clear({ tags })` से चुनी जाती हैं।

## सपोर्ट किए ऑपरेटर {#supported-operators}

क्वेरी इंजन **सिर्फ़** इन ऑपरेटर का सपोर्ट करता है:

| ऑपरेटर | मतलब |
|----------|---------|
| `$eq` / `$ne` | बराबर / बराबर नहीं |
| `$gt` / `$gte` / `$lt` / `$lte` | संख्या / स्ट्रिंग / तारीख़ की तुलना |
| `$in` / `$nin` | वैल्यू सूची में से एक है (या नहीं है); जिस फ़ील्ड में सूची हो (जैसे वैल्यू के अंदर `roles`), वह तब मेल खाता है जब उसमें दी गई कोई भी वैल्यू हो |
| `$regex` | स्ट्रिंग फ़ील्ड पर रेगुलर एक्सप्रेशन का मिलान |
| `$exists` | फ़ील्ड मौजूद है / नहीं है |
| `$type` | फ़ील्ड किसी JS टाइप का है (`'string'`, `'number'`, `'array'`, `'date'`, ...) |
| `$and` / `$or` / `$not` | छोटी शर्तों को तर्क से जोड़ना |

> `$startsWith`, `$endsWith`, `$contains` या `$between` **नहीं** हैं। शुरुआत (`{ $regex: '^value' }`) या बीच के हिस्से (`{ $regex: 'value' }`) के मिलान के लिए `$regex`, और दायरे के लिए `$gte` + `$lte` इस्तेमाल करें।

## query(condition, options?) {#querycondition-options}

शर्त के आधार पर डेटा की क्वेरी:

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

नतीजों से सिर्फ़ मेल खाने वाली कीज़ या वैल्यू लें:

```typescript
const matches = await storage.query({ category: 'work' });
const keys = matches.map(r => r.key);     // ['doc1', 'doc3']
const values = matches.map(r => r.value); // [{...}, {...}]
```

## क्वेरी के उदाहरण {#query-examples}

### की से छाँटना (`query()` से नहीं) {#filtering-by-key-not-via-query}

`query()` की से नहीं छाँट सकता; `key` रैपर का फ़ील्ड है, स्टोर की हुई वैल्यू का हिस्सा नहीं। कीज़ के मिलान के लिए `storage.keys(pattern)` इस्तेमाल करें:

```typescript
// Keys starting with 'user:'
await storage.keys('user:');

// Keys matching a RegExp
await storage.keys(/^user:.*$/);
```

### वैल्यू के फ़ील्ड का मिलान {#match-value-fields}

सिर्फ़ फ़ील्ड के नाम लिखें; अंदर के फ़ील्ड के लिए वैल्यू की जड़ से डॉट वाला पाथ दें (जैसे `'address.city'`)।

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

### तर्क जोड़ना {#logical-composition}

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

> **टैग पर क्वेरी नहीं हो सकती।** `tags` पर लगी शर्त से कुछ नहीं मिलता। टैग वाली चीज़ों पर काम करने के लिए `storage.clear({ tags: ['work'] })` इस्तेमाल करें।

### कई शर्तें मिलाना {#combine-criteria}

```typescript
// Multiple value fields are ANDed together
await storage.query({
  status: 'published',
  category: 'work'
});
```

## क्वेरी के विकल्प {#query-options}

`query()` दूसरा, वैकल्पिक आर्ग्युमेंट लेता है: क्रम लगाने, पेज बाँटने और फ़ील्ड चुनने के लिए। हर जगह **वैल्यू के फ़ील्ड के सादे नाम** लिखें (इंजन उन्हें स्टोर की हुई वैल्यू पर ढूँढता है)।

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

## असली उदाहरण {#real-world-example}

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

## परफ़ॉर्मेंस {#performance}

- `query()` चुने हुए अडैप्टर की हर की पढ़कर डीकोड करता है, फिर मेमोरी में छाँटता है; कोई इंडेक्स नहीं है।
- पहले दायरा छोटा करें: `{ storage }` से एक स्टोरेज चुनें, या `storage.keys(pattern)` से कीज़ पहले ही छाँट लें।
- बड़े नतीजों को पेजों में बाँटने के लिए `limit` / `skip` इस्तेमाल करें।

## API रेफ़रेंस {#api-reference}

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

## यह भी देखें {#see-also}

- [TTL API](./ttl.md)
- [सिंक API](./sync.md)
- [माइग्रेशन API](./migration.md)
