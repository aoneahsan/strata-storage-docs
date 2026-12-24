---
title: "クエリ API：演算子とオプション"
sidebar_label: "クエリ API"
description: "Strata Storage の query() API：対応する演算子、クエリのオプション、値のフィールドと論理の組み合わせの例、キーで絞り込めない理由。"
---
# クエリ API

保存したデータを検索し、絞り込む高度な機能です。

## 概要 {#overview}

Strata Storage には、依存ゼロで MongoDB 風の演算子を持つクエリエンジンが付属しています。クエリが照合するのは**復元したユーザーの値**、つまり `set()` に渡したオブジェクトそのもので、**フィールド名だけ**を使います（例：`{ price: { $gte: 10 } }`、入れ子のフィールドなら `{ 'address.city': 'NYC' }` のようなドット付きのパス）。

クエリのメソッドは `query(condition, options?)` の 1 つだけです。`{ key, value }` オブジェクトの配列を返します。

> **検索できないもの。** `query()` に見えるのは保存された値だけです。ラッパーのフィールド `key`、`tags`、`created`、`updated`、`expires`、`metadata` は検索**できません**。`{ tags: { $in: ['work'] } }` や `{ 'value.price': 1 }` のような条件は、何にも一致しません。キーで絞り込むには `storage.keys(pattern)` を、タグの付いた項目を扱うには `storage.clear({ tags: ['work'] })` を使ってください。

> `queryKeys()` や `queryValues()` というメソッドは**ありません**。結果から取り出してください：`(await storage.query(...)).map(r => r.key)`。

> クエリに**設定は必要ありません**。`query` という設定項目はありません。`set()` でデータを保存し、`query()` を呼ぶだけです。

## かんたんな例 {#quick-example}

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

## データを保存する {#storing-data}

`query()` は保存した値の**中の**フィールドで絞り込むので、絞り込みに使いたいものはすべて値のオブジェクトに入れてください。

```typescript
await storage.set('doc1', { title: 'Meeting Notes', category: 'work', priority: 1 });
await storage.set('doc2', { title: 'Personal Reminder', category: 'personal', priority: 3 });
await storage.set('doc3', { title: 'Project Plan', category: 'work', priority: 2 });
```

> `set()` の `tags` オプション（`{ tags: ['work'] }`）も役に立ちますが、タグの付いた項目を選ぶのは `query()` ではなく `storage.clear({ tags })` です。

## 対応する演算子 {#supported-operators}

クエリエンジンが対応するのは、次の演算子**だけ**です。

| 演算子 | 意味 |
|----------|---------|
| `$eq` / `$ne` | 等しい / 等しくない |
| `$gt` / `$gte` / `$lt` / `$lte` | 数値 / 文字列 / 日付の比較 |
| `$in` / `$nin` | 値が配列のいずれかである（ない）。値が配列のフィールド（例：値の中の `roles` 配列）では、挙げた値のどれかを含むときに一致 |
| `$regex` | 文字列フィールドの正規表現での照合 |
| `$exists` | フィールドがある / ない |
| `$type` | フィールドが指定した JS の型（`'string'`、`'number'`、`'array'`、`'date'` など）である |
| `$and` / `$or` / `$not` | 条件の論理的な組み合わせ |

> `$startsWith`、`$endsWith`、`$contains`、`$between` は**ありません**。前方一致（`{ $regex: '^value' }`）と部分一致（`{ $regex: 'value' }`）には `$regex` を、範囲には `$gte` と `$lte` を使ってください。

## query(condition, options?) {#querycondition-options}

条件でデータを検索します。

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

結果から、一致したキーだけ、または値だけを取り出します。

```typescript
const matches = await storage.query({ category: 'work' });
const keys = matches.map(r => r.key);     // ['doc1', 'doc3']
const values = matches.map(r => r.value); // [{...}, {...}]
```

## クエリの例 {#query-examples}

### キーで絞り込む（`query()` ではなく） {#filtering-by-key-not-via-query}

`query()` はキーで絞り込めません。`key` はラッパーのフィールドで、保存された値の一部ではないからです。キーを照合するには `storage.keys(pattern)` を使ってください。

```typescript
// Keys starting with 'user:'
await storage.keys('user:');

// Keys matching a RegExp
await storage.keys(/^user:.*$/);
```

### 値のフィールドを照合する {#match-value-fields}

フィールド名だけを使います。入れ子のフィールドには、値のルートからのドット付きのパス（例：`'address.city'`）を使います。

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

### 論理の組み合わせ {#logical-composition}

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

> **タグは検索できません。** `tags` への条件は何にも一致しません。タグの付いた項目を扱うには `storage.clear({ tags: ['work'] })` を使ってください。

### 条件を組み合わせる {#combine-criteria}

```typescript
// Multiple value fields are ANDed together
await storage.query({
  status: 'published',
  category: 'work'
});
```

## クエリのオプション {#query-options}

`query()` は、並べ替え、ページ分け、項目の選択のための 2 番目の引数を受け取れます。どこでも**値のフィールド名だけ**を使ってください（エンジンが保存された値に対して解決します）。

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

## 実践的な例 {#real-world-example}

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

## 性能 {#performance}

- `query()` は、対象のアダプターのすべてのキーを読んで復元し、メモリ内で絞り込みます。インデックスはありません。
- まず対象を狭めてください。`{ storage }` で保存先を 1 つ選ぶか、`storage.keys(pattern)` でキーを先に絞り込みます。
- 大きな結果は `limit` / `skip` でページに分けてください。

## API リファレンス {#api-reference}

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

## 関連項目 {#see-also}

- [TTL API](./ttl.md)
- [同期 API](./sync.md)
- [移行 API](./migration.md)
