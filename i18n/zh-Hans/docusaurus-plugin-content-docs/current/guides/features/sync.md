---
title: "跨标签页同步"
topics: [sync, web]
description: "Strata Storage 的值变化时通知其他浏览器标签页：优先使用 BroadcastChannel，localStorage 用 storage 事件作为后备，以及配置和限制。"
---

# 跨标签页同步指南

值发生变化时，Strata Storage 可以通知另一个浏览器标签页。主要途径是 `BroadcastChannel`。浏览器的 `storage` 事件是 `localStorage` 的后备；`sessionStorage` 不会通过该事件跨标签页传递。

## 快速入门 {#quick-start}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['localStorage', 'memory'],
  sync: { enabled: true, storages: ['localStorage'] },
});

const unsubscribe = storage.subscribe((change) => {
  if (change.source === 'remote' && change.key === 'draft') {
    // Reload this key into your own UI state.
  }
});

await storage.set('draft', { title: 'First draft' }, {
  storage: 'localStorage',
});

// When the screen or app shell is removed:
unsubscribe();
```

收到远程通知的标签页应该重新读取该键。通知不会以原子方式合并两个同时进行的写入。

## 配置 {#configuration}

```typescript
const storage = defineStorage({
  sync: {
    enabled: true,
    storages: ['localStorage', 'indexedDB'],
    conflictResolution: 'latest',
  },
});
```

`sync` 接受 `enabled`、`storages` 和 `conflictResolution`（`'latest'`、`'merge'` 或回调函数）。没有逐次调用的 `syncEnabled` 选项，也没有顶层的 `onLog` 钩子。如果某个键必须留在本地，请把它放进配置的同步列表之外的存储类型，或使用单独的实例。

## 限制 {#limits}

- `sessionStorage` 限于标签页，不要把它用作跨标签页的后备。
- `localStorage` 的 storage 事件由另一个标签页中的写入触发，而不是当前标签页。
- iOS 和 Android 原生存储的行为需要真机验证；这篇浏览器指南不能证明跨设备同步。

## 另请参阅 {#see-also}

- [同步 API 参考](../../api/features/sync.md)
- [网页平台指南](../platforms/web.md)
- [本地购物车](../../examples/shopping-cart.md)
- [React Hooks 示例](../../examples/react-hooks.md)
