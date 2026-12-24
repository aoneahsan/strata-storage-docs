---
description: "Strata Storage の SQLite アダプターは、iOS と Android のネイティブデータベースにキーと値のレコードを保存します。生の SQL は公開しません。このページではセットアップと制限を扱います。"
---

# SQLite アダプター

任意の Capacitor SQLite アダプターは、Strata のキーと値のレコードを iOS と Android のネイティブ SQLite データベースに保存します。Strata の公開 API はキーと値のままで、`storage` を通して生の SQL、インデックス、原子的な SQL トランザクションを公開することはありません。

## 登録して確かめる {#register-and-verify}

```typescript
import { defineStorage } from 'strata-storage';
import { SqliteAdapter } from 'strata-storage/capacitor';

const storage = defineStorage({ defaultStorages: ['sqlite'] });
storage.registerAdapter(new SqliteAdapter());
await storage.refreshAdapters();

await storage.set('user:1', { age: 32, city: 'Lahore' }, {
  storage: 'sqlite',
});
const user = await storage.get<{ age: number; city: string }>('user:1', {
  storage: 'sqlite',
});
```

これには、動作中の Capacitor の iOS または Android アプリと、同期済みのネイティブプロジェクトが必要です。ブラウザーのタブからは、ネイティブの読み取りを確かめられません。アプリの再起動後にもう一度読み取り、[実機での検証ガイド](../../../guides/platforms/device-verification.md)に沿ってください。

## ネイティブの保存先を分ける {#separate-native-stores}

`SqliteAdapter` は、コンストラクターのオプション `database` と `table` を受け取ります。分野ごとに物理的な保存先を分けるには、別々のインスタンスを使ってください。

```typescript
const settings = defineStorage({ defaultStorages: ['sqlite'] });
settings.registerAdapter(new SqliteAdapter({
  database: 'settings',
  table: 'preferences',
}));
await settings.refreshAdapters();

await settings.set('theme', 'dark', { storage: 'sqlite' });
```

データベースとテーブルの識別子は検証されます。どちらの名前にも、ユーザーの入力をそのまま渡さないでください。ネイティブ実装の複数ストアと値のラッパーの変更は、本番で使えると言う前に、プロジェクトの端末テスト表での確認がまだ必要です。

## 復元した値を検索する {#query-decoded-values}

`storage.query()` が調べるのは、`get()` が返す値のフィールドです。物理キー、Strata のラッパーのメタデータ、`value.*` のパスは検索しません。

```typescript
const adultsInLahore = await storage.query<{ age: number; city: string }>({
  age: { $gte: 18 },
  city: 'Lahore',
}, { storage: 'sqlite' });
```

名前でキーを探すには `storage.keys(/^user:/, { storage: 'sqlite' })` を使います。未送信のレコードなら、値の中に `syncStatus` を入れて `{ syncStatus: 'pending' }` で検索してください。Strata を通したクエリは、復元したレコードを読んで評価します。インデックスを使うネイティブの SQL クエリではありません。アプリにインデックス付きの SQL クエリが必要なら、ネイティブデータベースの API を直接使ってください。

## 大きさと有効期限 {#size-and-expiry}

`SqliteAdapter.size(true)` は、ネイティブ実装でキー、値、メタデータのバイト数の内訳を返します。数値は実際のレコードとプラットフォームによります。Strata の TTL により、期限切れの値は存在しないものとして読まれ、`cleanupExpired()` でその容量を回収できます。頼る前に、対象の端末でこれらの動作を確かめてください。

## トランザクションの境界 {#transaction-boundary}

アダプターは内部で、できる範囲で順に処理する一括操作を備えています。`capabilities.transactional` は false です。後の操作が失敗しても、先に確定した書き込みは取り消されません。複数の書き込みがそろって成功する必要があるときは、アプリの側で復旧の手段を作ってください。

ネイティブの保存先、分離、有効期限、大きさの経路は[実機での検証](../../../guides/platforms/device-verification.md)で管理しています。このページは、シミュレーターや実機での結果を主張するものではありません。
