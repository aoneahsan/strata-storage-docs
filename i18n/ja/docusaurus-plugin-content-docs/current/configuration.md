---
sidebar_position: 8
description: "Strata Storage の設定：プラットフォーム、保存先の順番、IndexedDB、ウェブストレージ、Cookie、SQLite のアダプターごとのオプション、暗号化、圧縮、TTL。"
---

# 設定

Strata Storage には、用途に合わせて動作を変えられる幅広い設定オプションがあります。

## 設定の概要 {#configuration-overview}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  // Platform detection (auto-detected by default)
  platform: 'web', // 'web' | 'ios' | 'android' | 'node'
  
  // Default storage types in order of preference
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
  
  // Storage adapter specific configurations
  adapters: {
    indexedDB: {
      dbName: 'MyAppDB',
      version: 1
    },
    localStorage: {
      prefix: 'myapp_'
    },
    cookies: {
      secure: true,
      sameSite: 'strict'
    }
  },
  
  // Encryption settings
  encryption: {
    enabled: false,
    password: 'your-secure-password',
    algorithm: 'AES-GCM',
    keyLength: 256,
    keyDerivation: 'PBKDF2'
  },
  
  // Compression settings
  compression: {
    enabled: false,
    algorithm: 'lz', // the only supported algorithm
    threshold: 1024  // bytes
  },
  
  // Synchronization settings
  sync: {
    enabled: false,
    storages: ['localStorage'],
    conflictResolution: 'latest'
  },
  
  // Time-to-live settings
  ttl: {
    defaultTTL: 3600000, // 1 hour (ms)
    cleanupInterval: 60000, // 1 minute
    autoCleanup: true
  }
});
```

## 設定オプション {#configuration-options}

### Platform {#platform}

Strata はプラットフォームを自動で判別しますが、上書きもできます。

```typescript
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  platform: 'ios' // Force iOS behavior
});
await registerCapacitorAdapters(storage);
```

`platform` だけでは、ネイティブのアダプターは登録されません。これは実機の Capacitor アプリで実行してください。

**オプション：**
- `'web'` - ブラウザー環境
- `'ios'` - iOS ネイティブ（Capacitor）
- `'android'` - Android ネイティブ（Capacitor）
- `'node'` - Node.js 環境

### 既定の保存先 {#default-storages}

使いたい順に保存先を指定します。Strata は、使える最初のものを使います。

```typescript
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: ['sqlite', 'preferences', 'memory']
});
await registerCapacitorAdapters(storage);
```

端末で `sqlite` や `preferences` を読み書きする前に、ネイティブのアダプターを登録してください。

**ウェブのオプション：**
- `'memory'` - メモリ内のストレージ
- `'localStorage'` - ブラウザーの localStorage
- `'sessionStorage'` - ブラウザーの sessionStorage
- `'indexedDB'` - IndexedDB データベース
- `'cookies'` - HTTP Cookie
- `'cache'` - Cache API

**モバイルのオプション：**
- `'preferences'` - ネイティブの設定ストレージ（UserDefaults/SharedPreferences）
- `'sqlite'` - SQLite データベース
- `'secure'` - キーチェーン（iOS）/ Android Keystore の暗号化
- `'filesystem'` - ファイルシステムのストレージ

### アダプターの設定 {#adapter-configuration}

#### IndexedDB {#indexeddb}

```typescript
adapters: {
  indexedDB: {
    dbName: 'MyDatabase',    // Database name
    version: 1               // Database version
  }
}
```

#### LocalStorage/SessionStorage {#localstoragesessionstorage}

```typescript
adapters: {
  localStorage: {
    prefix: 'app_'           // Key prefix
  }
}
```

#### Cookie {#cookies}

```typescript
adapters: {
  cookies: {
    secure: true,            // HTTPS only
    sameSite: 'lax'          // 'strict' | 'lax' | 'none'
  }
}
```

#### SQLite（モバイル） {#sqlite-mobile}

```typescript
adapters: {
  sqlite: {
    filename: 'app.db'       // Database file name
  }
}
```

> ネイティブの SQLite は、`get`/`set` などに渡す呼び出しごとの `database` / `table` オプションも受け付け、複数の物理的な保存先を使い分けられます。SQLite アダプターのリファレンスをご覧ください。

### 暗号化の設定 {#encryption-configuration}

```typescript
encryption: {
  enabled: true,             // Enable/disable encryption
  password: 'secret',        // Encryption password
  algorithm: 'AES-GCM',      // 'AES-GCM' | 'AES-CBC'
  keyLength: 256,            // 128 | 192 | 256
  keyDerivation: 'PBKDF2',   // PBKDF2
  iterations: 600000,        // PBKDF2 iterations (default: 600000, OWASP)
  saltLength: 16             // Salt length in bytes
}
```

### 圧縮の設定 {#compression-configuration}

```typescript
compression: {
  enabled: true,            // Enable/disable compression
  algorithm: 'lz',          // only the bundled zero-dependency LZ codec is supported
  threshold: 1024           // Min size to compress (bytes)
}
```

### 同期の設定 {#sync-configuration}

```typescript
sync: {
  enabled: true,                // Enable cross-tab sync
  storages: ['localStorage'],   // Storages to sync (cross-tab fallback is localStorage-only)
  conflictResolution: 'latest'  // 'latest' | 'merge' | custom function
}
```

> タブ間の同期は、使えるときは `BroadcastChannel` を使い、そうでなければ `storage` イベントに切り替わります。ブラウザーがタブをまたいで `storage` イベントを送るのは `localStorage` だけです。`sessionStorage` はタブの中に限られ、ほかのタブには伝わりません。

### TTL の設定 {#ttl-configuration}

```typescript
ttl: {
  defaultTTL: 3600000,      // Default TTL in ms (1 hour)
  cleanupInterval: 60000,   // Cleanup sweep interval (ms)
  autoCleanup: true,        // Auto-remove expired items
  batchSize: 100,           // Max items removed per cleanup cycle
  slidingTTL: false,        // Reset TTL on access (instance default)
  onExpire: (keys) => {}    // Callback invoked with expired keys
}
```

## 環境ごとの設定 {#environment-specific-configuration}

### 開発 {#development}

```typescript
const devConfig = {
  encryption: { enabled: false }, // Disable for debugging
  compression: { enabled: false },
  sync: {
    enabled: true
  }
};
```

### 本番 {#production}

```typescript
const prodConfig = {
  encryption: { 
    enabled: true,
    password: process.env.STORAGE_KEY 
  },
  compression: { 
    enabled: true,
    threshold: 512 // Aggressive compression
  },
  ttl: {
    autoCleanup: true,
    cleanupInterval: 300000 // 5 minutes
  }
};
```

## 保存先の選択 {#storage-selection}

Strata に名前付きの「ストラテジー」はありません。代わりに、使いたい保存先を `defaultStorages` に優先順で並べます。Strata は、今のプラットフォームで使える最初のものを使います。

```typescript
const storage = defineStorage({
  // Try persistent stores first, fall back to memory as a last resort
  defaultStorages: ['indexedDB', 'localStorage', 'memory']
});
```

### `allowInsecureFallback` {#allowinsecurefallback}

`boolean | 'web'`、既定は `false`。`secure` を挙げたインスタンスが、暗号化された保存先がないときに、暗号化されていない保存先を使ってよいかどうかです。既定ではエラーを投げます。`'web'` は、ブラウザーでだけフォールバックを許します。

```typescript
defineStorage({
  defaultStorages: ['secure', 'localStorage'],
  allowInsecureFallback: 'web',
});
```

:::danger `defaultStorages` は登録の一覧ではありません
これは**既定の**アダプターを選ぶための優先順であり、使えないものがあるときのフォールバックの順番です。`storage` を指定しない `keys()`、`clear()`、`size()` は、登録されたすべてのアダプターにまたがります。`subscribe()` は、変更イベントに対応した登録済みのアダプターを監視します。ここに 1 つだけ挙げても、ほかの保存先の登録や掃除は止まりません。

アダプターを完全に外すには、そう書いてください。

```typescript
const storage = defineStorage({
  defaultStorages: ['localStorage'],
  adapters: { sessionStorage: false, indexedDB: false, cookies: false, cache: false },
});
```

2.9.0 から、`adapters: { <name>: false }` は初期化だけでなく**登録**も飛ばします。（2.9.0 より前は初期化だけを飛ばしていたため、アダプターは登録されたまま、掃除の対象でもありました。`defaultStorages` が無視された登録の一覧のように見えたのは、このためです。）
:::

## キーの接頭辞と 3.0.0 の移行 {#key-prefix}

**3.0.0** から、`localStorage` と `sessionStorage` のキーは **`strata:`**（エクスポートされた `DEFAULT_WEB_KEY_PREFIX`）の下に書かれます。既存のデータは、読み取り時に自動で移行します。

```typescript
const storage = defineStorage();                              // keys at `strata:<key>`
const legacy  = defineStorage({ keyPrefix: false });          // pre-3.0, bare keys
const custom  = defineStorage({ keyPrefix: 'myapp:' });       // your own
const noMove  = defineStorage({ migrateLegacyKeys: false });  // don't adopt 2.x entries
```

:::danger このライブラリの外の何かが物理的なキーを読むなら `keyPrefix: false` を使う
モジュールの読み込み前に動く描画前のテーマ用スクリプトや、自分のレベルを読むロガーは、キーの名前を正確に知っています。接頭辞は、その足元で名前を変えてしまいます。移行は、このライブラリから*データ*に届く状態を保ちますが、名前を直接書いた読み手までは直せません。
:::

**移行の仕組み。** `strata:<key>` に値がなければ、接頭辞のない `<key>` を見ます。その値がこのライブラリのものなら、接頭辞の下に移して返します。移行は**キーごとに、読み取り時に**行われ、一括では行いません。一括にすると、接頭辞を使わない設定のインスタンスや、まだ 2.x を使う同じオリジンの別のアプリのキーまで、接頭辞のないラッパーをすべて取り込んでしまうからです。ラッパーでないものは**決して取り込まず**、接頭辞付きのキーにすでにある値は**決して上書きしません**。`keys()` は、一覧が欠けないように未移行の項目も含めますが、一覧にするだけで何かが移ることはありません。

変わらないもの：`cookies`（すでに `strata_`）、`indexedDB` と `cache`（名前付きのストア）、`memory`（自分の Map）、`url`（すでにパラメーターに接頭辞を付けています）。`namespace` は別の仕組みで、物理的なキーは `<keyPrefix><namespace>:<key>` です。

## 共有のストレージ領域とキーの持ち主 {#key-ownership}

`localStorage`、`sessionStorage`、Cookie は、同じオリジンのほかのすべてのスクリプトと共有されます。3.0.0 から、`localStorage` と `sessionStorage` は既定で `strata:` の接頭辞を使います。**2.9.0 から、アダプターは自分のデータを形で見分けます。** 保存された値が `StorageValue` のラッパーであるときだけ、そのキーを自分のものとします。そのため、`keys()`、TTL の巡回、`clear()` が、このライブラリの書いていないデータに触れることはありません。

知っておきたい結果：

- 同じ領域にほかのものが書いたキーは、**意図して** `keys()` から見えなくしています。
- 読めない値は飛ばし、エラーではなく `debug` で報告します。それは、キーがほかの誰かのものだというしるしで、共有の領域ではよくあることです。
- `setLogLevel('debug')`（エクスポート済み）で、飛ばしたキーとその理由がすべて分かります。

キーの空間を整理するために、`namespace` やアダプターごとの `prefix` を設定する価値は今もあります。ただし、このライブラリをほかのアプリのキーから遠ざけているのは、もうその設定ではありません。


## 設定のパターン {#custom-configuration-patterns}

### 複数のインスタンスの設定 {#multi-instance-configuration}

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

// User data storage
const userStorage = defineStorage({
  defaultStorages: ['secure', 'preferences']
});

// Cache storage
const cacheStorage = defineStorage({
  defaultStorages: ['cache', 'indexedDB'],
  ttl: { defaultTTL: 300000 } // 5 minutes
});

// Temporary storage
const tempStorage = defineStorage({
  defaultStorages: ['memory', 'sessionStorage'],
  ttl: { defaultTTL: 60000 } // 1 minute
});

// In a Capacitor app, before using userStorage on a device:
await registerCapacitorAdapters(userStorage);
```

暗号化もオンにするなら、実行時の安全な入手元からパスワードを渡してください。

### 任意の機能 {#optional-features}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 1024
  },
  sync: {
    enabled: typeof BroadcastChannel !== 'undefined'
  }
});
```

暗号化をオンにするときは、実行時の安全な入手元からのパスワードが必要です。[暗号化ガイド](./guides/features/encryption.md)をご覧ください。

## 検証 {#validation}

初期化のときに、`defaultStorages` から、登録済みで使える最初のアダプターが選ばれます。暗号化する操作ごとに `encryptionPassword` を渡すなら、インスタンスにパスワードがなくても暗号化をオンにできます。

```typescript
try {
  const storage = defineStorage({ encryption: { enabled: true } });
  await storage.initialize();
  await storage.set('private-draft', draft, {
    encryptionPassword: password,
  });
} catch (error) {
  // Show a setup or write failure in the application UI.
}
```

## 次のステップ {#next-steps}

- [ストレージアダプター](./api/adapters/README.md)を見る
- [暗号化](./guides/features/encryption.md)について学ぶ
- [キャッシュのパターン](./guides/patterns/caching.md)について読む
