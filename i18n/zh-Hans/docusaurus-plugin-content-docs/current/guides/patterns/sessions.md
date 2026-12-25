---
title: "会话状态模式"
topics: [session, ttl, web]
description: "用 Strata Storage 按标签页或跨重新加载保留客户端的会话状态，在退出登录时清理，并把认证和授权留给你的服务器。"
---

# 会话状态模式

Strata Storage 可以在一个浏览器标签页内或重新加载之后保留**客户端状态**。它不创建、校验、撤销或同步服务器的认证会话。认证和授权请留在服务器上；如果应用需要浏览器会话凭据，请由服务器发出 `HttpOnly` cookie。

## 限于标签页的状态 {#tab-scoped-state}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  namespace: 'checkout-draft',
  defaultStorages: ['sessionStorage', 'memory'],
});

await storage.set('step', 2, {
  storage: 'sessionStorage',
  ttl: 1_800_000,
});
const step = await storage.get<number>('step', {
  storage: 'sessionStorage',
});
```

`sessionStorage` 在同一个标签页重新加载后仍会保留，但只限于该标签页。如果希望状态在关闭标签页之后仍然保留，请明确选择 `localStorage` 或 `indexedDB`，并考虑更长的保留时间。

## 退出登录时的清理 {#sign-out-cleanup}

```typescript
const keys = await storage.keys(/^draft:/, { storage: 'sessionStorage' });
for (const key of keys) {
  await storage.remove(key, { storage: 'sessionStorage' });
}
```

服务器结束认证会话之后，请在退出登录时清除应用状态。如果所有匹配的内容都属于这个实例，也可以使用 `clear({ storage: 'sessionStorage', prefix: 'draft:' })`。

## 原生状态 {#native-state}

调用 `registerCapacitorAdapters(storage)` 之后，Capacitor 应用可以为敏感的本地值选择 `secure`。公开的 `StorageOptions` 没有生物识别提示或 Keychain 可访问性选项；[iOS](../platforms/ios.md) 和 [Android](../platforms/android.md) 指南说明了支持的范围。请在真机上验证原生持久性。

## 另请参阅 {#see-also}

- [TTL 指南](../features/ttl.md)
- [同步指南](../features/sync.md)
- [用户认证示例](../../examples/user-auth.md)
- [本地购物车](../../examples/shopping-cart.md)
