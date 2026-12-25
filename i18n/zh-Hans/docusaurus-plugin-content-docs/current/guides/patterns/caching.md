---
title: "缓存模式"
topics: [cache, ttl, web]
description: "用 Strata Storage 缓存值：旁路缓存读取、用 TTL 控制新鲜度、来源变化时让缓存失效、Cache API 适配器，以及各平台的存储限制。"
---

# 使用 Strata Storage 的缓存模式

缓存条目应该有键、新鲜度上限，以及来源变化时让它失效的方法。Strata Storage 提供键值操作和 TTL；什么时候可以安全使用缓存的值，由你的应用决定。

## 旁路缓存模式 {#cache-aside-pattern}

```typescript
import { defineStorage } from 'strata-storage';

const cache = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

async function getCached<T>(
  key: string,
  fetchFresh: () => Promise<T>,
  ttl: number,
): Promise<T> {
  const cached = await cache.get<T>(key);
  if (cached !== null) return cached;

  const value = await fetchFresh();
  await cache.set(key, value, { ttl });
  return value;
}
```

`defineStorage()` 会注册网页适配器。`defaultStorages` 中第一个可用的条目成为默认值。过期的键会读作 `null`；下一次请求会调用 `fetchFresh`。

## 让缓存失效 {#invalidation}

```typescript
await cache.remove('product:123');

const keys = await cache.keys(/^product:/);
for (const key of keys) {
  await cache.remove(key);
}
```

如果一个 Strata 实例注册了多个适配器，而你要准确地使用某个后端，请在每次调用时传入 `{ storage: 'indexedDB' }`。键的 namespace 和物理前缀，与缓存失效的模式是两回事。

## Cache API 适配器 {#cache-api-adapter}

Strata 的 `cache` 适配器用浏览器的 Cache 存储保存**以字符串为键、可用 JSON 序列化的值**。它不能存取原生的 `Request` 或 `Response` 对象。匹配 HTTP 请求和响应时，请直接使用浏览器的 Cache API，或把响应正文作为可序列化的值存进 Strata。

```typescript
await cache.set('api:/items', { items: ['one', 'two'] }, {
  storage: 'cache',
  ttl: 300_000,
});
```

这个适配器可以在支持 `window.caches` 的浏览器页面中使用；目前的实现不能在 service worker 的全局作用域中运行。

## 平台限制 {#platform-limits}

这个包是客户端的键值存储。它不提供共享的服务器缓存，也不提供 Node SQLite 后端。在 Capacitor 应用中，选择 `sqlite` 或 `preferences` 之前请先注册原生适配器；见 [Capacitor 指南](../platforms/capacitor.md)。

## 另请参阅 {#see-also}

- [TTL 指南](../features/ttl.md)
- [Cache 适配器](../../api/adapters/web/cache.md)
- [测量存储操作](../../examples/performance.md)
