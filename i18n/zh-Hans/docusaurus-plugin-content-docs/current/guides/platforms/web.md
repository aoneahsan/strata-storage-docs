---
description: "浏览器中的 Strata Storage：从可直接使用的浏览器实例开始，跟踪跨标签页变化，与 service worker 并用，并处理配额和持久性。"
---

# 网页平台指南

Strata Storage 的浏览器适配器用一套键值 API 覆盖多种浏览器存储。持久性、配额和可用性仍取决于你选择的适配器。

## 从可直接使用的浏览器实例开始 {#start-with-a-browser-ready-instance}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await storage.set('draft', { title: 'First pass' });
const draft = await storage.get<{ title: string }>('draft');
```

`defineStorage()` 会注册 memory、localStorage、sessionStorage、IndexedDB、cookies 和 Cache 适配器。它在用到时才初始化。没有明确的 `storage` 选项时，Strata 会按顺序尝试 `defaultStorages`，使用第一个已注册且可用的适配器；它不会测量并选择最快的后端。

要有意识地选择后端：

```typescript
await storage.set('setting', 'dark', { storage: 'localStorage' });
await storage.set('temporary', 'editing', { storage: 'memory' });
await storage.set('draft', { title: 'First pass' }, {
  storage: ['indexedDB', 'localStorage'],
});
```

网页存储的可用性和配额取决于浏览器、存储设置、浏览模式和设备。请在每个目标浏览器中测试，并在重新加载后读回。每个适配器存储什么，见[适配器一览](../../api/adapters/README.md)。

## 跨标签页变化 {#cross-tab-changes}

```typescript
const sharedStorage = defineStorage({ sync: { enabled: true } });
const unsubscribe = sharedStorage.subscribe(change => {
  if (change.source === 'remote') {
    // Refresh the affected view from storage.
  }
});

// Call unsubscribe() when this view is removed.
```

跨标签页通知不会让写入在标签页之间具有原子性。绝不能重复执行的操作，请使用服务器或协调机制。

## Service worker {#service-workers}

Strata 的 Cache 适配器需要 `window`，用于在浏览器页面中保存可用 JSON 序列化的键值数据。它不是 service worker 中浏览器的请求/响应缓存接口。在那个作用域中，应用外壳或 HTTP 响应请使用浏览器的 Cache API：

```javascript
// In a service worker
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open('app-shell-v1');
    await cache.add('/index.html');
  })());
});
```

请为你的应用选择缓存版本和更新策略。示例只展示安装，不提供离线后备或更新流程。

## 配额和持久存储 {#quota-and-persistent-storage}

```typescript
if (navigator.storage?.estimate) {
  const estimate = await navigator.storage.estimate();
  // Inspect estimate.usage and estimate.quota for this browser.
}
```

`navigator.storage.persist()` 是向浏览器请求许可，并不保证 IndexedDB 或 Cache 数据在用户的任何操作之后都会保留。请处理写入失败，并为重要的数据准备恢复途径。

应用的待发队列请看[离线支持示例](../../examples/offline-support.md)。服务器必须对重放的操作去重。
