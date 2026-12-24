---
description: "在一个 Strata Storage 实例中使用多个适配器：回退顺序、逐次调用指定适配器和按平台选择，以及为什么失败的写入不会在别处重试。"
---

# 多个存储的示例

Strata 实例可以从已注册的适配器中选择。默认列表在初始化时选出第一个可用的适配器；之后如果写入出错，不会自动在别处重试。

## 存储回退顺序 {#storage-fallback-chain}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'sessionStorage', 'memory'],
});
await storage.set('draft', { title: 'First pass' });
```

当调用方需要自己的可用性偏好时，请在操作中使用明确的数组：

```typescript
await storage.set('draft', draft, {
  storage: ['indexedDB', 'localStorage'],
});
```

## 指定存储的操作 {#storage-specific-operations}

```typescript
await storage.set('profile', profile, { storage: 'indexedDB' });
await storage.set('tab', 'details', { storage: 'sessionStorage' });
await storage.set('temporary-filter', filter, { storage: 'memory', ttl: 300_000 });
```

请根据值的寿命和配额选择适配器。页面结束时 `memory` 就会丢失；`sessionStorage` 限于标签页。

## 按平台选择存储 {#platform-adaptive-storage}

```typescript
import { Capacitor } from '@capacitor/core';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const native = Capacitor.isNativePlatform();
const storage = defineStorage({
  defaultStorages: native
    ? ['sqlite', 'preferences', 'memory']
    : ['indexedDB', 'localStorage', 'memory'],
});
if (native) await registerCapacitorAdapters(storage);
```

原生存储需要注册适配器并进行真机验证。`secure` 不是浏览器的后备。

## 迁移存储 {#storage-migration}

```typescript
const keys = await storage.keys(/^draft:/, { storage: 'localStorage' });
for (const key of keys) {
  const value = await storage.get(key, { storage: 'localStorage' });
  if (value === null) continue;
  await storage.set(key, value, { storage: 'indexedDB' });
  const copied = await storage.get(key, { storage: 'indexedDB' });
  if (copied !== null) await storage.remove(key, { storage: 'localStorage' });
}
```

删除旧键之前，请用真实数据测试迁移。仅仅读到非 null 的值，并不能证明对象相等；当这一点重要时，请加上针对应用的验证。

## 存储负载分配 {#storage-load-balancing}

Strata 不会根据当前用量在适配器之间移动值。请按应用的配额和保留规则明确选择适配器。

## 存储同步方式 {#storage-sync-strategy}

要跨标签页通知，请配置 `sync` 并订阅变更。它不会以原子方式合并同时进行的写入。见[跨标签页同步指南](../guides/features/sync.md)。

## 按存储类型分配 {#storage-type-routing}

```typescript
function storageForKey(key: string): 'indexedDB' | 'memory' {
  return key.startsWith('draft:') ? 'indexedDB' : 'memory';
}

await storage.set(key, value, { storage: storageForKey(key) });
```

不要把浏览器中的值交给尚未注册的原生适配器，也不要把本地存储当作服务器的认证依据。

## 另请参阅 {#see-also}

- [存储适配器](../api/adapters/README.md)
- [配置指南](../configuration.md)
