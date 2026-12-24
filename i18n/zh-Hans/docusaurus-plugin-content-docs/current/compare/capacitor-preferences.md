---
title: "从 @capacitor/preferences 迁移"
sidebar_label: "从 @capacitor/preferences 迁移"
description: "把 Capacitor Preferences 调用换成 Strata Storage 的 preferences 适配器，不再手动转成字符串，并在设备上复制现有的键。"
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# 从 @capacitor/preferences 迁移

`@capacitor/preferences` 把字符串值保存在 UserDefaults、SharedPreferences 中，在网页上则保存在 `localStorage` 中。如果只有几项字符串设置，它是最简单的选择，而且由 Capacitor 团队维护。当偏好设置成为多个存储之一，或者你已经写了太多次 `JSON.stringify`，就值得换了。

## 不用 `{ key }` 包装的偏好设置调用 {#preferences-calls-without-the--key--wrapper}

| @capacitor/preferences | Strata Storage |
|---|---|
| `Preferences.set({ key, value })` | `storage.set(key, value, { storage: 'preferences' })` |
| `Preferences.get({ key })` 返回 `{ value }` | `storage.get(key, { storage: 'preferences' })` 直接返回值 |
| `Preferences.remove({ key })` | `storage.remove(key, { storage: 'preferences' })` |
| `Preferences.keys()` 返回 `{ keys }` | `storage.keys(undefined, { storage: 'preferences' })` 直接返回数组 |
| `Preferences.clear()` | `storage.clear({ storage: 'preferences' })` |

值不必是字符串。存进去的是对象，取出来的也是对象。

## 设置和复制 {#setup-and-copy}

原生适配器在运行时注册，而且安装包之后需要运行 `npx cap sync`。不运行的话，原生模块永远不会进入你的 iOS 和 Android 项目。

```ts
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const target = Capacitor.isNativePlatform() ? 'preferences' : 'localStorage';

export const storage = defineStorage({ defaultStorages: [target, 'memory'] });

export async function moveFromPreferences(): Promise<void> {
  await registerCapacitorAdapters(storage);
  if (await storage.get<boolean>('moved:preferences')) return;
  const { keys } = await Preferences.keys();
  for (const key of keys) {
    const { value } = await Preferences.get({ key });
    if (value !== null) await storage.set(key, value);
  }
  await storage.set('moved:preferences', true);
}
```

这段代码把每个值按原来的字符串复制。如果你存的是 JSON，请先对它调用 `JSON.parse`，免得把转成字符串的做法带过来。

即使新旧键最后都在 UserDefaults 或 SharedPreferences 中，也不要假定它们是同一个条目。先复制，再读回来。

## 在设备上检查 {#check-it-on-a-device}

在浏览器中运行只会用到 `localStorage`，不会经过原生路径。安装一个带有旧数据的构建，更新到新的构建，然后在 iOS 和 Android 上各读取一个迁移后的键（[真机验证](../guides/platforms/device-verification.md)）。在以后的版本中再移除插件。

## Capacitor 文档写了什么 {#what-the-capacitor-docs-say}

2026 年 12 月 24 日查看了 Capacitor 文档页面和 npm 登记信息。它们没有提到 IndexedDB、sessionStorage、cookies、URL、iOS Keychain 或 Android 安全存储，所以省去了这些行。[自己查看 @capacitor/preferences](https://capacitorjs.com/docs/apis/preferences)，或看[并排对比页面](https://stratastorage.aoneahsan.com/compare/capacitor-preferences)。

| 存储或能力 | @capacitor/preferences | Strata Storage |
|---|---|---|
| localStorage | 部分支持。作为 PWA 运行时用作后备，不能直接选择（[来源](https://capacitorjs.com/docs/apis/preferences)，2026 年 12 月 24 日） | 是 |
| 原生偏好设置（UserDefaults / SharedPreferences） | 是（[来源](https://capacitorjs.com/docs/apis/preferences)，2026 年 12 月 24 日） | 是 |
| 网页和原生存储共用一套 API | 部分支持。每个平台一个存储、共用一套 API，只支持字符串值；页面说明它不适合用作本地数据库（[来源](https://capacitorjs.com/docs/apis/preferences)，2026 年 12 月 24 日） | 是 |
| 没有运行时依赖 | 是。@capacitor/core 是 peer 依赖（[来源](https://registry.npmjs.org/@capacitor/preferences/latest)，2026 年 12 月 24 日） | 是 |

| 包的信息 | @capacitor/preferences | Strata Storage |
|---|---|---|
| 许可证 | MIT（[来源](https://registry.npmjs.org/@capacitor/preferences/latest)） | MIT（[来源](https://registry.npmjs.org/strata-storage/latest)） |
| npm 版本 | 9.0.3 | 5.0.0 |
| 打包大小 | gzip 后 807 字节，压缩后 1,641 字节，版本 9.0.3，2026 年 12 月 24 日。只计 JavaScript 部分，不包括原生代码 | gzip 后 23,101 字节，压缩后 83,615 字节，版本 5.0.0，2026 年 12 月 24 日 |
| 每周下载量 | 1,887,294，2026 年 12 月 16 日至 2026 年 12 月 22 日（[来源](https://api.npmjs.org/downloads/point/last-week/@capacitor/preferences)） | 220，2026 年 12 月 16 日至 2026 年 12 月 22 日（[来源](https://api.npmjs.org/downloads/point/last-week/strata-storage)） |

两个大小都由我们自己在 2026 年 12 月 24 日测量：esbuild 0.28.2，整个主入口，压缩，不含 peer 依赖，然后 gzip。
