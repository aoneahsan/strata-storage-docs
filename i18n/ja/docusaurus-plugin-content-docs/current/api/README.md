---
description: "Strata Storage の API リファレンス：Strata クラス、型定義とエラークラス、ウェブと Capacitor のすべてのアダプター、自分でオンにする機能モジュール。"
---

# API リファレンス

Strata Storage の API ドキュメント一式です。

## コア API {#core-api}

### [Strata クラス](./core/strata.md) {#strata-class}
ストレージを扱う中心のクラスです。すべてのストレージ操作のメソッドがあります。

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage(config);
```

### [型定義](./core/types.md) {#type-definitions}
ライブラリ全体で使う TypeScript のインターフェイスと型定義です。

### [エラークラス](./core/errors.md) {#error-classes}
エラー処理とデバッグをしやすくする独自のエラークラスです。

## ストレージアダプター {#storage-adapters}

### [アダプターの概要](./adapters/README.md) {#adapter-overview}
使えるストレージアダプターと、それぞれにできることを説明します。

### ウェブアダプター {#web-adapters}
- [Memory アダプター](./adapters/web/memory.md) - メモリ内のストレージ
- [LocalStorage アダプター](./adapters/web/localstorage.md) - 永続的なブラウザーストレージ
- [SessionStorage アダプター](./adapters/web/sessionstorage.md) - セッション単位のストレージ
- [IndexedDB アダプター](./adapters/web/indexeddb.md) - 大きなデータ向けのデータベースストレージ
- [Cookie アダプター](./adapters/web/cookies.md) - HTTP Cookie のストレージ
- [Cache アダプター](./adapters/web/cache.md) - Service Worker のキャッシュストレージ

### Capacitor アダプター {#capacitor-adapters}
- [Preferences アダプター](./adapters/capacitor/preferences.md) - ネイティブの設定値
- [SQLite アダプター](./adapters/capacitor/sqlite.md) - SQL データベースのストレージ
- [Secure アダプター](./adapters/capacitor/secure.md) - 暗号化された安全なストレージ
- [Filesystem アダプター](./adapters/capacitor/filesystem.md) - ファイルを使うストレージ

## 機能 {#features}

### [暗号化](./features/encryption.md) {#encryption}
データを安全に保存するための AES-GCM 暗号化です。

```typescript
const encrypted = await encryptionManager.encrypt(data, password);
const decrypted = await encryptionManager.decrypt(encrypted, password);
```

### [圧縮](./features/compression.md) {#compression}
容量を節約する LZ ベースの圧縮です。

```typescript
const compressed = await compressionManager.compress(data);
const decompressed = await compressionManager.decompress(compressed);
```

### [同期](./features/sync.md) {#synchronization}
タブ間とウィンドウ間の同期です。

```typescript
storage.subscribe((change) => {
  console.log('Storage changed:', change);
});
```

### [TTL の管理](./features/ttl.md) {#ttl-management}
自動で期限が切れる有効期限（TTL）です。

```typescript
await storage.set('temp', data, { ttl: 60000 }); // Expires in 1 minute
```

### [クエリエンジン](./features/query.md) {#query-engine}
保存したデータに対する高度なクエリ機能です。

```typescript
const results = await storage.query({
  tags: { $in: ['important'] },
  created: { $gt: new Date('2024-01-01') }
});
```

### [移行ユーティリティ](./features/migration.md) {#migration-utilities}
スキーマのバージョン間でデータを移行するツールです。

> **実験的：** `MigrationManager` は `strata-storage` からエクスポートされますが、アダプターの階層で動く独立したユーティリティです。`StrataConfig` では設定**しません**（`new Strata(...)` に `migrations` オプションはありません）。初期化済みのストレージアダプターを直接操作します。

```typescript
import { MigrationManager, LocalStorageAdapter } from 'strata-storage';

const adapter = new LocalStorageAdapter();
await adapter.initialize();

const migrator = new MigrationManager();
migrator.register({
  version: 1,
  up: async (a) => { /* transform stored data via a.get/a.set/... */ },
});
await migrator.migrate(adapter, 1);
```

## 早見表 {#quick-reference}

### 基本の操作 {#basic-operations}

```typescript
// Register standard web adapters; operations initialize lazily.
const storage = defineStorage();

// Set data
await storage.set(key, value, options?);

// Get data
const value = await storage.get(key, options?);

// Remove data
await storage.remove(key, options?);

// Check existence
const exists = await storage.has(key, options?);

// Clear storage
await storage.clear(options?);

// Get all keys
const keys = await storage.keys(pattern?, options?);

// Get size info
const size = await storage.size(detailed?);
```

### 高度な操作 {#advanced-operations}

```typescript
// Query data
const results = await storage.query(condition, options?);

// Subscribe to changes
const unsubscribe = storage.subscribe(callback, options?);

// Export data
const exported = await storage.export(options?);

// Import data
await storage.import(data, options?);

// Get TTL
const ttl = await storage.getTTL(key, options?);

// Extend TTL
await storage.extendTTL(key, extension, options?);

// Make persistent
await storage.persist(key, options?);
```

### ユーティリティ関数 {#utility-functions}

```typescript
// Generate secure password
const password = storage.generatePassword(length?);

// Hash data
const hash = await storage.hash(data);

// Get available storage types
const types = storage.getAvailableStorageTypes();

// Get adapter capabilities
const capabilities = storage.getCapabilities(storage?);
```

## フレームワークとの連携 {#framework-integration}

- [React Hooks](../examples/frameworks/react.md)
- [Vue コンポーザブル](../examples/frameworks/vue.md)
- [Angular サービス](../examples/frameworks/angular.md)

## 次のステップ {#next-steps}

- [Strata クラス API](./core/strata.md) のドキュメントを読む
- [ストレージアダプター](./adapters/README.md)を調べる
- [高度な機能](./features/encryption.md)を学ぶ
