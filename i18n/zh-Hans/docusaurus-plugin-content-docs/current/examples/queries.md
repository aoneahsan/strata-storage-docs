---
title: "查询已存的值"
topics: [examples, query]
description: "在浏览器中写入并读回，用支持的运算符和结果选项查询解码后的 Strata Storage 值，以及它的限制：不能查询键、包装层或索引。"
---

# 查询已存的值

Strata Storage 的 `query()` 从所选适配器读取值，并匹配解码后的值的字段。它不查询存储键、包装层元数据或数据库索引。

- [在浏览器中写入并读回](#round-trip)
- [运算符和结果选项](#operators)
- [限制](#limits)

<a id="round-trip"></a>
## 🔎 在浏览器中写入并读回 {#round-trip}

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

传给 `query()` 的对象直接写值的字段名。请使用 `status`，而不是 `value.status`；返回的 `key` 在值之外，不是条件字段。

<a id="operators"></a>
## 🧭 运算符和结果选项 {#operators}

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

支持的比较包括 `$eq`、`$ne`、`$gt`、`$gte`、`$lt`、`$lte`、`$in`、`$nin`、`$regex`、`$exists` 和 `$type`。`$and`、`$or` 和 `$not` 用来组合条件。对于数组字段，只要所列的任何一个操作数出现在数组中，`$in` 就匹配；它不检查 Strata 包装层的标签。

`sort`、`skip` 和 `limit` 在匹配之后处理返回的数组。`select` 选取值的字段。结果仍然是 `{ key, value }` 记录组成的数组。

<a id="limits"></a>
## ⚠️ 限制 {#limits}

`query()` 会扫描所选适配器的键并解码它们的值。`indexedDB` 和 `sqlite` 适配器不通过 `StrataConfig` 提供数据库索引。大型或共享的数据集请在服务器上查询和汇总；这个客户端 API 适用于有限的本地数据。
