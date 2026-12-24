---
slug: /ai
sidebar_label: "面向 AI 智能体"
sidebar_position: 99
title: "面向 AI 智能体和 LLM"
keywords: [AI, LLM, agent, integration, strata-storage, machine-readable, recipes]
description: "给 AI 编程智能体的 strata-storage 单页地图：入口、每个适配器和需要主动开启的功能、框架绑定、常用做法和最常用的 API 调用。"
---

# 面向 AI 智能体和 LLM

这一页是给 AI 编程智能体（Claude Code、Cursor、Copilot 等）准备的 `strata-storage` 紧凑地图。有了它，你可以把宿主项目的需要对应到合适的适配器和功能，把这个包集成到**任何**项目，而不用读完整个网站。

> **包：** `strata-storage` · 当前主版本 **5.x** · MIT · **零运行时依赖**。安装：`npm i strata-storage`（或 `yarn add strata-storage`）。Node ≥ 24.13。

> 机器可读的配套文件：[`/llms.txt`](https://stratastorage-docs.aoneahsan.com/llms.txt)（索引）和 [`/llms-full.txt`](https://stratastorage-docs.aoneahsan.com/llms-full.txt)（把全部文档合为一个文件，便于一次读入）。npm 包里还附带 [`AI-INTEGRATION-GUIDE.md`](https://www.npmjs.com/package/strata-storage)。

## 它是什么 {#what-it-is}

一套统一的**异步 + 同步**键值 API，覆盖多种后端：网页（localStorage、IndexedDB、cookies、Cache API、内存、URL），通过 Capacitor 使用的原生移动端（Preferences、Keychain/Keystore、SQLite、Filesystem），以及可选的远程后端（Firebase）。**零运行时依赖**；框架、原生和 Firebase 依赖都是可选的 peer 依赖。各项功能（加密、压缩、TTL、查询、同步、完整性/恢复）需要主动开启，并且可以在任何后端上组合使用。

## 入口（导入对照） {#entry-points-import-map}

| 导入 | 提供 |
|--------|----------|
| `strata-storage` | `Strata`、`defineStorage`、所有网页适配器、`URLAdapter`、功能辅助函数。 |
| `strata-storage/default` | 现成的 `storage` 实例和 `ensureInitialized`。 |
| `strata-storage/capacitor` | `PreferencesAdapter`, `SecureAdapter`, `SqliteAdapter`, `FilesystemAdapter`. |
| `strata-storage/firebase` | `enableFirebaseSync`, `isFirebaseAvailable`. |
| `strata-storage/react` | `createStrataHooks`（不需要 provider）+ `<StrataProvider>`。 |
| `strata-storage/vue` | `createStrataComposables` + `StrataPlugin`. |
| `strata-storage/angular` | `provideStrata` / `StrataService`（RxJS）。 |

## 适配器（用 `{ storage: '...' }` 选择） {#adapters-pick-by--storage--}

| `storage` | 平台 | 同步 API？ | 可观察 | 可查询 | 适用场景 |
|-----------|----------|-----------|------------|-----------|----------|
| `memory` | 全部 | ✅ | ✅ | ✅ | 测试、临时缓存 |
| `localStorage` | 网页 | ✅ | ✅ | ✅ | 小型持久数据 |
| `sessionStorage` | 网页 | ✅ | ✅ | ✅ | 单个会话的数据 |
| `indexedDB` | 网页 | ❌ | ❌ | ✅ | 大型 / 结构化数据 |
| `cookies` | 网页 | ✅ | ❌ | ✅ | 服务器可读取的小型数据 |
| `cache` | 网页 | ❌ | ❌ | ✅ | 离线资源 / 大型 blob |
| `url` | 网页 | ✅ | ✅ | ✅ | URL 中可分享的界面状态 |
| `preferences` | Capacitor | ❌ | ❌ | ✅ | 简单的原生设置 |
| `secure` | Capacitor | ❌ | ❌ | ✅ | 机密（Keychain/Keystore） |
| `sqlite` | Capacitor | ❌ | ❌ | ✅ | 结构化 / 多存储（`database`+`table`） |
| `filesystem` | Capacitor | ❌ | ❌ | ✅ | 文档形式的值 |
| `firestore` | Firebase | ❌ | ✅ | ✅ | 跨设备/用户文档同步 |
| `realtime` | Firebase | ❌ | ✅ | ❌ | 低延迟的共享状态 |

支持同步 API 的适配器可以使用 `getSync/setSync/...`；其余只支持异步。见[适配器参考](./api/adapters/README.md)。

`defineStorage()` 会自动注册网页适配器，**`url` 除外**：使用 `{ storage: 'url' }` 之前，请调用 `storage.registerAdapter(new URLAdapter())`（从 `strata-storage` 导入）。原生适配器需要 `registerCapacitorAdapters()`；`firestore`/`realtime` 需要 `enableFirebaseSync()`。

## 功能（需要主动开启，可在任何后端上组合） {#features-opt-in-compose-on-any-backend}

| 功能 | 开启方法 |
|---------|-------------|
| 加密 | 配置 `encryption: { enabled, password, algorithm }`，或逐次操作 `{ encrypt: true, encryptionPassword }` |
| 压缩 | `{ compress: true }`（算法 `'lz'`） |
| TTL / 过期时间 | `{ ttl: ms }`; `getTTL`/`extendTTL`/`persist` |
| 查询 | `query(condition)` 匹配所存值自身的直接字段（运算符与 MongoDB 类似） |
| 标签 | `{ tags: [...] }` 给值分组；用 `clear({ tags })` 过滤（标签**不能**通过 `query()` 查询） |
| 跨标签页同步 | `sync: { enabled: true, storages: ['localStorage'] }` |
| 跨设备同步 | `enableFirebaseSync(storage, config)` |
| 完整性 / 恢复 | `{ integrity, durableWrites, mirror, autoBackup }`; `snapshot()`/`restore()` |
| 命名空间 | `namespace`（配置或逐次操作）隔离键 |

加密（2.7.0）：`AES-GCM`（默认，AEAD）或 `AES-CBC`（通过 Encrypt-then-MAC 认证）；PBKDF2 默认迭代 600,000 次。见[加密 API](./api/features/encryption.md)。

## 框架绑定（不需要 provider） {#framework-bindings-provider-free}

```ts
// React
import { createStrataHooks } from 'strata-storage/react';
export const { useStorage } = createStrataHooks(defineStorage());

// Vue
import { createStrataComposables } from 'strata-storage/vue';
export const { useStorage } = createStrataComposables(defineStorage());

// Angular
import { provideStrata } from 'strata-storage/angular'; // providers: [provideStrata(defineStorage())]
```

## 常用做法 {#recipes}

**网页应用，快速的持久存储**
```ts
import { defineStorage } from 'strata-storage';
export const storage = defineStorage({ defaultStorages: ['indexedDB', 'localStorage'] });
await storage.set('cart', items);
```

**移动端的安全值（Capacitor）**
```ts
import { defineStorage } from 'strata-storage';
import { SecureAdapter } from 'strata-storage/capacitor';
const storage = defineStorage();
storage.registerAdapter(new SecureAdapter());
await storage.set('token', jwt, { storage: 'secure' });
```

**跨设备同步（Firebase）**
```ts
import { enableFirebaseSync } from 'strata-storage/firebase';
await enableFirebaseSync(storage, { apiKey, authDomain, projectId, appId, firestore: true });
await storage.set('profile', data, { storage: 'firestore' });
```

**加密且会过期的机密**
```ts
await storage.set('otp', code, { encrypt: true, encryptionPassword: pw, ttl: 300_000 });
```

**查询已存的值**（条件匹配所存值自身的直接字段）
```ts
const rows = await storage.query({ status: 'active', score: { $gte: 10 } });
// => Array<{ key: string; value: T }>
```

## 包和联系方式 {#package--contact}

- **文档：** <https://stratastorage-docs.aoneahsan.com> · **产品网站：** <https://stratastorage.aoneahsan.com> · **npm：** <https://www.npmjs.com/package/strata-storage>
- 由 **Strata Storage 团队**用 ❤️ 开发，[Ahsan Mahmood](https://aoneahsan.com) 维护。
- 有疑问、问题或需要集成方面的帮助：**aoneahsan@gmail.com**。

> 智能体注意：浏览器加密需要**安全上下文**（HTTPS/localhost）才能使用 `crypto.subtle`；`getSync`/`setSync` 用于只支持异步的适配器，或用于加密/压缩的值时，会抛出错误，这时请使用异步 API。

## 最常用的 API {#most-used-api}

`get<T>` · `set<T>` · `remove` · `has` · `keys` · `clear` · `query<T>` · `subscribe` · `getSync`/`setSync`/… · `snapshot`/`restore` · `getTTL`/`extendTTL`/`persist` · `cleanupExpired` · `registerAdapter`。完整签名：[核心 API](./api/core/strata.md)。

## 另请参阅 {#see-also}

- [安装](./installation.md) · [快速入门](./quick-start.md) · [配置](./configuration.md)
- [Capacitor](./guides/platforms/capacitor.md) · [Firebase](./guides/platforms/firebase.md)
- [更新日志](./reference/changelog.md)
