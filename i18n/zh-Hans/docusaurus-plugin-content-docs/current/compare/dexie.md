---
title: "从 Dexie.js 迁移到 Strata Storage"
sidebar_label: "从 Dexie.js 迁移"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "什么时候可以把 Dexie.js 数据库变成 Strata Storage 的键值数据：表调用怎样对应到键、复制一张表并读回来，以及什么时候该继续用 Dexie。"
---

# 从 Dexie.js 迁移

Dexie.js 是数据库：有带版本的模式、索引、批量写入和实时查询。Strata Storage 是键值层。如果你的查询依赖索引，或者表中有成千上万行，请继续用 Dexie：`storage.query()` 会读取并解码存储中的每个键，而不使用索引。这篇指南适合较小的情况：Dexie 最后只存了设置、草稿和缓存，而你还需要原生存储。

## 从表调用到键 {#from-table-calls-to-keys}

| Dexie.js | Strata Storage |
|---|---|
| `db.table('drafts').put(row)` | `storage.set('draft:' + row.id, row)` |
| `db.table('drafts').get(id)` | `storage.get('draft:' + id)` |
| `db.table('drafts').delete(id)` | `storage.remove('draft:' + id)` |
| `db.table('drafts').where(...)` | `storage.query({ type: 'draft', ... })` |
| `liveQuery(...)` | `storage.subscribe(callback)` |
| `db.version(n).stores(...)` | 没有对应写法：没有模式 |

查询匹配的是你所存的值的字段，不是键或标签，所以在每个值里放一个 `type` 字段，就能选出某一类记录（[查询指南](../guides/features/queries.md)）。

## 复制一张表 {#copy-one-table}

```ts
import Dexie from 'dexie';
import { defineStorage } from 'strata-storage';

interface Draft {
  id: number;
  title: string;
  updatedAt: number;
}

const db = new Dexie('app');
db.version(1).stores({ drafts: 'id,updatedAt' });

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'memory'] });

export async function moveDrafts(): Promise<void> {
  if (await storage.get<boolean>('moved:dexie-drafts')) return;
  const rows = await db.table<Draft, number>('drafts').toArray();
  for (const row of rows) {
    await storage.set(`draft:${row.id}`, { ...row, type: 'draft' }, { tags: ['drafts'] });
  }
  await storage.set('moved:dexie-drafts', true);
}
```

## 读回数据 {#reading-it-back}

```ts
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ defaultStorages: ['indexedDB', 'memory'] });
const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

const recent = await storage.query<{ title: string }>({ type: 'draft', updatedAt: { $gt: weekAgo } });
console.log(recent.map(({ key, value }) => `${key}: ${value.title}`));

await storage.clear({ tags: ['drafts'] });
```

结果不会按索引排序，请自己排序。删除 Dexie 代码之前，请用接近实际的数据量为一次查询计时。

## Dexie.js 自己的页面怎么说 {#dexiejs-from-its-own-pages}

截至 2026 年 12 月 24 日，Dexie 的 README 和 npm 条目确认它使用 IndexedDB，并且没有运行时依赖。它们没有提到 localStorage、sessionStorage、cookies、URL、Keychain、Android 安全存储、原生偏好设置，或网页和原生存储共用的单一 API，所以没有列出这些行。页面没有提到某项功能，不等于这个库没有它：[自己查看 Dexie.js](https://dexie.org)，或打开[并排对比页面](https://stratastorage.aoneahsan.com/compare/dexie)。

| 存储或能力 | Dexie.js | Strata Storage |
|---|---|---|
| IndexedDB | 是（[来源](https://github.com/dexie/Dexie.js/blob/master/README.md)，2026 年 12 月 24 日） | 是 |
| 没有运行时依赖 | 是（[来源](https://registry.npmjs.org/dexie/latest)，2026 年 12 月 24 日） | 是 |

| 包的信息 | Dexie.js | Strata Storage |
|---|---|---|
| 许可证 | Apache-2.0（[来源](https://registry.npmjs.org/dexie/latest)） | MIT（[来源](https://registry.npmjs.org/strata-storage/latest)） |
| npm 版本 | 4.4.7 | 5.0.0 |
| 打包大小 | gzip 后 32,804 字节，压缩后 100,611 字节，版本 4.4.7，2026 年 12 月 24 日 | gzip 后 23,101 字节，压缩后 83,615 字节，版本 5.0.0，2026 年 12 月 24 日 |
| 每周下载量 | 3,783,372，2026 年 12 月 16 日至 2026 年 12 月 22 日（[来源](https://api.npmjs.org/downloads/point/last-week/dexie)） | 220，2026 年 12 月 16 日至 2026 年 12 月 22 日（[来源](https://api.npmjs.org/downloads/point/last-week/strata-storage)） |

两个大小都由我们自己在 2026 年 12 月 24 日测量：esbuild 0.28.2，整个主入口，压缩，不含 peer 依赖，然后 gzip。
