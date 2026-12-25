---
title: "キャッシュのパターン"
topics: [cache, ttl, web]
description: "Strata Storage で値をキャッシュする：読み取り時に埋めるキャッシュ、TTL による鮮度の管理、元が変わったときの無効化、Cache API アダプター、プラットフォームの上限。"
---

# Strata Storage でのキャッシュのパターン

キャッシュの項目には、キー、いつまで新しいと見なすかの期限、元が変わったときに無効にする方法が必要です。Strata Storage が提供するのは、キーと値の操作と TTL です。キャッシュした値を使ってよいかどうかは、アプリが判断します。

## 読み取り時に埋めるキャッシュ {#cache-aside-pattern}

```typescript
import { defineStorage } from 'strata-storage';

const cache = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

async function getCached<T>(
  key: string,
  fetchFresh: () => Promise<T>,
  ttl: number,
): Promise<T> {
  const cached = await cache.get<T>(key);
  if (cached !== null) return cached;

  const value = await fetchFresh();
  await cache.set(key, value, { ttl });
  return value;
}
```

`defineStorage()` はウェブのアダプターを登録します。`defaultStorages` のうち、使える最初のものが既定になります。期限切れのキーは `null` として読み取られ、次のリクエストで `fetchFresh` が呼ばれます。

## 無効化 {#invalidation}

```typescript
await cache.remove('product:123');

const keys = await cache.keys(/^product:/);
for (const key of keys) {
  await cache.remove(key);
}
```

1 つの Strata インスタンスに複数のアダプターを登録していて、決まった保存先だけを対象にしたいときは、呼び出しごとに `{ storage: 'indexedDB' }` を渡してください。キーの namespace や物理的な接頭辞は、キャッシュを無効化するパターンとは別のものです。

## Cache API アダプター {#cache-api-adapter}

Strata の `cache` アダプターは、ブラウザーの Cache ストレージを、**文字列のキーを持ち、JSON にできる値**のために使います。ネイティブの `Request` や `Response` のオブジェクトを保存して、そのまま読み戻すことはできません。HTTP のリクエストとレスポンスを照合するにはブラウザーの Cache API を直接使うか、レスポンスの本文をシリアライズできる値として Strata に保存してください。

```typescript
await cache.set('api:/items', { items: ['one', 'two'] }, {
  storage: 'cache',
  ttl: 300_000,
});
```

このアダプターは、`window.caches` のある対応ブラウザーのページで使えます。今の実装は、Service Worker のグローバルスコープでは動きません。

## プラットフォームの上限 {#platform-limits}

このパッケージは、クライアント側のキーと値のストレージです。共有のサーバーキャッシュや、Node の SQLite の保存先は提供しません。Capacitor アプリでは、`sqlite` や `preferences` を選ぶ前にネイティブのアダプターを登録してください。[Capacitor ガイド](../platforms/capacitor.md)をご覧ください。

## 関連項目 {#see-also}

- [TTL ガイド](../features/ttl.md)
- [Cache アダプター](../../api/adapters/web/cache.md)
- [ストレージの処理を測る](../../examples/performance.md)
