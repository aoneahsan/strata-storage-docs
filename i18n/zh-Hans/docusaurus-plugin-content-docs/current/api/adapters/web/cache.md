---
description: "用 Strata Storage 的 cache 适配器把 JSON 值保存在浏览器的 Cache Storage 中：设置、可用性、缓存名称，以及它与缓存请求有什么不同。"
---

# Cache 适配器

把 Strata 的键值数据存放在浏览器的 Cache API 中。

## 设置 {#setup}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  adapters: { cache: { cacheName: 'myapp-data-v1' } },
});

await storage.set('api:/items', { items: ['one', 'two'] }, {
  storage: 'cache',
  ttl: 300_000,
});

const cached = await storage.get<{ items: string[] }>('api:/items', {
  storage: 'cache',
});
```

这个适配器使用**字符串键和可用 JSON 序列化的值**。它把数据序列化后放进 Cache API 的响应中；你从 `storage.get()` 得到的值不会是 `Request` 或 `Response`。需要匹配 HTTP 请求或使用 `Response` 对象时，请直接使用浏览器的 Cache API。

## 可用性和行为 {#availability-and-behavior}

目前的适配器需要 `window` 和 `window.caches`。它可以在受支持的浏览器页面中使用，不能在 service worker 的全局作用域中使用。Cache API 是否可用以及存储配额，取决于浏览器和源。值按 Strata 的 TTL 处理过期；过期的值不会用作陈旧响应的后备。

`StrataConfig.adapters.cache` 接受 `cacheName`。逐次调用的 `StorageOptions` 不接受 `ignoreSearch`、`ignoreMethod` 或 `ignoreVary` 这类 Cache API 匹配标志。

```typescript
const keys = await storage.keys(/^api:/, { storage: 'cache' });
for (const key of keys) {
  await storage.remove(key, { storage: 'cache' });
}
```

## 另请参阅 {#see-also}

- [离线支持示例](../../../examples/offline-support.md)
- [TTL 指南](../../../guides/features/ttl.md)
