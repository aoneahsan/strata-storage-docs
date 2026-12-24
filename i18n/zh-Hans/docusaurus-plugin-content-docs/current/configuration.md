---
sidebar_position: 8
description: "配置 Strata Storage：平台、存储顺序，IndexedDB、网页存储、cookies 和 SQLite 的逐个适配器选项，以及加密、压缩和 TTL。"
---

# 配置

Strata Storage 提供丰富的配置选项，可以按你的具体需要调整行为。

## 配置概览 {#configuration-overview}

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

## 配置选项 {#configuration-options}

### Platform {#platform}

Strata 会自动检测平台，你也可以自己指定：

```typescript
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  platform: 'ios' // Force iOS behavior
});
await registerCapacitorAdapters(storage);
```

仅设置 `platform` 不会注册原生适配器。请在设备上的 Capacitor 应用中运行。

**选项：**
- `'web'` - 浏览器环境
- `'ios'` - iOS 原生（Capacitor）
- `'android'` - Android 原生（Capacitor）
- `'node'` - Node.js 环境

### 默认存储 {#default-storages}

指定存储的偏好顺序。Strata 会使用第一个可用的：

```typescript
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: ['sqlite', 'preferences', 'memory']
});
await registerCapacitorAdapters(storage);
```

在设备上读写 `sqlite` 或 `preferences` 之前，请先注册原生适配器。

**网页选项：**
- `'memory'` - 内存存储
- `'localStorage'` - 浏览器的 localStorage
- `'sessionStorage'` - 浏览器的 sessionStorage
- `'indexedDB'` - IndexedDB 数据库
- `'cookies'` - HTTP cookies
- `'cache'` - Cache API

**移动端选项：**
- `'preferences'` - 原生偏好设置（UserDefaults/SharedPreferences）
- `'sqlite'` - SQLite 数据库
- `'secure'` - Keychain（iOS）/ Android Keystore 加密
- `'filesystem'` - 文件系统存储

### 适配器配置 {#adapter-configuration}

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

#### Cookies {#cookies}

```typescript
adapters: {
  cookies: {
    secure: true,            // HTTPS only
    sameSite: 'lax'          // 'strict' | 'lax' | 'none'
  }
}
```

#### SQLite（移动端） {#sqlite-mobile}

```typescript
adapters: {
  sqlite: {
    filename: 'app.db'       // Database file name
  }
}
```

> 原生 SQLite 后端也接受逐次调用的 `database` / `table` 选项（传给 `get`/`set` 等），用来访问多个物理存储，见 SQLite 适配器参考。

### 加密配置 {#encryption-configuration}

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

### 压缩配置 {#compression-configuration}

```typescript
compression: {
  enabled: true,            // Enable/disable compression
  algorithm: 'lz',          // only the bundled zero-dependency LZ codec is supported
  threshold: 1024           // Min size to compress (bytes)
}
```

### 同步配置 {#sync-configuration}

```typescript
sync: {
  enabled: true,                // Enable cross-tab sync
  storages: ['localStorage'],   // Storages to sync (cross-tab fallback is localStorage-only)
  conflictResolution: 'latest'  // 'latest' | 'merge' | custom function
}
```

> 跨标签页同步在 `BroadcastChannel` 可用时使用它，否则回退到 `storage` 事件。浏览器只为 `localStorage` 触发跨标签页的 `storage` 事件；`sessionStorage` 限于标签页，绝不会跨标签页传播。

### TTL 配置 {#ttl-configuration}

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

## 按环境配置 {#environment-specific-configuration}

### 开发环境 {#development}

```typescript
const devConfig = {
  encryption: { enabled: false }, // Disable for debugging
  compression: { enabled: false },
  sync: {
    enabled: true
  }
};
```

### 生产环境 {#production}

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

## 存储选择 {#storage-selection}

Strata 不使用有名称的“策略”。请在 `defaultStorages` 中按偏好顺序列出你想要的存储后端，Strata 会使用当前平台上第一个可用的：

```typescript
const storage = defineStorage({
  // Try persistent stores first, fall back to memory as a last resort
  defaultStorages: ['indexedDB', 'localStorage', 'memory']
});
```

### `allowInsecureFallback` {#allowinsecurefallback}

`boolean | 'web'`，默认 `false`。如果实例列出了 `secure`，而加密存储不存在，是否可以使用未加密的存储。默认情况下会抛出错误。`'web'` 只允许在浏览器中回退。

```typescript
defineStorage({
  defaultStorages: ['secure', 'localStorage'],
  allowInsecureFallback: 'web',
});
```

