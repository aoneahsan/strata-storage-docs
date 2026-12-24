---
description: "Strata Storage 配置示例：基本和完整的 defineStorage() 调用、按环境和平台设置、功能开关，以及多个实例。"
---

# 配置示例

使用 `defineStorage()` 创建可用于网页的实例。它会注册标准的网页适配器，并在第一次操作时初始化。

## 基本配置 {#basic-configuration}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  namespace: 'my-app',
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
  debug: { enabled: true, verbosity: 'normal' },
});

await storage.set('theme', 'dark');
```

## 完整配置 {#full-configuration}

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

`debug` 接受一个对象。`StrataConfig` 没有 `onLog` 回调。压缩目前支持自带的 `'lz'` 算法。

## 按环境配置 {#environment-based-configuration}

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

不要把加密密码放进源代码和配置文件。需要加密时，请把用户提供的密码传给操作：

```typescript
const encryptedStorage = defineStorage({ encryption: { enabled: true } });
await encryptedStorage.set('private-draft', draft, {
  encrypt: true,
  encryptionPassword: password,
});
```

## 按平台配置 {#platform-specific-configuration}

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

原生适配器需要单独注册。`adapters.sqlite` 接受 `filename`；底层的 `SqliteAdapter` 构造函数接受 `database` 和 `table`，用于分开的存储。`adapters.secure` 和 `adapters.preferences` 接受布尔值，不接受生物识别、iCloud 或 App Group 选项。

## 功能开关配置 {#feature-flags-configuration}

```typescript
const storage = defineStorage({
  compression: enableCompression ? { enabled: true, threshold: 1024 } : undefined,
  ttl: enableExpiry ? { defaultTTL: 3_600_000 } : undefined,
});
```

## 多实例配置 {#multi-instance-configuration}

```typescript
const userStorage = defineStorage({ namespace: 'user-data' });
const cacheStorage = defineStorage({
  namespace: 'cache',
  defaultStorages: ['memory', 'localStorage'],
  ttl: { defaultTTL: 300_000 },
});
```

namespace 隔离的是逻辑键。它不会创建单独的 IndexedDB 对象存储或 SQLite 数据表。

## 另请参阅 {#see-also}

- [配置指南](../configuration.md)
- [API 参考](../api/core/strata.md)
- [网页平台指南](../guides/platforms/web.md)
