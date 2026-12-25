---
title: "从 store2 迁移到 Strata Storage"
sidebar_label: "从 store2 迁移"
description: "把 store2 的 store.get 和 store.set 换成 Strata Storage 的同步调用，对应 namespace，并在不碰 Strata 自己的键的情况下复制 localStorage 的值。"
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# 从 store2 迁移

store2 是同步的，Strata 的 `localStorage` 和 `sessionStorage` 调用也是，所以大部分工作只是改名。对于只用这两个存储区的网站，store2 是更小的包，迁移没有任何好处。只有当值还需要 IndexedDB、cookie、URL 或原生存储时，迁移才值得。

## 逐个调用改名 {#the-rename-call-by-call}

| store2 | Strata Storage |
|---|---|
| `store.set(key, value)` | `storage.setSync(key, value, { storage: 'localStorage' })` |
| `store.get(key)` | `storage.getSync(key, { storage: 'localStorage' })` |
| `store.remove(key)` | `storage.removeSync(key, { storage: 'localStorage' })` |
| `store.has(key)` | `storage.hasSync(key, { storage: 'localStorage' })` |
| `store.keys()` | `storage.keysSync(undefined, { storage: 'localStorage' })` |
| `store.session.set(key, value)` | `storage.setSync(key, value, { storage: 'sessionStorage' })` |
| `store.namespace('cart').set(key, value)` | `storage.setSync(key, value, { storage: 'localStorage', namespace: 'cart' })` |

同步调用不能加密或压缩。这些需要异步的 `set()` 和 `get()`。

## 复制已有的内容 {#copy-whats-there}

store2 在你的键下保存普通的 JSON 字符串。Strata 则在 `strata:` 前缀下写入自己的包装，所以复制期间两者可以共用 `localStorage`。`store.getAll()` 能看到存储区中的每个键，包括 Strata 的，所以请跳过那些。

```ts
import store from 'store2';
import { DEFAULT_WEB_KEY_PREFIX, defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['localStorage', 'memory'] });

export function moveFromStore2(): void {
  if (storage.getSync<boolean>('moved:store2')) return;
  for (const [key, value] of Object.entries(store.getAll())) {
    if (!key.startsWith(DEFAULT_WEB_KEY_PREFIX)) storage.setSync(key, value);
  }
  storage.setSync('moved:store2', true);
}
```

旧键会一直留在原处，直到你删除它们；其中有些可能属于其他代码，所以请按名称列出要删除的键。[键的归属](../configuration.md#key-ownership)说明了 Strata 会碰什么、不会碰什么。

如果你更想在同一步中移动一个原始值并删除原来的条目，可以用 `storage.importRawSync('theme', 'theme', { storage: 'localStorage' })`，但它会保留原始字符串，所以你要对取回的内容调用 `JSON.parse`。

## store2 自己的说明 {#store2s-own-description}

根据 2026 年 12 月 24 日阅读的 store2 README 和 npm 条目：localStorage、sessionStorage，没有运行时依赖。main 分支上的 README 现在还介绍了 3.0.0 候选版本的 cookie 存储区和异步 IndexedDB 存储区；`npm install store2` 安装的 2.14.4 没有它们。它们没有提到 URL、原生存储，或网页和原生共用的单一 API，所以这里不显示那些行。没有提到不等于没有。[自己查看 store2](https://github.com/nbubna/store)，或打开[并排对比页面](https://stratastorage.aoneahsan.com/compare/store2)。

| 存储或能力 | store2 | Strata Storage |
|---|---|---|
| localStorage | 是（[来源](https://github.com/nbubna/store/blob/main/README.md)，2026 年 12 月 24 日） | 是 |
| IndexedDB | 部分支持。main 分支上的 README 介绍了异步 IndexedDB 存储区 `store2/indexeddb`，与 npm `next` 标签上的 3.0.0 候选版本一起提供；`latest` 版本 2.14.4 没有写明（[来源](https://github.com/nbubna/store/blob/main/README.md)，2026 年 12 月 24 日） | 是 |
| sessionStorage | 是（[来源](https://github.com/nbubna/store/blob/main/README.md)，2026 年 12 月 24 日） | 是 |
| Cookies | 部分支持。main 分支上的 README 介绍了两个 cookie 存储区 `store2/cookie` 和 `store2/cookies`，与 npm `next` 标签上的 3.0.0 候选版本一起提供；`latest` 版本 2.14.4 没有写明（[来源](https://github.com/nbubna/store/blob/main/README.md)，2026 年 12 月 24 日） | 是 |
| 没有运行时依赖 | 是（[来源](https://registry.npmjs.org/store2/latest)，2026 年 12 月 24 日） | 是 |

| 包的信息 | store2 | Strata Storage |
|---|---|---|
| 许可证 | MIT（[来源](https://registry.npmjs.org/store2/latest)） | MIT（[来源](https://registry.npmjs.org/strata-storage/latest)） |
| npm 版本 | 2.14.4 | 5.0.1 |
| 打包大小 | gzip 后 1,984 字节，压缩后 5,096 字节，版本 2.14.4，2026 年 12 月 24 日 | gzip 后 23,285 字节，压缩后 83,954 字节，版本 5.0.1，2026 年 12 月 25 日 |
| 每周下载量 | 2,905,942，2026 年 12 月 16 日至 2026 年 12 月 22 日（[来源](https://api.npmjs.org/downloads/point/last-week/store2)） | 220，2026 年 12 月 16 日至 2026 年 12 月 22 日（[来源](https://api.npmjs.org/downloads/point/last-week/strata-storage)） |

两个大小都由我们自己在 2026 年 12 月 24 日测量：esbuild 0.28.2，整个主入口，压缩，不含 peer 依赖，然后 gzip。