:::danger `defaultStorages` 不是注册列表
它是选择**默认**适配器的偏好顺序，也是某个适配器无法使用时的回退顺序。没有明确 `storage` 的 `keys()`、`clear()` 和 `size()` 会覆盖每个已注册的适配器；`subscribe()` 会监听支持变更事件的已注册适配器。在这里只列出一个存储，并不能阻止其他存储被注册或清理。

要彻底排除某个适配器，请明确写出来：

```typescript
const storage = defineStorage({
  defaultStorages: ['localStorage'],
  adapters: { sessionStorage: false, indexedDB: false, cookies: false, cache: false },
});
```

从 2.9.0 起，`adapters: { <name>: false }` 会跳过**注册**，而不只是初始化。（2.9.0 之前只跳过初始化，所以适配器仍会注册，也仍会被清理，这就让 `defaultStorages` 看起来像一份被忽略的注册列表。）
:::

## 键前缀和 3.0.0 迁移 {#key-prefix}

从 **3.0.0** 起，`localStorage` 和 `sessionStorage` 的键写在 **`strata:`** 之下（`DEFAULT_WEB_KEY_PREFIX`，已导出）。现有数据会在读取时自行迁移。

```typescript
const storage = defineStorage();                              // keys at `strata:<key>`
const legacy  = defineStorage({ keyPrefix: false });          // pre-3.0, bare keys
const custom  = defineStorage({ keyPrefix: 'myapp:' });       // your own
const noMove  = defineStorage({ migrateLegacyKeys: false });  // don't adopt 2.x entries
```

:::danger 如果这个库之外有程序读取物理键，请使用 `keyPrefix: false`
在任何模块加载之前运行的首屏主题脚本，或读取自身级别的日志程序，都知道确切的键名，而前缀会在它们不知情时改掉键名。迁移能让*数据*通过这个库继续可用，但修不了写死键名的读取程序。
:::

**迁移怎样进行。** 在 `strata:<key>` 找不到时，会回退到不带前缀的 `<key>`；如果值是我们的，就把它移到前缀之下并返回。迁移**逐个键、在读取时**进行，绝不一次性全部移动，因为那会接管同源所有没有前缀的包装记录，包括关闭了前缀的实例或仍在使用 2.x 的相邻应用的键。它**绝不接管不是包装的值**，也**绝不覆盖**带前缀的键上已有的值。`keys()` 会列出尚未迁移的条目，让列表保持完整，但列出键绝不会移动任何内容。

不变的有：`cookies`（已经使用 `strata_`）、`indexedDB` 和 `cache`（命名的存储）、`memory`（自己的 Map）、`url`（参数已有前缀）。`namespace` 是另一套机制，物理键是 `<keyPrefix><namespace>:<key>`。

## 共用的存储区和键的归属 {#key-ownership}

`localStorage`、`sessionStorage` 和 cookies 由同源的所有脚本共用；从 3.0.0 起，`localStorage` 和 `sessionStorage` 默认使用 `strata:` 前缀。**从 2.9.0 起，适配器按形状识别自己的数据**：只有当存储的值是 `StorageValue` 包装时，键才是它的，所以 `keys()`、TTL 清理和 `clear()` 绝不碰这个库没有写过的数据。

值得了解的结果：

- 由其他程序写入同一存储区的键，对 `keys()` **有意**不可见。
- 我们无法读取的值会被跳过，并以 `debug` 级别报告，而不是当作错误：它说明键属于别人，这在共用的存储区中很平常。
- `setLogLevel('debug')`（已导出）会列出每个跳过的键和原因。

为了键空间整洁，设置 `namespace` 或逐个适配器的 `prefix` 仍然值得。但让这个库不碰其他应用的键，已经不再靠它了。


## 自定义配置方式 {#custom-configuration-patterns}

### 多实例配置 {#multi-instance-configuration}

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

如果同时开启加密，请从安全的运行时来源提供密码。

### 可选功能 {#optional-features}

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

开启加密时，需要从安全的运行时来源提供密码；见[加密指南](./guides/features/encryption.md)。

## 校验 {#validation}

初始化时会从 `defaultStorages` 中选择第一个已注册且可用的适配器。如果每次加密操作都提供 `encryptionPassword`，实例没有密码也可以开启加密：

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

## 接下来 {#next-steps}

- 浏览[存储适配器](./api/adapters/README.md)
- 了解[加密](./guides/features/encryption.md)
- 阅读[缓存模式](./guides/patterns/caching.md)
