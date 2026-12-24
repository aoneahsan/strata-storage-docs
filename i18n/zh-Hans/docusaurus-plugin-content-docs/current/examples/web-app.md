---
description: "网页应用中的 Strata Storage：单页应用、PWA、离线优先应用、多页网站、商店和仪表盘，而认证和付款仍由服务器掌管。"
---

# 网页应用示例

这些示例用 Strata Storage 保存客户端的键值状态。认证、付款和共享记录仍由服务器掌管。

## 单页应用（SPA） {#single-page-application-spa}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  namespace: 'my-web-app',
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await storage.set('draft:123', { title: 'First pass' }, {
  storage: 'indexedDB',
});
const draft = await storage.get<{ title: string }>('draft:123', {
  storage: 'indexedDB',
});
```

访问权限的决定请留在服务器上。本地存储的值不能证明用户已经登录。

## 渐进式网页应用（PWA） {#progressive-web-app-pwa}

目前的 Strata Cache 适配器需要浏览器的 `window`，所以在 service worker 中不可用。请在 worker 中直接用浏览器的 Cache API 缓存请求和响应，在页面中用 Strata 保存应用数据。

```typescript
// In the page, not the service worker:
const storage = defineStorage({ namespace: 'pwa-drafts' });
await storage.set('draft', draft, { storage: 'indexedDB' });
```

## 离线优先应用 {#offline-first-app}

```typescript
async function loadDraft(id: string) {
  const cached = await storage.get(`draft:${id}`, {
    storage: 'indexedDB',
  });
  if (!navigator.onLine) return cached;

  const response = await fetch(`/api/drafts/${encodeURIComponent(id)}`);
  if (!response.ok) return cached;
  const current = await response.json();
  await storage.set(`draft:${id}`, current, { storage: 'indexedDB' });
  return current;
}
```

这是带缓存的读取。离线写入需要由应用掌管的待发队列、稳定的操作 ID 和服务器端幂等性；仅缓存草稿，以后并不会自动同步。

## 多页应用 {#multi-page-application}

```typescript
const storage = defineStorage({ namespace: 'site-preferences' });
await storage.set('theme', 'dark', { storage: 'localStorage' });
```

同源的页面可以通过同一个 namespace 读取偏好设置。共用的网页存储区默认使用物理前缀 `strata:`。

## 电商示例 {#e-commerce-example}

在购物者登录或结账之前，购物车草稿可以留在本地：

```typescript
const storage = defineStorage({ namespace: 'cart-draft' });
await storage.set('items', cartItems, { storage: 'localStorage' });
```

服务器必须重新计算价格、库存、折扣和付款状态。绝不要把本地购物车的总额当作收费金额。

## 仪表盘应用 {#dashboard-application}

```typescript
const storage = defineStorage({
  namespace: 'dashboard-ui',
  sync: { enabled: true, storages: ['localStorage'] },
});

await storage.set('layout', layout, { storage: 'localStorage' });
```

`sync` 是实例配置，不是单次 `set()` 调用的选项。对于用户之间共享的仪表盘数据，仍以服务器为准。

## 性能优化 {#performance-optimization}

Strata 用来保存数据，不用来保存可执行的 JavaScript。请通过浏览器正常的导入方式加载模块，只在有用时缓存可序列化的结果：

```typescript
const module = await import('./report-view.js');
const result = module.calculate(reportInput);
await storage.set('report-summary', result, {
  storage: 'indexedDB',
  ttl: 300_000,
});
```

## 另请参阅 {#see-also}

- [Capacitor 示例](./capacitor-app.md)
- [网页平台指南](../guides/platforms/web.md)
- [会话状态模式](../guides/patterns/sessions.md)
