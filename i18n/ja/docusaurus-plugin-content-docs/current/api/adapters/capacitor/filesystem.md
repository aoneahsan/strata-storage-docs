---
description: "Strata Storage の filesystem アダプターは、Capacitor を通して iOS と Android のネイティブファイルに値を保存します：セットアップ、機能、メソッドのリファレンス。"
---

# Filesystem アダプター

Capacitor を通した、iOS と Android のネイティブファイルシステムのストレージです。

> **v2.6.0：** `FilesystemAdapter` に、iOS と Android の本物のネイティブ実装が入りました。`isAvailable()` は両方のプラットフォームで `true` を返します。それより前のバージョンにはネイティブ実装がなく、端末では実質的に使えませんでした。
>
> **実機での検証は未完了：** ネイティブのコードは完成し、コードレビューも済んでいます。シミュレーターと実機での確認は [`docs/guides/platforms/device-verification.md`](../../../guides/platforms/device-verification.md) で管理しています。

## 概要 {#overview}

各キーは、アプリのサンドボックス内にある専用のサブディレクトリに、1 つの JSON ファイルとして保存されます。

- **iOS：** `<NSDocumentsDirectory>/strata_storage/<sanitised-key>.json`
- **Android：** `<Context.getFilesDir()>/strata_storage/<sanitised-key>.json`

ファイルの中身は、JSON にした `StorageValue` のラッパー全体です。そのため TTL、タグ、メタデータは、書き込みと読み戻しの後も残ります。書き込みは、一括で置き換えるための準備段階を通ります。値はまず専用のサブディレクトリ `strata_storage/.strata-staging/` の一時ファイルに書かれ、その後で名前を変えて所定の場所に移ります。保存済みの値が書きかけの値で置き換わるのを避けるための設計です。クラッシュ時の経路には、上のリンク先の実機での検証がまだ必要です。

ウェブ（Capacitor 以外）のプラットフォームでは、`isAvailable()` は `false` を返し、すべての呼び出しはメモリ内のフォールバックに回されます。

### できること {#capabilities}

| 機能 | 対応 |
|---------|---------|
| 永続性 | ✅ あり（アプリのサンドボックス内のファイルシステム） |
| 同期 | ❌ なし（非同期 I/O） |
| 変更の監視 | ✅ あり |
| 検索 | ✅ 限定的（キーの接頭辞の走査） |
| 列挙（`keys()`） | ✅ あり |
| 容量 | 端末でアプリが使えるストレージによる |
| 性能 | ファイル I/O の速度（変動あり。小さなキーが多い場合は SQLite より遅い） |
| TTL への対応 | ✅ あり（値のラッパーに保存） |
| 一括処理への対応 | ✅ あり |
| トランザクションへの対応 | ❌ なし |
| `size(true)` | ✅ あり（v2.6.0 以降） |

## 使い方 {#usage}

```typescript
import { defineStorage } from 'strata-storage';
import { FilesystemAdapter } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: ['filesystem'],
});
storage.registerAdapter(new FilesystemAdapter());
await storage.refreshAdapters();

// Write a value
await storage.set('report_q1', { lines: 42, status: 'final' }, {
  storage: 'filesystem',
});

// Read it back
const report = await storage.get<{ lines: number; status: string }>('report_q1', {
  storage: 'filesystem',
});
console.log(report?.lines);  // 42
```

## API リファレンス {#api-reference}

すべてのメソッドは標準の `BaseAdapter` の取り決めに従います。このアダプターに特有の動作を以下に示します。

### `isAvailable(): Promise<boolean>` {#isavailable-promiseboolean}

iOS または Android の Capacitor アプリの中で動いているときに `true` を返します。ブラウザーでは `false` を返します。

```typescript
const fsAdapter = new FilesystemAdapter();
const available = await fsAdapter.isAvailable();
// true on device, false in browser
```

### `get<T>(key: string): Promise<StorageValue<T> | null>` {#gettkey-string-promisestoragevaluet--null}

`strata_storage/<sanitised-key>.json` を読み、保存された `StorageValue<T>` のラッパーを復元します。ファイルがないときは `null` を返します。ファイルの中身が正しい JSON でないときも、値がないものとして `null` を返します。壊れた古いファイルでエラーは投げません。

### `set<T>(key: string, value: StorageValue<T>): Promise<void>` {#settkey-string-value-storagevaluet-promisevoid}

`value` を JSON にして、名前の変更による一括の置き換えで書き込みます。

1. `strata_storage/.strata-staging/<sanitised-key>.tmp` に書き込む
2. `strata_storage/<sanitised-key>.json` に名前を変える

これにより、処理が中断されても書きかけのファイルが現れません。

### `remove(key: string): Promise<void>` {#removekey-string-promisevoid}

`strata_storage/<sanitised-key>.json` を削除します。ファイルがなければ何もしません。

### `clear(): Promise<void>` {#clear-promisevoid}

`strata_storage/` のすべての `.json` ファイルを削除します。準備用サブディレクトリのファイルも削除します。ディレクトリ自体は削除しません。

