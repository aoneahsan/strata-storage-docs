---
title: "ローカルの値に期限を付ける"
topics: [examples, ttl]
description: "Strata Storage の期限のサンプル：相対と絶対の TTL、スライド式の期限、キーの期限の確認と変更。期限は、サーバーのセッションの規則ではありません。"
---

# ローカルの値に期限を付ける

TTL は、保存した値に有効期限を付けます。その時刻を過ぎると Strata は `null` を返し、期限切れのレコードをアダプターから片付けられます。期限はローカルのキャッシュの規則で、サーバーのセッションや認可の境界ではありません。

- [相対と絶対の期限](#expiry)
- [スライド式の期限](#sliding)
- [期限を調べて変更する](#inspect)

<a id="expiry"></a>
## ⏱️ 相対と絶対の期限 {#expiry}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
const options = { storage: 'memory' as const };

await storage.set('preview', { title: 'Working copy' }, {
  ...options,
  ttl: 5 * 60 * 1000,
});

await storage.set('event-data', { count: 3 }, {
  ...options,
  expireAt: Date.now() + 60 * 60 * 1000,
});

const preview = await storage.get<{ title: string }>('preview', options);
// After its expiry, preview is null.
```

`ttl` は、書き込みからの長さをミリ秒で表します。`expireAt` は、未来の `Date` またはエポックからのミリ秒のタイムスタンプです。過去の `expireAt` を渡しても、未来の期限にはなりません。来年も動くサンプルにしたいなら、相対的な式を使ってください。

<a id="sliding"></a>
## 🔄 スライド式の期限 {#sliding}

```typescript
const slidingStorage = defineStorage({
  defaultStorages: ['memory'],
  ttl: {
    defaultTTL: 30 * 60 * 1000,
    slidingTTL: true,
  },
});

await slidingStorage.set('draft', 'In progress', {
  storage: 'memory',
});
const draft = await slidingStorage.get<string>('draft', {
  storage: 'memory',
});
```

`slidingTTL` と `defaultTTL` を設定すると、期限内の値を読み取るたびに期限が延びます。書き込みごとの `sliding: true` だけでは、後の読み取りで延ばす長さが決まりません。

<a id="inspect"></a>
## 🔎 期限を調べて変更する {#inspect}

```typescript
const remainingMs = await storage.getTTL('preview', options);
const soon = await storage.getExpiring(10 * 60 * 1000, options);
for (const item of soon) {
  const key = item.key;
  const expiresInMs = item.expiresIn;
  // Use key and expiresInMs in your UI.
}

await storage.extendTTL('preview', 5 * 60 * 1000, options);
await storage.persist('preview', options);
```

期限のないキーや存在しないキーに対して、`getTTL()` は `null` を返します。`getExpiring()` が返すのは `{ key, ttl }` ではなく `{ key, expiresIn }` です。`extendTTL()` は今の期限に時間を足します。`persist()` は期限を外しますが、メモリ内の値は再読み込みで消えます。読み取りや予定された片付けを待たず、期限切れのレコードをすぐに消したいときは `cleanupExpired(options)` を実行してください。

設定とアダプターの動作は [TTL ガイド](../guides/features/ttl.md)をご覧ください。
