---
title: "从 idb 迁移到 Strata Storage"
sidebar_label: "从 idb 迁移"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "什么时候用 Strata Storage 的键值调用取代 idb 的 Promise 版 IndexedDB：存储和键合为一个字符串、复制对象存储，以及你会失去什么。"
---

# 从 idb 迁移

idb 就是带 Promise 的 IndexedDB：对象存储、索引、游标和事务都由你掌握。Strata 把这些全部隐藏起来，所以如果你是有意使用它们，迁移就不合适。它适合这样的情况：你只调用 `get` 和 `put`，不想用 IndexedDB 的方式思考，或者还需要在别处使用这个值。

## 存储和键合为一个字符串 {#store-and-key-become-one-string}

| idb | Strata Storage |
|---|---|
| `db.put('drafts', value, key)` | `storage.set('drafts:' + key, value)` |
| `db.get('drafts', key)` | `storage.get('drafts:' + key)` |
| `db.delete('drafts', key)` | `storage.remove('drafts:' + key)` |
| `db.getAllKeys('drafts')` | `storage.keys(/^drafts:/)` |
| `db.getFromIndex(...)` | `storage.query({ field: value })`，不用索引的扫描 |
| `db.transaction(...)` | 没有对应写法：每次调用各自独立 |
| `openDB` 中的 `upgrade()` | 不需要：没有需要管理版本的模式 |

如果两次写入必须同时成功或同时失败，请让这些数据继续使用 idb。键上加前缀，是因为 Strata 每个适配器只有一个键空间，而不是多个命名的对象存储；另一种分隔方法是 [`namespace`](../configuration.md)。

## 复制一个对象存储 {#copy-one-object-store}

```ts
import { openDB } from 'idb';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'memory'] });

export async function moveDrafts(): Promise<void> {
  if (await storage.get<boolean>('moved:idb-drafts')) return;
  const db = await openDB('app');
  for (const key of await db.getAllKeys('drafts')) {
    await storage.set(`drafts:${String(key)}`, await db.get('drafts', key));
  }
  db.close();
  await storage.set('moved:idb-drafts', true);
}
```

调用 `openDB` 时不写版本，会按现状打开数据库，不运行任何升级。Strata 自己的数据库用的是另一个名称，所以你的数据库会保持原样，直到真实的键都能正确读回之后，你在以后的版本中用 idb 的 `deleteDB` 删除它。

## idb 的文档写了什么 {#what-idb-documents}

我们在 2026 年 12 月 24 日阅读了 idb 的 README 和 npm 条目。它们介绍了 IndexedDB 和没有运行时依赖，仅此而已。其他网页存储、URL、原生存储，以及网页和原生共用的 API 都没有提到，所以表中没有这些行。[自己查看 idb](https://github.com/jakearchibald/idb)，或在[并排对比页面](https://stratastorage.aoneahsan.com/compare/idb)上比较。

| 存储或能力 | idb | Strata Storage |
|---|---|---|
| IndexedDB | 是（[来源](https://github.com/jakearchibald/idb/blob/main/README.md)，2026 年 12 月 24 日） | 是 |
| 没有运行时依赖 | 是（[来源](https://registry.npmjs.org/idb/latest)，2026 年 12 月 24 日） | 是 |

| 包的信息 | idb | Strata Storage |
|---|---|---|
| 许可证 | ISC（[来源](https://registry.npmjs.org/idb/latest)） | MIT（[来源](https://registry.npmjs.org/strata-storage/latest)） |
| npm 版本 | 8.0.4 | 5.0.0 |
| 打包大小 | gzip 后 1,488 字节，压缩后 3,599 字节，版本 8.0.4，2026 年 12 月 24 日 | gzip 后 23,101 字节，压缩后 83,615 字节，版本 5.0.0，2026 年 12 月 24 日 |
| 每周下载量 | 40,982,312，2026 年 12 月 16 日至 2026 年 12 月 22 日（[来源](https://api.npmjs.org/downloads/point/last-week/idb)） | 220，2026 年 12 月 16 日至 2026 年 12 月 22 日（[来源](https://api.npmjs.org/downloads/point/last-week/strata-storage)） |

两个大小都由我们自己在 2026 年 12 月 24 日测量：esbuild 0.28.2，整个主入口，压缩，不含 peer 依赖，然后 gzip。
