---
description: "用 Strata Storage 的 indexedDB 适配器把较大的结构化值存进浏览器的 IndexedDB：设置、支持的键值操作和它的限制。"
---

# IndexedDB 适配器

把结构化的键值数据存进浏览器的 IndexedDB 数据库。

## 设置 {#setup}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  adapters: {
    indexedDB: { dbName: 'MyAppDB', version: 1 },
  },
});

await storage.set('draft:123', { title: 'First draft' }, {
  storage: 'indexedDB',
});
const draft = await storage.get<{ title: string }>('draft:123', {
  storage: 'indexedDB',
});
```

`StrataConfig.adapters.indexedDB` 接受 `dbName` 和 `version`。存储布局由适配器管理。它不接受自定义的对象存储模式、升级回调或 `onBlocked` 回调。

## 键值操作 {#key-value-operations}

```typescript
await storage.set('draft:124', { title: 'Second draft' }, {
  storage: 'indexedDB',
  ttl: 86_400_000,
});

const draftKeys = await storage.keys(/^draft:/, {
  storage: 'indexedDB',
});

for (const key of draftKeys) {
  const value = await storage.get(key, { storage: 'indexedDB' });
  // Use the value in your application.
}
```

`Strata` 实例没有 `transaction()` 方法。依次调用多次 `set()` 不会形成一个原子组。需要跨多条记录的原子更新、自定义索引或升级受阻事件时，请直接使用浏览器的 IndexedDB API。

IndexedDB 的配额和是否持久存储由浏览器决定。应用可以查看 `navigator.storage.estimate()`，并在支持的浏览器中用 `navigator.storage.persist()` 请求持久存储。

## 另请参阅 {#see-also}

- [存储适配器](../README.md)
- [查询指南](../../../guides/features/queries.md)
- [多个存储的示例](../../../examples/multi-storage.md)
