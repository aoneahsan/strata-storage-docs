---
title: "让本地的值过期"
topics: [examples, ttl]
description: "Strata Storage 过期时间示例：相对和绝对 TTL、滑动过期、查看或修改键的过期时间；过期时间不是服务器的会话规则。"
---

# 让本地的值过期

TTL 为存储的值设定过期时间。时间一到，Strata 就返回 `null`，并可以从适配器中清理过期的记录。过期时间是本地的缓存规则，不是服务器会话，也不是授权边界。

- [相对和绝对过期时间](#expiry)
- [滑动过期](#sliding)
- [查看和修改过期时间](#inspect)

<a id="expiry"></a>
## ⏱️ 相对和绝对过期时间 {#expiry}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
const options = { storage: 'memory' as const };

await storage.set('preview', { title: 'Working copy' }, {
  ...options,
  ttl: 5 * 60 * 1000,
});

await storage.set('event-data', { count: 3 }, {
  ...options,
  expireAt: Date.now() + 60 * 60 * 1000,
});

const preview = await storage.get<{ title: string }>('preview', options);
// After its expiry, preview is null.
```

`ttl` 是从写入开始计算的时长，以毫秒为单位。`expireAt` 是将来的 `Date` 或以毫秒表示的纪元时间戳。过去的 `expireAt` 不会产生将来的过期时间；如果希望示例明年仍然有效，请使用相对的表达式。

<a id="sliding"></a>
## 🔄 滑动过期 {#sliding}

```typescript
const slidingStorage = defineStorage({
  defaultStorages: ['memory'],
  ttl: {
    defaultTTL: 30 * 60 * 1000,
    slidingTTL: true,
  },
});

await slidingStorage.set('draft', 'In progress', {
  storage: 'memory',
});
const draft = await slidingStorage.get<string>('draft', {
  storage: 'memory',
});
```

设置了 `slidingTTL` 和 `defaultTTL` 时，每次成功读取未过期的值都会刷新它的过期时间。仅在单次写入时加上 `sliding: true` 标志，不能提供以后读取时延长所需的时长。

<a id="inspect"></a>
## 🔎 查看和修改过期时间 {#inspect}

```typescript
const remainingMs = await storage.getTTL('preview', options);
const soon = await storage.getExpiring(10 * 60 * 1000, options);
for (const item of soon) {
  const key = item.key;
  const expiresInMs = item.expiresIn;
  // Use key and expiresInMs in your UI.
}

await storage.extendTTL('preview', 5 * 60 * 1000, options);
await storage.persist('preview', options);
```

键没有过期时间或不存在时，`getTTL()` 返回 `null`。`getExpiring()` 返回 `{ key, expiresIn }`，而不是 `{ key, ttl }`。`extendTTL()` 在当前过期时间上增加时间；`persist()` 去掉过期时间，但内存中的值在重新加载后仍会消失。需要立即删除过期记录，而不是等待读取或定期清理时，请运行 `cleanupExpired(options)`。

配置和适配器的行为见 [TTL 指南](../guides/features/ttl.md)。
