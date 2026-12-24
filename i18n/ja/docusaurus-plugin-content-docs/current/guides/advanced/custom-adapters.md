---
title: "独自のアダプターの登録"
topics: [adapters, advanced]
description: "Strata Storage の独自のアダプターを書く：最初の呼び出しより前にインスタンスに登録し、StorageAdapter の契約を実装し、公開する前に検証する。"
---

# 独自のストレージアダプターのガイド

`Strata.registerAdapter()` は、`StorageAdapter` の契約を実装したオブジェクトを受け取ります。クラスのコンストラクターはアダプターを**登録しない**ので、手動の登録は最初の操作より前に済ませる必要があります。

## 手動の登録 {#manual-registration}

```typescript
import { Strata, MemoryAdapter } from 'strata-storage';

const storage = new Strata({ defaultStorages: ['memory'] });
storage.registerAdapter(new MemoryAdapter());
await storage.initialize();

await storage.set('draft', { title: 'First draft' }, { storage: 'memory' });
const draft = await storage.get<{ title: string }>('draft', {
  storage: 'memory',
});
```

初期化の後に別のアダプターを登録したら、`await storage.refreshAdapters()` を呼んで取り付け、既定の選択を更新してください。

## アダプターの契約 {#adapter-contract}

`BaseAdapter` は、`clear`、`has`、クエリ、変更の監視、TTL、ライフサイクルの共通の動作を実装しています。サブクラスは `name`、`capabilities`、`isAvailable`、`initialize`、`get`、`set`、`remove`、`keys` を用意します。`get()` と `set()` がやり取りするのは、タイムスタンプと、任意の期限、タグ、メタデータを含む `StorageValue<T>` のラッパー全体です。値だけでは契約を満たしません。

公開されている `StorageType` は、組み込みのアダプター名だけの固定のユニオン型です。`'redis'` のような新しい任意の名前は、今の公開の `StorageType` と `StorageOptions.storage` の定義では**型安全ではありません**。キャストでユニオンに入れて、対応しているように見せないでください。新しい名前のアダプターが必要なら、先にパッケージの型と実行時の契約を拡張します。このガイドが説明するのは、パッケージが今受け付ける名前での登録です。

## 検証 {#validation}

新しい `Strata` にアダプターを登録し、`set` → `get` → `remove` → `get` を実行してから、`keys`、`clear`、TTL、`close` を確かめてください。使えるかどうかと、データが残るかどうかは、対象のプラットフォームで確かめます。組み込みの名前は[アダプターのリファレンス](../../api/adapters/README.md)にあります。
