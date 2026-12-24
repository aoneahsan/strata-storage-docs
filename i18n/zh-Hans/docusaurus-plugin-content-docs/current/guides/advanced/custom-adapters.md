---
title: "注册自定义适配器"
topics: [adapters, advanced]
description: "编写自定义的 Strata Storage 适配器：在第一次调用之前注册到实例上，实现 StorageAdapter 约定，并在发布之前验证它。"
---

# 自定义存储适配器指南

`Strata.registerAdapter()` 接受实现了 `StorageAdapter` 约定的对象。类的构造函数**不**注册任何适配器，所以必须在第一次操作之前手动注册。

## 手动注册 {#manual-registration}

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

如果在初始化之后注册另一个适配器，请调用 `await storage.refreshAdapters()`，把它连接上并更新默认选择。

## 适配器约定 {#adapter-contract}

`BaseAdapter` 实现了通用的 `clear`、`has`、查询、监听、TTL 和生命周期行为。子类提供 `name`、`capabilities`、`isAvailable`、`initialize`、`get`、`set`、`remove` 和 `keys`。`get()` 和 `set()` 交换的是完整的 `StorageValue<T>` 包装，包括时间戳，以及可选的过期时间、标签和元数据；单独的值不满足约定。

已发布的 `StorageType` 是由内置适配器名称组成的固定联合类型。在目前公开的 `StorageType` 和 `StorageOptions.storage` 定义下，`'redis'` 这类任意的新名称**不是类型安全的**。不要用类型断言把它塞进联合类型，再当作受支持的功能。如果需要新名称的适配器，请先扩展这个包的类型和运行时约定；本指南说明的是用这个包目前接受的名称注册。

## 校验 {#validation}

在全新的 `Strata` 上注册适配器，运行 `set` → `get` → `remove` → `get`，然后检查 `keys`、`clear`、TTL 和 `close`。请在目标平台上检查可用性和持久性。[适配器参考](../../api/adapters/README.md)列出了内置名称。
