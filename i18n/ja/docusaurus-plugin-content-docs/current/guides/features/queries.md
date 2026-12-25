---
title: "クエリのガイド：保存した値を絞り込む"
description: "Strata Storage の MongoDB 風の条件とフィールド名だけの指定で、保存した値を絞り込む：演算子、クエリのオプション、ローカルのクエリの制限。"
sidebar_label: "クエリのガイド"
---

# クエリのガイド

Strata Storage のデータを、MongoDB 風のクエリで検索し、絞り込むためのガイドです。

## 概要 {#overview}

Strata Storage のクエリエンジンは、MongoDB のクエリ構文に似た、複雑な絞り込みに対応しています。

> **重要：クエリが照合するのは保存した値で、フィールド名だけを使います。** `storage.query(condition)` は、それぞれの条件を、保存した値を**復元したもの**に対して評価します。使うのは**フィールド名だけ**です（入れ子のフィールドにはドット記法）。フィールドに `value.` の接頭辞を**付けないでください**。`{ 'value.age': 18 }` は何にも一致しません。
>
> レコードの**ラッパー**は値ではないので、そのメタデータは検索**できません**。ストレージの**キー**、`set(key, value, { tags })` に渡した**タグ**、`created` / `updated` / `expires` のタイムスタンプは、`query()` では絞り込めません。ある種類のレコードを選ぶには、見分けるためのフィールド（例：`type: 'user'`）を値に持たせて検索します。タグでまとめて操作するには `clear({ tags })` を使います。（*値の中に* `tags` という名前のプロパティがあれば、もちろん `{ tags: ... }` で検索できます。）

## クイックスタート {#quick-start}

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

## クエリの構文 {#query-syntax}

### 基本のクエリ {#basic-queries}

```typescript
// Exact match
await storage.query({ name: 'John' });

// Multiple conditions (implicit AND)
await storage.query({
  age: { $gte: 18 },
  city: 'New York'
});
```

### 比較演算子 {#comparison-operators}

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

### 文字列の演算子 {#string-operators}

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

### 配列の演算子 {#array-operators}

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

### 論理演算子 {#logical-operators}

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

### 日付のクエリ {#date-queries}

```typescript
// Date comparisons run against timestamp fields you store ON the value.
// (The wrapper's created / updated / expires timestamps are NOT queryable.)
await storage.query({
  createdAt: { $gt: new Date('2024-01-01').getTime() },
  updatedAt: { $lt: Date.now() - 86400000 } // 24 hours ago
});
```

## 高度なクエリ {#advanced-queries}

### 入れ子のオブジェクトのクエリ {#nested-object-queries}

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

### キーで絞り込む {#filtering-by-key}

`query()` が照合するのは保存した**値**で、ストレージの**キー**ではありません。`{ key: { $regex: ... } }` は、値の中の `key` という名前のプロパティを検索します（たいていは望んだ結果になりません）。キーで選ぶには、キーを一覧にして自分で絞り込み、必要なものを読み取ります。

```typescript
// Filter keys by pattern (query() cannot do this)
const userKeys = (await storage.keys()).filter((k) => k.startsWith('user:'));
const users = await Promise.all(userKeys.map((k) => storage.get(k)));

// Better: store a discriminator field on the value and query it
await storage.set('user:1', { type: 'user', name: 'John', status: 'active' });
const activeUsers = await storage.query({ type: 'user', status: 'active' });
```

### 埋め込んだメタデータを検索する {#querying-embedded-metadata}

レコードのラッパーの `metadata` とバイト数の `size` は検索**できません**。そうした属性で絞り込みたいなら、値の普通のフィールドとして埋め込み、フィールド名だけで検索してください。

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

## クエリのオプション {#query-options}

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

## 実践的な例 {#real-world-examples}

### ユーザーの管理 {#user-management}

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

### 商品カタログ {#product-catalog}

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

### 解析とレポート {#analytics--reporting}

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

## 性能の最適化 {#performance-optimization}

### 保存先の選び方 {#storage-choice}

```typescript
// Choose IndexedDB for persistence; query() still scans stored values.
const storage = defineStorage({
  defaultStorages: ['indexedDB', 'memory']
});
```

### クエリの最適化 {#query-optimization}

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

### クエリの結果のキャッシュ {#caching-query-results}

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

## 制限 {#limitations}

1. **結合はできません**：キーをまたいでデータを結合できません
2. **集計はできません**：sum、avg、count の操作はありません
3. **メモリの制約**：大きな結果は性能に影響することがあります
4. **インデックスはありません**：クエリのたびに、ストアのすべてのレコードを読んで復元します

## ベストプラクティス {#best-practices}

1. **キーの接頭辞を使う**：できるときはキーのパターンで絞り込む
2. **結果の件数を限る**：大きなデータでは必ず limit を使う
3. **キーで読む**：キーが分かっているなら `get()` を使う
4. **結果をキャッシュする**：適した場面ではクエリの結果をキャッシュする
5. **性能を試す**：大きなデータでクエリを測る

## 関連項目 {#see-also}

- [API リファレンス - クエリ](../../api/features/query.md)
- [ストレージアダプター](../../api/adapters/README.md)
- [ストレージの処理を測る](../../examples/performance.md)
