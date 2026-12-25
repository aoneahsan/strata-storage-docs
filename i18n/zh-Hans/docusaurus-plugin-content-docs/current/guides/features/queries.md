---
title: "查询指南：过滤已存的值"
description: "用类似 MongoDB 的条件和直接的字段名，过滤 Strata Storage 中已存的值：运算符、查询选项，以及本地查询的限制。"
sidebar_label: "查询指南"
---

# 查询指南

在 Strata Storage 中用类似 MongoDB 的查询来搜索和过滤数据的指南。

## 概览 {#overview}

Strata Storage 提供强大的查询引擎，支持复杂的过滤，与 MongoDB 的查询语法相似。

> **重要：查询用直接的字段名匹配你所存的值。** `storage.query(condition)` 用**直接的**字段名（嵌套字段用点号），在你所存的**解码后的值**上检查每个条件。**不要**给字段加 `value.` 前缀，`{ 'value.age': 18 }` 不会匹配任何内容。
>
> 记录的**包装层**不是值，所以包装层元数据**无法**查询：存储**键**、传给 `set(key, value, { tags })` 的**标签**，以及 `created` / `updated` / `expires` 时间戳，都不能用 `query()` 过滤。要选出某一类记录，请在值中存一个区分字段（例如 `type: 'user'`）并查询它；要按标签批量操作，请用 `clear({ tags })`。（如果*你的值上*有一个名称就叫 `tags` 的属性，当然可以用 `{ tags: ... }` 查询。）

## 快速入门 {#quick-start}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();

// Simple query — match fields on the stored value by bare name
const users = await storage.query({
  age: { $gte: 18 }
});

// Complex query
const results = await storage.query({
  $and: [
    { status: 'active' },
    { roles: { $in: ['premium'] } },
    { createdAt: { $gt: new Date('2024-01-01').getTime() } }
  ]
});
```

## 查询语法 {#query-syntax}

### 基本查询 {#basic-queries}

```typescript
// Exact match
await storage.query({ name: 'John' });

// Multiple conditions (implicit AND)
await storage.query({
  age: { $gte: 18 },
  city: 'New York'
});
```

### 比较运算符 {#comparison-operators}

```typescript
// Numeric comparisons
await storage.query({ age: { $gt: 18 } });   // Greater than
await storage.query({ age: { $gte: 18 } });  // Greater than or equal
await storage.query({ age: { $lt: 65 } });   // Less than
await storage.query({ age: { $lte: 65 } });  // Less than or equal
await storage.query({ age: { $eq: 25 } });   // Equal
await storage.query({ age: { $ne: 25 } });   // Not equal

// Range query (inclusive lo/hi — combined operators are AND-ed)
await storage.query({
  price: { $gte: 10, $lte: 100 }
});
```

### 字符串运算符 {#string-operators}

```typescript
// String matching
await storage.query({
  name: { $regex: '^John' },
  email: { $regex: '@example.com$' },
  description: { $regex: 'important' }
});

// Regular expression
await storage.query({
  username: { $regex: /^user_\d+$/ }
});
```

### 数组运算符 {#array-operators}

```typescript
// Array contains ($in matches when the array holds any listed element).
// `tags` here is an array property ON the stored value — not the metadata tags
// passed to set(key, value, { tags }), which query() cannot see.
await storage.query({
  tags: { $in: ['featured'] }
});

// Array contains any
await storage.query({
  tags: { $in: ['premium', 'featured'] }
});

// Array contains all — $and of memberships
await storage.query({
  // $containsAll = every tag present
  $and: [
    { tags: { $in: ['verified'] } },
    { tags: { $in: ['premium'] } }
  ]
});

// Array length is NOT a supported operator — filter on the results client-side:
const withManyItems = (await storage.query({ items: { $exists: true } }))
  .filter((r) => Array.isArray(r.value.items) && r.value.items.length >= 5);
```

### 逻辑运算符 {#logical-operators}

```typescript
// AND
await storage.query({
  $and: [
    { status: 'active' },
    { age: { $gte: 18 } }
  ]
});

// OR
await storage.query({
  $or: [
    { role: 'admin' },
    { role: 'moderator' }
  ]
});

// NOT
await storage.query({
  $not: { status: 'deleted' }
});
```

### 日期查询 {#date-queries}

```typescript
// Date comparisons run against timestamp fields you store ON the value.
// (The wrapper's created / updated / expires timestamps are NOT queryable.)
await storage.query({
  createdAt: { $gt: new Date('2024-01-01').getTime() },
  updatedAt: { $lt: Date.now() - 86400000 } // 24 hours ago
});
```

## 高级查询 {#advanced-queries}

### 查询嵌套对象 {#nested-object-queries}

```typescript
// Query nested properties
await storage.query({
  'address.city': 'New York',
  'address.zip': { $regex: '^10' }
});

// Complex nested queries ($in checks array membership)
await storage.query({
  orders: {
    $in: [{
      status: 'completed',
      amount: { $gte: 100 }
    }]
  }
});
```

### 按键过滤 {#filtering-by-key}

`query()` 匹配存储的**值**，而不是存储**键**：`{ key: { $regex: ... } }` 查询的是你的值上名称就叫 `key` 的属性（这几乎从来不是你想要的）。要按键选择，请列出键并自己过滤，然后读取需要的那些：

```typescript
// Filter keys by pattern (query() cannot do this)
const userKeys = (await storage.keys()).filter((k) => k.startsWith('user:'));
const users = await Promise.all(userKeys.map((k) => storage.get(k)));

