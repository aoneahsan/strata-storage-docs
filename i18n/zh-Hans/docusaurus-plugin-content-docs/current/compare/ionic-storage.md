---
title: "从 @ionic/storage 迁移"
sidebar_label: "从 @ionic/storage 迁移"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "从 @ionic/storage 迁移到 Strata Storage：除 create() 外，调用一一对应；怎样复制现有的键，以及原生存储和加密有什么不同。"
---

# 从 @ionic/storage 迁移

`@ionic/storage` 建立在 localForage 之上，键值形式相同，所以调用一一对应。如果你在 Ionic 中使用它的 Angular 模块，并打算使用 Ionic Secure Storage，留下是合理的。如果你更希望由一个包提供加密和原生存储，不用另加驱动，那么 Strata 更合适。

## 一一对应，`create()` 除外 {#one-to-one-apart-from-create}

| @ionic/storage | Strata Storage |
|---|---|
| `await store.create()` | 不需要：实例在首次使用时启动 |
| `store.set(key, value)` | `storage.set(key, value)` |
| `store.get(key)` | `storage.get(key)` |
| `store.remove(key)` | `storage.remove(key)` |
| `store.keys()` | `storage.keys()` |
| `store.clear()` | `storage.clear()` |
| `store.forEach(fn)` | 循环使用 `keys()` 和 `get()` |
| `store.length()` | `(await storage.keys()).length` |
| `defineDriver(CordovaSQLiteDriver)` | `registerCapacitorAdapters(storage)` |

## 复制现有的键 {#copy-the-existing-keys}

```ts
import { Storage } from '@ionic/storage';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'localStorage', 'memory'] });

export async function moveFromIonicStorage(): Promise<void> {
  if (await storage.get<boolean>('moved:ionic-storage')) return;
  const old = new Storage();
  await old.create();
  for (const key of await old.keys()) {
    await storage.set(key, await old.get(key));
  }
  await storage.set('moved:ionic-storage', true);
}
```

如果你配置过自定义的 `name`、`storeName` 或 `driverOrder`，请把同样的选项传给 `new Storage()`，否则打开的是一个空存储，什么都复制不到。请在设备上的应用里运行，因为旧数据就在那里。

## 原生存储和加密 {#native-stores-and-encryption}

在原生构建中，请注册适配器，并在每次调用时选择 `sqlite`、`preferences` 或 `secure`（[Capacitor 设置](../migration.md#capacitor-setup)）。加密是包的一部分，默认关闭：在 `set()` 上使用 `{ encrypt: true }`，并在实例的 `encryption` 配置中提供密码（[加密指南](../guides/features/encryption.md)）。它的格式与 Ionic Secure Storage 不同，所以在那里加密的内容必须先通过该产品读出来。

## 来自 @ionic/storage 的 README {#read-from-ionicstorages-readme}

2026 年 12 月 24 日阅读。README 和 npm 条目介绍了 localStorage、IndexedDB、基于驱动的 API 和对 localforage 的依赖。它们没有提到 sessionStorage、cookies、URL、Keychain、Android 安全存储或原生偏好设置，所以省去了这些行。[自己查看 @ionic/storage](https://github.com/ionic-team/ionic-storage)，或在[并排对比页面](https://stratastorage.aoneahsan.com/compare/ionic-storage)上比较。

| 存储或能力 | @ionic/storage | Strata Storage |
|---|---|---|
| localStorage | 是（[来源](https://github.com/ionic-team/ionic-storage/blob/main/README.md)，2026 年 12 月 24 日） | 是 |
| IndexedDB | 是（[来源](https://github.com/ionic-team/ionic-storage/blob/main/README.md)，2026 年 12 月 24 日） | 是 |
| 网页和原生存储共用一套 API | 部分支持。一套带驱动顺序的 API；原生 SQLite 需要另外安装 Cordova 驱动或 Ionic Secure Storage（[来源](https://github.com/ionic-team/ionic-storage/blob/main/README.md)，2026 年 12 月 24 日） | 是 |
| 没有运行时依赖 | 否。依赖 localforage（[来源](https://registry.npmjs.org/@ionic/storage/latest)，2026 年 12 月 24 日） | 是 |

| 包的信息 | @ionic/storage | Strata Storage |
|---|---|---|
| 许可证 | MIT（[来源](https://registry.npmjs.org/@ionic/storage/latest)） | MIT（[来源](https://registry.npmjs.org/strata-storage/latest)） |
| npm 版本 | 4.0.0 | 5.0.1 |
| 打包大小 | gzip 后 10,394 字节，压缩后 31,983 字节，版本 4.0.0，2026 年 12 月 24 日 | gzip 后 23,285 字节，压缩后 83,954 字节，版本 5.0.1，2026 年 12 月 25 日 |
| 每周下载量 | 149,004，2026 年 12 月 16 日至 2026 年 12 月 22 日（[来源](https://api.npmjs.org/downloads/point/last-week/@ionic/storage)） | 220，2026 年 12 月 16 日至 2026 年 12 月 22 日（[来源](https://api.npmjs.org/downloads/point/last-week/strata-storage)） |

两个大小都由我们自己在 2026 年 12 月 24 日测量：esbuild 0.28.2，整个主入口，压缩，不含 peer 依赖，然后 gzip。
