---
description: "Strata Storage の cache アダプターで、ブラウザーの Cache Storage に JSON の値を保存：セットアップ、利用可否、キャッシュ名、リクエストのキャッシュとの違い。"
---

# Cache アダプター

Strata のキーと値のデータを、ブラウザーの Cache API に保存します。

## セットアップ {#setup}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  adapters: { cache: { cacheName: 'myapp-data-v1' } },
});

await storage.set('api:/items', { items: ['one', 'two'] }, {
  storage: 'cache',
  ttl: 300_000,
});

const cached = await storage.get<{ items: string[] }>('api:/items', {
  storage: 'cache',
});
```

このアダプターが使うのは、**文字列のキーと、JSON にできる値**です。データは Cache API のレスポンスの中にシリアライズされ、`storage.get()` から受け取る値として `Request` や `Response` を保存するわけではありません。HTTP リクエストの照合や `Response` オブジェクトが必要なときは、ブラウザーの Cache API を直接使ってください。

## 利用可否と動作 {#availability-and-behavior}

現在のアダプターには `window` と `window.caches` が必要です。対応するブラウザーのページからは使えますが、Service Worker のグローバルスコープからは使えません。Cache API の利用可否とストレージの上限は、ブラウザーとオリジンによります。値は Strata の TTL の処理で期限が切れます。期限切れの値が、古いレスポンスのフォールバックになることはありません。

`StrataConfig.adapters.cache` は `cacheName` を受け取ります。呼び出しごとの `StorageOptions` は、`ignoreSearch`、`ignoreMethod`、`ignoreVary` のような Cache API の照合フラグを受け取りません。

```typescript
const keys = await storage.keys(/^api:/, { storage: 'cache' });
for (const key of keys) {
  await storage.remove(key, { storage: 'cache' });
}
```

## 関連項目 {#see-also}

- [オフライン対応の例](../../../examples/offline-support.md)
- [TTL ガイド](../../../guides/features/ttl.md)
