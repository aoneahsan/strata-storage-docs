---
title: "TTL（有効期限）ガイド"
topics: [ttl, expiry]
description: "Strata Storage のキーに、相対的な TTL、絶対の日時、スライド式の期限を付け、キーの期限を調べて変更し、片付けの巡回を設定する方法。"
---

# TTL（有効期限）ガイド

`ttl` は長さをミリ秒で表します。`expireAt` は `Date` か、エポックからのミリ秒で表す絶対のタイムスタンプです。期限切れのキーを読むと `null` が返ります。

## クイックスタート {#quick-start}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  ttl: { autoCleanup: true, cleanupInterval: 60_000 },
});

await storage.set('draft', { title: 'First draft' }, {
  ttl: 3_600_000,
});
const draft = await storage.get<{ title: string }>('draft');
```

`defineStorage()` はウェブのアダプターを登録し、最初に使うときに初期化します。Capacitor アプリでネイティブのアダプターを選ぶ前に、`registerCapacitorAdapters(storage)` を呼んでください。

## 期限のオプション {#expiration-options}

```typescript
await storage.set('short_cache', data, { ttl: 300_000 });
await storage.set('daily_cache', data, {
  expireAt: new Date('2027-01-01T00:00:00Z'),
});
await storage.set('active_session', data, {
  ttl: 1_800_000,
  sliding: true,
});
```

`sliding: true` は、アクセスのたびに項目の期限を延ばします。`expireAfter` は、**絶対の** `expireAt` の別名で、後方互換のために残っています。今からの長さで指定するには `ttl` を使ってください。

## 期限を調べて変更する {#inspect-and-change-expiry}

```typescript
const remainingMs = await storage.getTTL('short_cache');
await storage.extendTTL('short_cache', 60_000);
const expiring = await storage.getExpiring(300_000);
await storage.persist('short_cache');
const removed = await storage.cleanupExpired();
```

期限のないキーに対して、`getTTL()` は `null` を返します。`extendTTL()` には既存のキーが必要です。`persist()` は期限を外します。`getExpiring()` は、指定した時間の範囲に入るキーと `expiresIn` の値を返します。`cleanupExpired()` は、削除した件数を返します。公開の `Strata` インスタンスに `setTTL()` メソッドはありません。必要なら、新しい `ttl` または `expireAt` を付けて値を書き直してください。

## 片付けの設定 {#cleanup-configuration}

`StrataConfig.ttl` は `defaultTTL`、`cleanupInterval`、`autoCleanup`、`batchSize`、`slidingTTL`、`onExpire` を受け付けます。片付けの間隔は既定で 60 秒です。`autoCleanup: false` で定期的な巡回をオフにします。その場合も、読み取り時には期限切れとして扱われます。

## 関連項目 {#see-also}

- [TTL API のリファレンス](../../api/features/ttl.md)
- [キャッシュのパターン](../patterns/caching.md)
