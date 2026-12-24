---
description: "Strata Storage の設定のサンプル：基本とすべてを指定した defineStorage() の呼び出し、環境やプラットフォームごとの設定、機能フラグ、複数のインスタンス。"
---

# 設定のサンプル

ウェブですぐ使えるインスタンスには `defineStorage()` を使います。標準のウェブアダプターを登録し、最初の操作のときに初期化します。

## 基本の設定 {#basic-configuration}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  namespace: 'my-app',
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
  debug: { enabled: true, verbosity: 'normal' },
});

await storage.set('theme', 'dark');
```

## すべてを指定した設定 {#full-configuration}

```typescript
const storage = defineStorage({
  namespace: 'my-app',
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
  adapters: {
    indexedDB: { dbName: 'MyAppDB', version: 1 },
    localStorage: { prefix: 'myapp:' },
  },
  compression: { enabled: true, threshold: 1024, algorithm: 'lz' },
  ttl: { cleanupInterval: 60_000, defaultTTL: 3_600_000 },
  sync: { enabled: true, storages: ['localStorage', 'indexedDB'], conflictResolution: 'latest' },
  debug: { enabled: true, verbosity: 'normal' },
});
```

`debug` はオブジェクトを受け取ります。`StrataConfig` に `onLog` コールバックはありません。圧縮が今対応しているのは、付属の `'lz'` アルゴリズムです。

## 環境ごとの設定 {#environment-based-configuration}

```typescript
const isDevelopment = import.meta.env.DEV;
const storage = defineStorage({
  namespace: isDevelopment ? 'app-dev' : 'app',
  defaultStorages: isDevelopment
    ? ['memory', 'localStorage']
    : ['indexedDB', 'localStorage', 'memory'],
  debug: { enabled: isDevelopment },
});
```

暗号化のパスワードは、ソースコードにも設定ファイルにも置かないでください。暗号化が必要なときに、ユーザーが入力したパスワードを操作に渡します。

```typescript
const encryptedStorage = defineStorage({ encryption: { enabled: true } });
await encryptedStorage.set('private-draft', draft, {
  encrypt: true,
  encryptionPassword: password,
});
```

## プラットフォームごとの設定 {#platform-specific-configuration}

```typescript
import { Capacitor } from '@capacitor/core';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const native = Capacitor.isNativePlatform();
const storage = defineStorage({
  namespace: 'cross-platform-app',
  defaultStorages: native
    ? ['sqlite', 'preferences', 'memory']
    : ['indexedDB', 'localStorage', 'memory'],
});
if (native) await registerCapacitorAdapters(storage);
```

ネイティブのアダプターは別に登録します。`adapters.sqlite` は `filename` を受け付けます。別々のストアに分けるなら、低い階層の `SqliteAdapter` コンストラクターが `database` と `table` を受け付けます。`adapters.secure` と `adapters.preferences` が受け付けるのは真偽値で、生体認証、iCloud、App Group のオプションはありません。

## 機能フラグの設定 {#feature-flags-configuration}

```typescript
const storage = defineStorage({
  compression: enableCompression ? { enabled: true, threshold: 1024 } : undefined,
  ttl: enableExpiry ? { defaultTTL: 3_600_000 } : undefined,
});
```

## 複数のインスタンスの設定 {#multi-instance-configuration}

```typescript
const userStorage = defineStorage({ namespace: 'user-data' });
const cacheStorage = defineStorage({
  namespace: 'cache',
  defaultStorages: ['memory', 'localStorage'],
  ttl: { defaultTTL: 300_000 },
});
```

namespace が分けるのは論理的なキーです。IndexedDB のオブジェクトストアや SQLite の表が別に作られるわけではありません。

## 関連項目 {#see-also}

- [設定ガイド](../configuration.md)
- [API リファレンス](../api/core/strata.md)
- [ウェブプラットフォームのガイド](../guides/platforms/web.md)
