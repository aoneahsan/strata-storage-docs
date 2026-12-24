---
title: "从 localForage 迁移到 Strata Storage"
sidebar_label: "从 localForage 迁移"
description: "把 localForage 的 getItem 和 setItem 换成 Strata Storage 调用，复制现有的 IndexedDB 值，并在清除旧存储之前检查它们。"
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# 从 localForage 迁移

localForage 和 Strata Storage 都在 IndexedDB 之上提供异步的键值调用。如果你的应用只在浏览器中运行，而你对 localForage 也满意，就没有理由迁移。当同一份代码还要在 Capacitor 下发布，或者你想用同样的调用访问 `sessionStorage`、cookies 或 URL 时，迁移才开始值得。

## localForage 调用的新名称 {#localforage-calls-renamed}

| localForage | Strata Storage |
|---|---|
| `localforage.setItem(key, value)` | `storage.set(key, value)` |
| `localforage.getItem(key)` | `storage.get(key)` |
| `localforage.removeItem(key)` | `storage.remove(key)` |
| `localforage.keys()` | `storage.keys()` |
| `localforage.clear()` | `storage.clear()` |
| `localforage.config({ driver })` | `defineStorage({ defaultStorages })` |

没有 `iterate()`：请循环调用 `keys()` 和 `get()`；如果要按值的某个字段过滤，请用 [`query()`](../guides/features/queries.md)。

## 带走现有的值 {#carry-existing-values-over}

两个库不共用数据库。Strata 的 IndexedDB 适配器会打开自己的数据库（除非配置了 `dbName`，否则名为 `StrataStorage`），所以现有的值必须复制一次。请在启动时、其他代码读取迁移后的键之前运行这段代码。

```ts
import localforage from 'localforage';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'localStorage', 'memory'] });

export async function moveFromLocalForage(): Promise<void> {
  if (await storage.get<boolean>('moved:localforage')) return;
  for (const key of await localforage.keys()) {
    await storage.set(key, await localforage.getItem(key));
  }
  await storage.set('moved:localforage', true);
}
```

标志最后才写入，所以如果标签页中途关闭，下次启动时会重新复制，而不会漏掉剩下的部分。

## 清除旧存储之前 {#before-you-clear-the-old-store}

用 `storage.get()` 读回几个真实的键。如果你存有 `Blob` 值，也读取其中一个：IndexedDB 能保存它，但回退到 `localStorage` 时不能。确认无误之后，在以后的版本中发布 `await localforage.clear()`，这样回滚时仍能找到数据。

加上原生存储是单独的一步：见 [Capacitor 设置](../migration.md#capacitor-setup)，并在[真机](../guides/platforms/device-verification.md)上检查读取。

## localForage 的页面写了什么 {#what-localforages-pages-say}

2026 年 12 月 24 日阅读了 localForage 的 README 和 npm 条目。两者都没有提到 sessionStorage、cookies、URL、iOS Keychain、Android 安全存储或原生偏好设置，所以省去了这些行；Strata 对每一项都有适配器。没有提到，并不能证明这个库做不到。请[自己查看 localForage](https://github.com/localForage/localForage) 确认，或在[并排对比页面](https://stratastorage.aoneahsan.com/compare/localforage)上比较。

| 存储或能力 | localForage | Strata Storage |
|---|---|---|
| localStorage | 是（[来源](https://github.com/localForage/localForage/blob/master/README.md)，2026 年 12 月 24 日） | 是 |
| IndexedDB | 是（[来源](https://github.com/localForage/localForage/blob/master/README.md)，2026 年 12 月 24 日） | 是 |
| 网页和原生存储共用一套 API | 否。README 说它是为在浏览器中运行而设计的，没有介绍任何原生存储（[来源](https://github.com/localForage/localForage/blob/master/README.md)，2026 年 12 月 24 日） | 是 |
| 没有运行时依赖 | 否。依赖 lie（[来源](https://registry.npmjs.org/localforage/latest)，2026 年 12 月 24 日） | 是 |

| 包的信息 | localForage | Strata Storage |
|---|---|---|
| 许可证 | Apache-2.0（[来源](https://registry.npmjs.org/localforage/latest)） | MIT（[来源](https://registry.npmjs.org/strata-storage/latest)） |
| npm 版本 | 1.10.0 | 5.0.0 |
| 打包大小 | gzip 后 9,904 字节，压缩后 30,559 字节，版本 1.10.0，2026 年 12 月 24 日 | gzip 后 23,101 字节，压缩后 83,615 字节，版本 5.0.0，2026 年 12 月 24 日 |
| 每周下载量 | 10,120,037，2026 年 12 月 16 日至 2026 年 12 月 22 日（[来源](https://api.npmjs.org/downloads/point/last-week/localforage)） | 220，2026 年 12 月 16 日至 2026 年 12 月 22 日（[来源](https://api.npmjs.org/downloads/point/last-week/strata-storage)） |

两个大小都由我们自己在 2026 年 12 月 24 日测量：esbuild 0.28.2，整个主入口，压缩，不含 peer 依赖，然后 gzip。