// Better: store a discriminator field on the value and query it
await storage.set('user:1', { type: 'user', name: 'John', status: 'active' });
const activeUsers = await storage.query({ type: 'user', status: 'active' });
```

### 查询嵌入的元数据 {#querying-embedded-metadata}

记录包装层的 `metadata` 和字节 `size` **无法**查询。如果需要按这类属性过滤，请把它们作为普通字段放进值里，再用直接的名称查询：

```typescript
await storage.set('doc:1', {
  source: 'api',
  version: 3,
  payload: { /* ... */ }
});

await storage.query({
  source: 'api',
  version: { $gte: 2 }
});
```

## 查询选项 {#query-options}

```typescript
// Limit results
const top10 = await storage.query(condition, {
  limit: 10
});

// Skip results (pagination)
const page2 = await storage.query(condition, {
  skip: 20,
  limit: 10
});

// Sort results (sort keys are bare value-field names — the engine reads value.<field>)
const sorted = await storage.query(condition, {
  sort: {
    createdAt: -1, // Descending
    name: 1        // Ascending
  }
});
```

## 真实场景示例 {#real-world-examples}

### 用户管理 {#user-management}

```typescript
class UserQuery {
  async findActiveUsers() {
    return await storage.query({
      type: 'user',
      status: 'active',
      lastLogin: {
        $gt: Date.now() - 30 * 24 * 60 * 60 * 1000 // 30 days
      }
    });
  }
  
  async findUsersByRole(role: string) {
    return await storage.query({
      type: 'user',
      roles: { $in: [role] }
    });
  }
  
  async findPremiumUsers() {
    return await storage.query({
      type: 'user',
      $or: [
        { subscription: 'premium' },
        { subscription: 'enterprise' }
      ]
    });
  }
}
```

### 产品目录 {#product-catalog}

```typescript
class ProductQuery {
  async searchProducts(criteria: SearchCriteria) {
    const query: QueryCondition = {
      type: 'product'
    };
    
    if (criteria.category) {
      query.category = criteria.category;
    }
    
    if (criteria.minPrice || criteria.maxPrice) {
      query.price = {
        $gte: criteria.minPrice || 0,
        $lte: criteria.maxPrice || Infinity
      };
    }
    
    if (criteria.inStock) {
      query.stock = { $gt: 0 };
    }
    
    if (criteria.tags?.length) {
      // `tags` is an array property on the product value
      query.tags = { $in: criteria.tags };
    }
    
    return await storage.query(query, {
      sort: { popularity: -1 },
      limit: criteria.limit || 20
    });
  }
}
```

### 分析和报告 {#analytics--reporting}

```typescript
class Analytics {
  async getDailyStats(date: Date) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);
    
    return await storage.query({
      type: 'event',
      createdAt: { $gte: start.getTime(), $lte: end.getTime() }
    });
  }
  
  async getErrorLogs(severity: string) {
    return await storage.query({
      type: 'log',
      level: severity,
      resolved: false
    }, {
      sort: { createdAt: -1 },
      limit: 100
    });
  }
}
```

## 性能优化 {#performance-optimization}

### 选择存储 {#storage-choice}

```typescript
// Choose IndexedDB for persistence; query() still scans stored values.
const storage = defineStorage({
  defaultStorages: ['indexedDB', 'memory']
});
```

### 优化查询 {#query-optimization}

```typescript
// query() scans every key in the selected storage and matches the decoded value,
// so keep conditions selective and cap the result set with `limit`.

// Good — selective conditions + a limit
await storage.query({
  type: 'user',
  status: 'active'
}, { limit: 50 });

// Costly — matches a large share of records
await storage.query({
  status: 'active'
});
```

### 缓存查询结果 {#caching-query-results}

```typescript
class CachedQuery {
  private cache = new Map();
  
  async query(condition: QueryCondition, ttl = 60000) {
    const cacheKey = JSON.stringify(condition);
    const cached = this.cache.get(cacheKey);
    
    if (cached && cached.expires > Date.now()) {
      return cached.results;
    }
    
    const results = await storage.query(condition);
    this.cache.set(cacheKey, {
      results,
      expires: Date.now() + ttl
    });
    
    return results;
  }
}
```

## 限制 {#limitations}

1. **没有连接**：不能跨键连接数据
2. **没有聚合**：没有求和、平均值、计数操作
3. **内存限制**：大量结果会影响性能
4. **没有索引**：每次查询都会读取并解码存储中的每条记录

## 最佳实践 {#best-practices}

1. **使用键前缀**：可能时按键的模式过滤
2. **限制结果数量**：大型数据集始终要加上限
3. **按键读取**：已经知道键时使用 `get()`
4. **缓存结果**：合适时缓存查询结果
5. **测试性能**：用大型数据集测量查询

## 另请参阅 {#see-also}

- [API 参考 - 查询](../../api/features/query.md)
- [存储适配器](../../api/adapters/README.md)
- [测量存储操作](../../examples/performance.md)
