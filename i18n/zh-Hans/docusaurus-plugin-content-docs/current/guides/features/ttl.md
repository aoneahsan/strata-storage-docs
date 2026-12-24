---
title: "存活时间指南"
topics: [ttl, expiry]
description: "用相对 TTL、绝对日期或滑动过期让 Strata Storage 的键过期，查看和修改键的过期时间，并配置定期清理。"
---

# 存活时间（TTL）指南

`ttl` 是以毫秒为单位的时长。`expireAt` 是 `Date` 或以毫秒表示的绝对纪元时间戳。读取过期的键会返回 `null`。

## 快速入门 {#quick-start}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  ttl: { autoCleanup: true, cleanupInterval: 60_000 },
});

await storage.set('draft', { title: 'First draft' }, {
  ttl: 3_600_000,
});
const draft = await storage.get<{ title: string }>('draft');
```

`defineStorage()` 会注册网页适配器，并在首次使用时初始化。在 Capacitor 应用中选择原生适配器之前，请调用 `registerCapacitorAdapters(storage)`。

## 过期选项 {#expiration-options}

```typescript
await storage.set('short_cache', data, { ttl: 300_000 });
await storage.set('daily_cache', data, {
  expireAt: new Date('2027-01-01T00:00:00Z'),
});
await storage.set('active_session', data, {
  ttl: 1_800_000,
  sliding: true,
});
```

`sliding: true` 会在访问时延长条目的过期时间。`expireAfter` 是**绝对**时间 `expireAt` 的向后兼容别名；要设置从现在开始的时长，请用 `ttl`。

## 查看和修改过期时间 {#inspect-and-change-expiry}

```typescript
const remainingMs = await storage.getTTL('short_cache');
await storage.extendTTL('short_cache', 60_000);
const expiring = await storage.getExpiring(300_000);
await storage.persist('short_cache');
const removed = await storage.cleanupExpired();
```

键没有过期时间时，`getTTL()` 返回 `null`。`extendTTL()` 要求键已经存在。`persist()` 会去掉过期时间。`getExpiring()` 返回所请求时间范围内的键和 `expiresIn` 值。`cleanupExpired()` 返回删除的数量。公开的 `Strata` 实例没有 `setTTL()` 方法；需要时请用新的 `ttl` 或 `expireAt` 重新写入该值。

## 清理配置 {#cleanup-configuration}

`StrataConfig.ttl` 接受 `defaultTTL`、`cleanupInterval`、`autoCleanup`、`batchSize`、`slidingTTL` 和 `onExpire`。默认清理间隔是 60 秒；`autoCleanup: false` 会关闭定期清理。读取时，值仍可能被当作已过期。

## 另请参阅 {#see-also}

- [TTL API 参考](../../api/features/ttl.md)
- [缓存模式](../patterns/caching.md)
