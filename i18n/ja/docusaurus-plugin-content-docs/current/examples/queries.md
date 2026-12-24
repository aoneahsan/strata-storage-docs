---
title: "保存した値を検索する"
topics: [examples, query]
description: "Strata Storage の復元した値を、対応する演算子と結果のオプションで検索する、ブラウザーでのひと通りの例と制限：キー、ラッパー、インデックスは検索できません。"
---

# 保存した値を検索する

Strata Storage の `query()` は、選んだアダプターから値を読み、復元した値のフィールドを照合します。ストレージのキー、ラッパーのメタデータ、データベースのインデックスは検索しません。

- [ブラウザーで保存から検索まで](#round-trip)
- [演算子と結果のオプション](#operators)
- [制限](#limits)

<a id="round-trip"></a>
## 🔎 ブラウザーで保存から検索まで {#round-trip}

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

`query()` に渡すオブジェクトには、値のフィールド名をそのまま書きます。`value.status` ではなく `status` です。返ってくる `key` は値の外にあり、条件のフィールドにはなりません。

<a id="operators"></a>
## 🧭 演算子と結果のオプション {#operators}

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

使える比較は `$eq`、`$ne`、`$gt`、`$gte`、`$lt`、`$lte`、`$in`、`$nin`、`$regex`、`$exists`、`$type` などです。`$and`、`$or`、`$not` で条件を組み合わせます。`$in` は、挙げた値のどれかが配列に入っていれば、配列のフィールドに一致します。Strata のラッパーのタグは調べません。

`sort`、`skip`、`limit` は、照合の後に返す配列を整えます。`select` は値のフィールドを選んで取り出します。結果は `{ key, value }` の配列のままです。

<a id="limits"></a>
## ⚠️ 制限 {#limits}

`query()` は、選んだアダプターのキーを走査し、値を復元します。`indexedDB` と `sqlite` のアダプターは、`StrataConfig` からデータベースのインデックスを使えるようにはしていません。大きなデータや共有のデータは、サーバーで検索と集計をしてください。このクライアント側の API は、範囲の限られたローカルのデータのためのものです。
