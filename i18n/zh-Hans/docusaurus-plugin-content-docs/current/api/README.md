---
description: "Strata Storage 的 API 参考：Strata 类、类型定义和错误类，每个网页适配器和 Capacitor 适配器，以及需要主动开启的功能模块。"
---

# API 参考

Strata Storage 的完整 API 文档。

## 核心 API {#core-api}

### [Strata 类](./core/strata.md) {#strata-class}
与存储交互的主类，提供所有存储操作的方法。

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage(config);
```

### [类型定义](./core/types.md) {#type-definitions}
整个库使用的 TypeScript 接口和类型定义。

### [错误类](./core/errors.md) {#error-classes}
自定义错误类，方便处理错误和调试。

## 存储适配器 {#storage-adapters}

### [适配器概览](./adapters/README.md) {#adapter-overview}
了解有哪些存储适配器，以及它们各自的能力。

### 网页适配器 {#web-adapters}
- [Memory 适配器](./adapters/web/memory.md) - 内存存储
- [LocalStorage 适配器](./adapters/web/localstorage.md) - 浏览器持久存储
- [SessionStorage 适配器](./adapters/web/sessionstorage.md) - 基于会话的存储
- [IndexedDB 适配器](./adapters/web/indexeddb.md) - 大容量数据库存储
- [Cookie 适配器](./adapters/web/cookies.md) - HTTP cookie 存储
- [Cache 适配器](./adapters/web/cache.md) - Service Worker 缓存存储

### Capacitor 适配器 {#capacitor-adapters}
- [Preferences 适配器](./adapters/capacitor/preferences.md) - 原生偏好设置
- [SQLite 适配器](./adapters/capacitor/sqlite.md) - SQL 数据库存储
- [Secure 适配器](./adapters/capacitor/secure.md) - 加密的安全存储
- [Filesystem 适配器](./adapters/capacitor/filesystem.md) - 基于文件的存储

## 功能 {#features}

### [加密](./features/encryption.md) {#encryption}
使用 AES-GCM 加密，安全地存储数据。

```typescript
const encrypted = await encryptionManager.encrypt(data, password);
const decrypted = await encryptionManager.decrypt(encrypted, password);
```

### [压缩](./features/compression.md) {#compression}
基于 LZ 的压缩，节省存储空间。

```typescript
const compressed = await compressionManager.compress(data);
const decompressed = await compressionManager.decompress(compressed);
```

### [同步](./features/sync.md) {#synchronization}
跨标签页和跨窗口同步。

```typescript
storage.subscribe((change) => {
  console.log('Storage changed:', change);
});
```

### [TTL 管理](./features/ttl.md) {#ttl-management}
支持存活时间，到期自动失效。

```typescript
await storage.set('temp', data, { ttl: 60000 }); // Expires in 1 minute
```

### [查询引擎](./features/query.md) {#query-engine}
对已存数据进行高级查询。

```typescript
const results = await storage.query({
  tags: { $in: ['important'] },
  created: { $gt: new Date('2024-01-01') }
});
```

### [迁移工具](./features/migration.md) {#migration-utilities}
在不同的模式版本之间迁移数据的工具。

> **实验性：** `MigrationManager` 由 `strata-storage` 导出，但它是独立的、适配器层面的工具，**不**通过 `StrataConfig` 配置（`new Strata(...)` 没有 `migrations` 选项）。它直接作用于已初始化的存储适配器。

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

## 快速参考 {#quick-reference}

### 基本操作 {#basic-operations}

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

### 高级操作 {#advanced-operations}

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

### 工具函数 {#utility-functions}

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

## 框架集成 {#framework-integration}

- [React Hooks](../examples/frameworks/react.md)
- [Vue 组合式函数](../examples/frameworks/vue.md)
- [Angular 服务](../examples/frameworks/angular.md)

## 接下来 {#next-steps}

- 阅读 [Strata 类 API](./core/strata.md) 文档
- 了解[存储适配器](./adapters/README.md)
- 学习[高级功能](./features/encryption.md)
