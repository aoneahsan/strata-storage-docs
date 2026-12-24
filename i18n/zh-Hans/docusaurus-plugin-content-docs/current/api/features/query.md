---
title: "查询 API：运算符和选项"
sidebar_label: "查询 API"
description: "Strata Storage 的 query() API：支持的运算符、查询选项、按值的字段和逻辑组合查询的示例，以及为什么不能在这里按键过滤。"
---
# 查询 API

对已存数据进行高级查询和过滤。

## 概览 {#overview}

Strata Storage 自带零依赖的查询引擎，运算符与 MongoDB 类似。查询匹配的是**解码后的用户值**，也就是你传给 `set()` 的那个对象，并使用**直接的字段名**（例如 `{ price: { $gte: 10 } }`，嵌套字段则用点号路径，如 `{ 'address.city': 'NYC' }`）。

唯一的查询方法是 `query(condition, options?)`。它返回由 `{ key, value }` 对象组成的数组。

> **哪些内容无法查询。** `query()` 只能看到存储的值。包装层字段 `key`、`tags`、`created`、`updated`、`expires` 和 `metadata` **无法**查询，像 `{ tags: { $in: ['work'] } }` 或 `{ 'value.price': 1 }` 这样的条件不会匹配任何内容。要按键过滤，请用 `storage.keys(pattern)`；要处理带标签的条目，请用 `storage.clear({ tags: ['work'] })`。

> **没有** `queryKeys()` 或 `queryValues()` 方法。要得到键或值，请对结果做映射：`(await storage.query(...)).map(r => r.key)`。

> 查询**不需要配置**，没有 `query` 配置项。只要用 `set()` 写入数据，再调用 `query()` 即可。

## 简短示例 {#quick-example}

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

## 存储数据 {#storing-data}

`query()` 按存储的值**内部**的字段过滤，所以想用来过滤的内容都要放进值对象里：

```typescript
await storage.set('doc1', { title: 'Meeting Notes', category: 'work', priority: 1 });
await storage.set('doc2', { title: 'Personal Reminder', category: 'personal', priority: 3 });
await storage.set('doc3', { title: 'Project Plan', category: 'work', priority: 2 });
```

> `set()` 的 `tags` 选项（`{ tags: ['work'] }`）仍然有用，但带标签的条目要通过 `storage.clear({ tags })` 选择，而不是 `query()`。

## 支持的运算符 {#supported-operators}

查询引擎**只**支持这些运算符：

| 运算符 | 含义 |
|----------|---------|
| `$eq` / `$ne` | 等于 / 不等于 |
| `$gt` / `$gte` / `$lt` / `$lte` | 数字 / 字符串 / 日期比较 |
| `$in` / `$nin` | 值（不）在数组之中；如果字段本身是数组（例如值里面的 `roles` 数组），只要它包含所列的任何一个值就匹配 |
| `$regex` | 用正则表达式匹配字符串字段 |
| `$exists` | 字段存在 / 不存在 |
| `$type` | 字段属于某种 JS 类型（`'string'`、`'number'`、`'array'`、`'date'` 等） |
| `$and` / `$or` / `$not` | 子条件的逻辑组合 |

> **没有** `$startsWith`、`$endsWith`、`$contains` 或 `$between`。匹配前缀（`{ $regex: '^value' }`）或子字符串（`{ $regex: 'value' }`）请用 `$regex`，范围请用 `$gte` + `$lte`。

## query(condition, options?) {#querycondition-options}

按条件查询数据：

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

对结果做映射，只取匹配的键或值：

```typescript
const matches = await storage.query({ category: 'work' });
const keys = matches.map(r => r.key);     // ['doc1', 'doc3']
const values = matches.map(r => r.value); // [{...}, {...}]
```

## 查询示例 {#query-examples}

### 按键过滤（不通过 `query()`） {#filtering-by-key-not-via-query}

`query()` 不能按键过滤，因为 `key` 是包装层字段，不属于存储的值。要匹配键，请改用 `storage.keys(pattern)`：

```typescript
// Keys starting with 'user:'
await storage.keys('user:');

// Keys matching a RegExp
await storage.keys(/^user:.*$/);
```

### 匹配值的字段 {#match-value-fields}

使用直接的字段名；嵌套字段用从值的根开始的点号路径（例如 `'address.city'`）。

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

### 逻辑组合 {#logical-composition}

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

> **标签无法查询。** 针对 `tags` 的条件不会匹配任何内容。要处理带标签的条目，请用 `storage.clear({ tags: ['work'] })`。

### 组合多个条件 {#combine-criteria}

```typescript
// Multiple value fields are ANDed together
await storage.query({
  status: 'published',
  category: 'work'
});
```

## 查询选项 {#query-options}

`query()` 接受可选的第二个参数，用于排序、分页和选取字段。所有地方都使用**值的直接字段名**（引擎会在存储的值中查找它们）。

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

## 真实场景示例 {#real-world-example}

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

- `query()` 会读取并解码目标适配器中的每个键，然后在内存中过滤，没有索引。
- 先缩小范围：用 `{ storage }` 选定一个后端，或先用 `storage.keys(pattern)` 过滤键。
- 用 `limit` / `skip` 给大量结果分页。

## API 参考 {#api-reference}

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

## 另请参阅 {#see-also}

- [TTL API](./ttl.md)
- [同步 API](./sync.md)
- [迁移 API](./migration.md)
