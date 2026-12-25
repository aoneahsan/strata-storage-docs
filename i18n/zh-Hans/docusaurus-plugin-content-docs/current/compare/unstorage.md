---
title: "从 unstorage 迁移到 Strata Storage"
sidebar_label: "从 unstorage 迁移"
description: "在客户端代码中把 unstorage 的 getItem 和 setItem 换成 Strata Storage 调用，把驱动对应到适配器，以及什么时候服务器驱动意味着你应该留下。"
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# 从 unstorage 迁移

如果同一份代码在服务器或边缘运行环境中运行，或者你挂载了 Redis、S3 或 Cloudflare KV，请继续用 unstorage。Strata 没有服务器驱动，也不打算有。Strata 适合完全留在设备上的存储，例如你需要 Keychain、Android Keystore 加密、SQLite、cookies 或 URL 的时候。

## 名称大多相同 {#mostly-the-same-names}

| unstorage | Strata Storage |
|---|---|
| `store.setItem(key, value)` | `storage.set(key, value)` |
| `store.getItem(key)` | `storage.get(key)` |
| `store.hasItem(key)` | `storage.has(key)` |
| `store.removeItem(key)` | `storage.remove(key)` |
| `store.getKeys()` | `storage.keys()` |
| `store.clear()` | `storage.clear()` |
| `store.watch(callback)` | `storage.subscribe(callback)` |
| `driver: localStorageDriver()` | `{ storage: 'localStorage' }` |
| `driver: indexedDbDriver()` | `{ storage: 'indexedDB' }` |
| `store.mount('prefs', driver)` | 在需要的调用上写 `{ storage: 'preferences' }` |

不是把驱动挂载到某个路径，而是在调用时写明适配器，或用 `defaultStorages` 设置一次顺序。

## 在驱动之间复制 {#copying-across-drivers}

```ts
import { createStorage } from 'unstorage';
import localStorageDriver from 'unstorage/drivers/localstorage';
import { DEFAULT_WEB_KEY_PREFIX, defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['localStorage', 'memory'] });

export async function moveFromUnstorage(): Promise<void> {
  if (await storage.get<boolean>('moved:unstorage')) return;
  const old = createStorage({ driver: localStorageDriver({}) });
  for (const key of await old.getKeys()) {
    if (!key.startsWith(DEFAULT_WEB_KEY_PREFIX)) await storage.set(key, await old.getItem(key));
  }
  await storage.set('moved:unstorage', true);
}
```

当两个库共用 `localStorage` 时，前缀检查可以避免把 Strata 自己的条目也复制进来。unstorage 把分隔符统一成 `:`，所以写成 `a/b` 的键会变成 `a:b`。请更新所有手工拼接这些键的代码。

如果旧驱动用过 `base`，请设置同样的值，否则会列出你自己范围之外的键。删除之前，请先读回真实的键。

## 文档中的 unstorage 驱动 {#unstorages-drivers-as-documented}

我们在 2026 年 12 月 24 日阅读了驱动列表、指南和 npm 条目。有四行那些页面没有涉及，表中也这样写明；这是文档中的空白，不是评判。[自己查看 unstorage](https://unstorage.unjs.io)，或在[并排对比页面](https://stratastorage.aoneahsan.com/compare/unstorage)上看两者。

| 存储或能力 | unstorage | Strata Storage |
|---|---|---|
| localStorage | 是（[来源](https://unstorage.unjs.io/drivers)，2026 年 12 月 24 日） | 是 |
| IndexedDB | 是。通过 idb-keyval（[来源](https://unstorage.unjs.io/drivers)，2026 年 12 月 24 日） | 是 |
| sessionStorage | 是（[来源](https://unstorage.unjs.io/drivers)，2026 年 12 月 24 日） | 是 |
| Cookies | 我们查看的页面没有说明 | 是 |
| 把 URL 参数用作存储 | 我们查看的页面没有说明 | 是 |
| iOS Keychain | 我们查看的页面没有说明 | 是 |
| Android 安全存储（由 Keystore 支持） | 我们查看的页面没有说明 | 是 |
| 原生偏好设置（UserDefaults / SharedPreferences） | 是。需要另外安装 @capacitor/preferences（[来源](https://unstorage.unjs.io/drivers/capacitor-preferences)，2026 年 12 月 24 日） | 是 |
| 网页和原生存储共用一套 API | 是。多个驱动挂载在一个存储实例上；原生驱动只涵盖偏好设置（[来源](https://unstorage.unjs.io/guide)，2026 年 12 月 24 日） | 是 |
| 没有运行时依赖 | 是。没有 dependencies 字段；每个驱动的后端包由你安装（[来源](https://registry.npmjs.org/unstorage/latest)，2026 年 12 月 24 日） | 是 |

| 包的信息 | unstorage | Strata Storage |
|---|---|---|
| 许可证 | MIT（[来源](https://registry.npmjs.org/unstorage/latest)） | MIT（[来源](https://registry.npmjs.org/strata-storage/latest)） |
| npm 版本 | 2.0.0-beta.0。2026 年 12 月 24 日，npm 上的 latest 标签指向 2.0.0-beta.0 | 5.0.1 |
| 打包大小 | gzip 后 5,594 字节，压缩后 18,101 字节，版本 2.0.0-beta.0，2026 年 12 月 24 日 | gzip 后 23,285 字节，压缩后 83,954 字节，版本 5.0.1，2026 年 12 月 25 日 |
| 每周下载量 | 30,061,634，2026 年 12 月 16 日至 2026 年 12 月 22 日（[来源](https://api.npmjs.org/downloads/point/last-week/unstorage)） | 220，2026 年 12 月 16 日至 2026 年 12 月 22 日（[来源](https://api.npmjs.org/downloads/point/last-week/strata-storage)） |

两个大小都由我们自己在 2026 年 12 月 24 日测量：esbuild 0.28.2，整个主入口，压缩，不含 peer 依赖，然后 gzip。
