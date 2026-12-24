---
title: "保存可分享界面状态的 URL 适配器"
sidebar_label: "URL 适配器"
description: "用 Strata Storage 的 url 适配器把可分享的界面状态放进页面 URL：查询字符串或 hash 模式、响应导航、它的选项，以及什么时候该选它。"
---
# URL 适配器

把状态保存在页面 URL 中：可以分享、可以加入书签、重新加载后仍在的界面状态。

## 概览 {#overview}

URL 适配器（`URLAdapter`，存储类型 `'url'`）把每个键存为一个 URL 参数，放在查询字符串（`?strata.tab=pending`）或 hash 片段（`#strata.tab=pending`）中。它用于可序列化的少量界面状态，这些状态应该在重新加载后保留，并随导航一起往返：当前标签、筛选条件、分页、选中的对象。在 `2.5.0` 中加入。

访问 URL 本来就是同步的，所以这个适配器可以与[同步 API](../../core/strata.md#synchronous-api) 一起使用。它还会监听 `popstate`（查询模式）或 `hashchange`（hash 模式），所以前进/后退导航和手动修改 URL，都会以 `'remote'` 变更通知订阅者。

### 能力 {#capabilities}

| 功能 | 支持情况 |
|---------|---------|
| 持久性 | ❌ 否（只与 URL 同在） |
| 同步 | ✅ 是 |
| 可观察 | ✅ 是（`popstate` / `hashchange`） |
| 可搜索 | ✅ 是（通过扫描键） |
| 可遍历 | ✅ 是 |
| 容量 | URL 实际可用约 2 KB |
| 跨标签页 | ❌ 否 |
| 加密 | ❌ 否 |
| 事务支持 | ❌ 否 |

## 用法 {#usage}

URL 适配器不在默认的网页适配器之中，所以请明确注册它：

```typescript
import { defineStorage, URLAdapter } from 'strata-storage';

const storage = defineStorage();
storage.registerAdapter(new URLAdapter());

// Write (no await needed — URL access is synchronous)
storage.setSync('tab', 'pending', { storage: 'url' });
storage.setSync('page', 3, { storage: 'url' });

// Read it back, e.g. on reload
const tab = storage.getSync<string>('tab', { storage: 'url' });

// The async API works too and delegates to the synchronous core
await storage.set('q', 'invoices', { storage: 'url' });
```

## 配置 {#configuration}

请在注册之前直接配置适配器。`StrataConfig.adapters` 没有 `url` 字段。

```typescript
import { URLAdapter } from 'strata-storage';

const storage = defineStorage();
const url = new URLAdapter();
url.configure({ mode: 'hash', history: 'push' });
storage.registerAdapter(url);
```

### 配置选项 {#configuration-options}

| 选项 | 类型 | 默认值 | 含义 |
|--------|------|---------|---------|
| `mode` | `'query'` \| `'hash'` | `'query'` | 把参数放在查询字符串还是 hash 片段中。 |
| `prefix` | `string` | `'strata.'` | 加在每个参数名前面的前缀，避免与你自己的查询参数冲突。 |
| `history` | `'push'` \| `'replace'` | `'replace'` | 每次写入新增一条浏览器历史记录，或替换当前记录。 |
| `maxLength` | `number` | `2000` | URL 总长度的警告阈值（字符数），超过只会警告。 |

## 功能 {#features}

### 响应导航 {#reacting-to-navigation}

当 URL 不是由你的代码改变时（浏览器前进/后退，或用户编辑地址栏），适配器会发出变更事件。订阅它就能响应这些变化：

```typescript
storage.subscribe((change) => {
  if (change.key === 'tab') applyTab(change.newValue);
}, { storage: 'url' });
```

### 查询模式与 hash 模式 {#query-vs-hash-mode}

查询模式（`?strata.tab=...`）会在每次导航时发送给服务器，适合 SSR 需要读取的状态。hash 模式（`#strata.tab=...`）让状态完全留在客户端，片段绝不会发送给服务器。

```typescript
import { defineStorage, URLAdapter } from 'strata-storage';

// Choose one mode for an instance. Query is the default.
const queryStorage = defineStorage();
queryStorage.registerAdapter(new URLAdapter());

// For fragment state, configure a separate adapter before registration.
const hashStorage = defineStorage();
const hashAdapter = new URLAdapter();
hashAdapter.configure({ mode: 'hash' });
hashStorage.registerAdapter(hashAdapter);
```

## 使用场景 {#use-cases}

### 1. 可以分享的列表筛选 {#1-shareable-list-filters}

```typescript
function applyFilter(status: string, page: number) {
  storage.setSync('status', status, { storage: 'url' });
  storage.setSync('page', page, { storage: 'url' });
}

// On load, restore the filters from the URL so a shared link reproduces the view
const status = storage.getSync<string>('status', { storage: 'url' }) ?? 'all';
const page = storage.getSync<number>('page', { storage: 'url' }) ?? 1;
```

### 2. 重新加载后仍在的当前标签 {#2-active-tab-that-survives-reload}

```typescript
function selectTab(tab: string) {
  storage.setSync('tab', tab, { storage: 'url' });
}

window.addEventListener('load', () => {
  selectTab(storage.getSync<string>('tab', { storage: 'url' }) ?? 'overview');
});
```

## 限制 {#limitations}

如实写出来，方便你选对后端：

- **长度限制。** URL 有实际的长度限制（某些浏览器和服务器约为 2000 个字符）。这个适配器用于少量、简单、可序列化的状态，不用于大量数据。超过 `maxLength` 的写入仍会执行，但会记录一条调试警告，建议改用其他存储。
- **服务器可见。** 在 `'query'` 模式下，数据会在每次导航时发送给服务器，并出现在服务器、代理和来源页日志中。只属于客户端的状态请用 `'hash'` 模式。无论哪种模式，都不要把机密放进 URL。
- **仅限浏览器。** 在浏览器之外（SSR/Node），`isAvailable()` 返回 `false`，适配器会被跳过。
- **不持久。** 状态只与 URL 同在。它不是持久存储；如果值必须比 URL 存在得更久，请搭配 `localStorage`/IndexedDB。
- **不加密、不压缩。** 与所有后端一样，加密和压缩需要异步途径；而对 URL 适配器来说，本来就不建议存放大型或敏感的值。

## 另请参阅 {#see-also}

- [存储适配器概览](../README.md)
- [同步 API](../../core/strata.md#synchronous-api)：不用 `await` 就能读写 URL
- [LocalStorage 适配器](./localstorage.md)：只在客户端的持久存储
- [Cookie 适配器](./cookies.md)：服务器可以读取的小型存储
