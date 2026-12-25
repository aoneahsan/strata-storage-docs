---
description: "Strata Storage の indexedDB アダプターで、大きめの構造化された値をブラウザーの IndexedDB に保存：セットアップ、対応するキーと値の操作、制限。"
---

# IndexedDB アダプター

構造化されたキーと値のデータを、ブラウザーの IndexedDB データベースに保存します。

## セットアップ {#setup}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  adapters: {
    indexedDB: { dbName: 'MyAppDB', version: 1 },
  },
});

await storage.set('draft:123', { title: 'First draft' }, {
  storage: 'indexedDB',
});
const draft = await storage.get<{ title: string }>('draft:123', {
  storage: 'indexedDB',
});
```

`StrataConfig.adapters.indexedDB` は `dbName` と `version` を受け取ります。ストアの構成はアダプターが管理します。独自のオブジェクトストアのスキーマ、アップグレードのコールバック、`onBlocked` コールバックは受け取りません。

## キーと値の操作 {#key-value-operations}

```typescript
await storage.set('draft:124', { title: 'Second draft' }, {
  storage: 'indexedDB',
  ttl: 86_400_000,
});

const draftKeys = await storage.keys(/^draft:/, {
  storage: 'indexedDB',
});

for (const key of draftKeys) {
  const value = await storage.get(key, { storage: 'indexedDB' });
  // Use the value in your application.
}
```

`Strata` のインスタンスに `transaction()` メソッドはありません。`set()` を続けて呼んでも、原子的なひとまとまりにはなりません。複数のレコードにまたがる原子的な更新、独自のインデックス、ブロックされたアップグレードのイベントには、ブラウザーの IndexedDB API を直接使ってください。

IndexedDB の上限と永続ストレージの判断は、ブラウザーが管理します。対応している場合、アプリは `navigator.storage.estimate()` で状況を調べ、`navigator.storage.persist()` で永続化を求められます。

## 関連項目 {#see-also}

- [ストレージアダプター](../README.md)
- [クエリガイド](../../../guides/features/queries.md)
- [複数の保存先のサンプル](../../../examples/multi-storage.md)
