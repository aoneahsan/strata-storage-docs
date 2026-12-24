---
title: "从 idb-keyval 迁移到 Strata Storage"
sidebar_label: "从 idb-keyval 迁移"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "从 idb-keyval 迁移到 Strata Storage：同样的 get、set 和 del 操作，怎样带走现有条目，以及为过期时间和加密要增加多少体积。"
---

# 从 idb-keyval 迁移

idb-keyval 的大小只是 Strata Storage 的一小部分（数字见下文）。如果你只需要 IndexedDB 键值存储，请继续用它。值得迁移的理由，是你原本要自己围绕它编写的过期时间、加密或跨标签页同步，或者值还必须进入原生存储。

## 同样的操作，多一个选项 {#same-verbs-one-extra-option}

| idb-keyval | Strata Storage |
|---|---|
| `set(key, value)` | `storage.set(key, value, { storage: 'indexedDB' })` |
| `get(key)` | `storage.get(key, { storage: 'indexedDB' })` |
| `del(key)` | `storage.remove(key, { storage: 'indexedDB' })` |
| `keys()` | `storage.keys(undefined, { storage: 'indexedDB' })` |
| `clear()` | `storage.clear({ storage: 'indexedDB' })` |
| `createStore(db, store)` | `defineStorage({ adapters: { indexedDB: { dbName } } })` |

`defaultStorages: ['indexedDB']` 让你不必每次调用都写 `storage` 选项。`setMany`、`getMany` 和 `update` 没有直接对应的写法：请循环调用 `set()` 和 `get()`。

## 带走现有条目 {#carry-existing-entries-over}

idb-keyval 接受任何有效的 IndexedDB 键：除了字符串，还有数字、日期和数组。Strata 的键是字符串，所以请决定其他类型变成什么。这段代码保留字符串，并把数字转成字符串。

```ts
import { entries } from 'idb-keyval';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'memory'] });

export async function moveFromIdbKeyval(): Promise<void> {
  if (await storage.get<boolean>('moved:idb-keyval')) return;
  for (const [key, value] of await entries()) {
    if (typeof key === 'string' || typeof key === 'number') {
      await storage.set(String(key), value);
    }
  }
  await storage.set('moved:idb-keyval', true);
}
```

## 你要承担什么 {#what-you-take-on}

你是用 805 字节换一个更大的包；下表有两者的测量值。[TTL](../guides/features/ttl.md) 和[加密](../guides/features/encryption.md)等功能在你开启之前都是关闭的，所以普通的 `set()` 与以前表现一样。

读回真实的键之后，在以后的版本中用 idb-keyval 的 `clear()` 删除旧数据库。

## 按 README 的说法了解 idb-keyval {#idb-keyval-as-its-readme-puts-it}

2026 年 12 月 24 日核实。idb-keyval 的 README 介绍的是 IndexedDB，npm 条目没有列出依赖。那里没有提到 localStorage、sessionStorage、cookies、URL、任何原生存储，或网页和原生共用的单一 API，所以省去了这八行。请[自己查看 idb-keyval](https://github.com/jakearchibald/idb-keyval) 确认；[并排对比页面](https://stratastorage.aoneahsan.com/compare/idb-keyval)有两个库的完整内容。

| 存储或能力 | idb-keyval | Strata Storage |
|---|---|---|
| IndexedDB | 是（[来源](https://github.com/jakearchibald/idb-keyval/blob/main/README.md)，2026 年 12 月 24 日） | 是 |
| 没有运行时依赖 | 是（[来源](https://registry.npmjs.org/idb-keyval/latest)，2026 年 12 月 24 日） | 是 |

| 包的信息 | idb-keyval | Strata Storage |
|---|---|---|
| 许可证 | Apache-2.0（[来源](https://registry.npmjs.org/idb-keyval/latest)） | MIT（[来源](https://registry.npmjs.org/strata-storage/latest)） |
| npm 版本 | 6.3.0 | 5.0.0 |
| 打包大小 | gzip 后 830 字节，压缩后 2,085 字节，版本 6.3.0，2026 年 12 月 24 日 | gzip 后 23,101 字节，压缩后 83,615 字节，版本 5.0.0，2026 年 12 月 24 日 |
| 每周下载量 | 18,711,336，2026 年 12 月 16 日至 2026 年 12 月 22 日（[来源](https://api.npmjs.org/downloads/point/last-week/idb-keyval)） | 220，2026 年 12 月 16 日至 2026 年 12 月 22 日（[来源](https://api.npmjs.org/downloads/point/last-week/strata-storage)） |

两个大小都由我们自己在 2026 年 12 月 24 日测量：esbuild 0.28.2，整个主入口，压缩，不含 peer 依赖，然后 gzip。