### `keys(pattern?: string): Promise<string[]>` {#keyspattern-string-promisestring}

`strata_storage/` を一覧にし、各 `.json` ファイルの名前を元に戻して、本来のキーの文字列を返します。`.strata-staging/` の一時ファイルがこの一覧に入ることはありません。一時ファイルに似た名前のキー（例：`"backup.tmp"`）も安全に保存され、`keys()` で返されます。

`pattern` を渡すと、返される配列は接頭辞または glob で絞り込まれます。

### `size(detailed?: boolean): Promise<StorageSize>` {#sizedetailed-boolean-promisestoragesize}

`strata_storage/` のすべての `.json` ファイルのバイト数を合計します。

```typescript
// Basic size
const basic = await fsAdapter.size();
// { total: 4096, count: 12 }

// Detailed breakdown (v2.6.0+)
const detail = await fsAdapter.size(true);
// {
//   total: 4096,
//   count: 12,
//   detailed: { keys: 240, values: 3600, metadata: 256 }
// }
```

`detailed.keys` はすべてのキー文字列のバイト数の合計、`detailed.values` はシリアライズされた値のバイト数の合計、`detailed.metadata` はタイムスタンプ、タグ、メタデータの各フィールドの分です。

## 設定 {#configuration}

`FilesystemAdapter` には現在、コンストラクターのオプションがありません。ストレージのサブディレクトリ名（`strata_storage`）と準備用ディレクトリ（`strata_storage/.strata-staging`）は固定です。

```typescript
// No options — just instantiate
const fsAdapter = new FilesystemAdapter();
```

## プラットフォーム別の注意 {#platform-notes}

### iOS {#ios}

ファイルはアプリの `NSDocumentsDirectory` に置かれるため、初期状態で iCloud バックアップに含まれます。大きなデータや、作り直せるだけのデータ（キャッシュ、派生データ）を保存する場合は、ディレクトリに `NSURLIsExcludedFromBackupKey` のリソース値を設定して、バックアップから除外してください。アダプターはこれを自動では行いません。

### Android {#android}

ファイルは、アプリ内部の非公開領域である `Context.getFilesDir()` に置かれます。ファイルシステムの権限は必要ありません（`READ_EXTERNAL_STORAGE` も `WRITE_EXTERNAL_STORAGE` も不要）。

Filesystem アダプターは値を平文の JSON で保存し、独自の暗号化は行いません。機密データには、Android Keystore にある鍵で各項目を暗号化する [Secure アダプター](./secure.md)を使ってください。

## 使う場面 {#use-cases}

### 大きな文書を保存する {#persisting-large-documents}

Filesystem アダプターがいちばん役立つのは、Preferences（小さな値向け）には大きすぎる値や、1 つのファイルに自然に対応する値です。たとえば、キャッシュした API レスポンス、ユーザーが作った下書き、書き出したレポートなどです。

```typescript
async function cacheApiResponse(endpoint: string, data: unknown) {
  // Use a hash of the endpoint as the key to avoid filesystem-illegal chars
  const key = `cache_${btoa(endpoint).replace(/[^A-Za-z0-9]/g, '_')}`;

  await storage.set(key, data, {
    storage: 'filesystem',
    ttl: 3_600_000, // 1 hour
  });
}
```

### オフラインの文書ストア {#offline-document-store}

```typescript
class DocumentStore {
  async save(id: string, content: string) {
    await storage.set(`doc_${id}`, { content, savedAt: Date.now() }, {
      storage: 'filesystem',
    });
  }

  async list(): Promise<string[]> {
    const keys = await storage.keys(undefined, { storage: 'filesystem' });
    return keys.filter(k => k.startsWith('doc_')).map(k => k.slice(4));
  }
}
```

## 制限 {#limitations}

- **サブディレクトリの階層なし**：すべてのファイルは、平らな `strata_storage/` ディレクトリに並びます。キー名のスラッシュはアンダースコアに置き換えられ、キーごとの入れ子のフォルダーはありません。
- **トランザクションなし**：SQLite と違い、同じキーへの同時の書き込みは競合することがあります。一度に 1 つの実行コンテキストからだけ使うか、独自のロックを加えてください。
- **小さなキーが多い場合は SQLite より遅い**：キーごとに別々のファイル I/O が必要です。小さな値を頻繁に読み書きするなら、[SQLite アダプター](./sqlite.md)を選んでください。
- **ブラウザーでは使えない**：Capacitor の実行環境の外では、`isAvailable()` は `false` を返します。

## 関連項目 {#see-also}

- [ストレージアダプターの概要](../README.md)
- [SQLite アダプター](./sqlite.md)：小さなキーと値の組が多い場合に向いています
- [プラットフォームガイド：iOS](../../../guides/platforms/ios.md)
- [プラットフォームガイド：Android](../../../guides/platforms/android.md)
- [実機での検証ガイド](../../../guides/platforms/device-verification.md)
