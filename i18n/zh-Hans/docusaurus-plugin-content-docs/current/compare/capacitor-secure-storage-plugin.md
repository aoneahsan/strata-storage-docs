---
title: "从 capacitor-secure-storage-plugin 迁移"
sidebar_label: "从 capacitor-secure-storage-plugin 迁移"
description: "把 SecureStoragePlugin 调用换成 Strata Storage 的 secure 适配器，在设备上复制机密数据，并了解该适配器的限制。"
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# 从 capacitor-secure-storage-plugin 迁移

这个插件只做一件事：把字符串机密存进 Keychain 和由 Keystore 支持的偏好设置。如果你的应用只存这些，请继续用它。当安全存储与其他存储并存，而你希望它们都用同一种调用方式时，再考虑更换。

## 去掉 `{ value }` 包装 {#unwrapping--value-}

| capacitor-secure-storage-plugin | Strata Storage |
|---|---|
| `SecureStoragePlugin.set({ key, value })` | `storage.set(key, value, { storage: 'secure' })` |
| `SecureStoragePlugin.get({ key })` 返回 `{ value }` | `storage.get(key, { storage: 'secure' })` 直接返回值 |
| `SecureStoragePlugin.remove({ key })` | `storage.remove(key, { storage: 'secure' })` |
| `SecureStoragePlugin.keys()` 返回 `{ value }` | `storage.keys(undefined, { storage: 'secure' })` 直接返回数组 |
| `SecureStoragePlugin.clear()` | `storage.clear({ storage: 'secure' })` |

在这里，对不存在的键调用 `get()` 会返回 `null`。如果你的代码靠捕获插件的拒绝来判断键不存在，请修改这个检查。

## 在设备上复制 {#copy-on-the-device}

```ts
import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

export const storage = defineStorage();

export async function moveSecrets(): Promise<void> {
  await registerCapacitorAdapters(storage);
  if (await storage.get<boolean>('moved:secure-plugin', { storage: 'secure' })) return;
  const { value: keys } = await SecureStoragePlugin.keys();
  for (const key of keys) {
    const { value } = await SecureStoragePlugin.get({ key });
    await storage.set(key, value, { storage: 'secure' });
  }
  await storage.set('moved:secure-plugin', true, { storage: 'secure' });
}
```

测试复制时，不要把这些值写进日志。安装后请运行 `npx cap sync`，否则原生模块永远不会进入你的项目。

## 先了解这些限制 {#limits-to-read-first}

`secure` 适配器不提供 Keychain 可访问性、生物识别要求或认证提示（[secure 适配器](../api/adapters/capacitor/secure.md)）。它也只支持原生端。在浏览器中运行不会用到它，所以请在[每台设备](../guides/platforms/device-verification.md)上检查读取，之后在以后的版本中才用 `SecureStoragePlugin.clear()` 删除插件的条目。

## 按 README 了解这个插件 {#the-plugin-per-its-readme}

根据 2026 年 12 月 24 日的 README 和 npm 条目。有五行写着“我们查看的页面没有说明”：插件的页面没有提到它们，并不能说明它做得到还是做不到。[自己查看 capacitor-secure-storage-plugin](https://github.com/martinkasa/capacitor-secure-storage-plugin)，或打开[并排对比页面](https://stratastorage.aoneahsan.com/compare/capacitor-secure-storage-plugin)。

| 存储或能力 | capacitor-secure-storage-plugin | Strata Storage |
|---|---|---|
| localStorage | 部分支持。在网页上，值以 base64 编码存入 localStorage；README 说浏览器没有安全存储（[来源](https://github.com/martinkasa/capacitor-secure-storage-plugin/blob/master/README.md)，2026 年 12 月 24 日） | 是 |
| IndexedDB | 我们查看的页面没有说明 | 是 |
| sessionStorage | 我们查看的页面没有说明 | 是 |
| Cookies | 我们查看的页面没有说明 | 是 |
| 把 URL 参数用作存储 | 我们查看的页面没有说明 | 是 |
| iOS Keychain | 是（[来源](https://github.com/martinkasa/capacitor-secure-storage-plugin/blob/master/README.md)，2026 年 12 月 24 日） | 是 |
| Android 安全存储（由 Keystore 支持） | 是（[来源](https://github.com/martinkasa/capacitor-secure-storage-plugin/blob/master/README.md)，2026 年 12 月 24 日） | 是 |
| 原生偏好设置（UserDefaults / SharedPreferences） | 我们查看的页面没有说明 | 是 |
| 网页和原生存储共用一套 API | 部分支持。只有安全存储共用一套 API，只支持字符串值（[来源](https://github.com/martinkasa/capacitor-secure-storage-plugin/blob/master/README.md)，2026 年 12 月 24 日） | 是 |
| 没有运行时依赖 | 是。@capacitor/core 是 peer 依赖（[来源](https://registry.npmjs.org/capacitor-secure-storage-plugin/latest)，2026 年 12 月 24 日） | 是 |

| 包的信息 | capacitor-secure-storage-plugin | Strata Storage |
|---|---|---|
| 许可证 | MIT（[来源](https://registry.npmjs.org/capacitor-secure-storage-plugin/latest)） | MIT（[来源](https://registry.npmjs.org/strata-storage/latest)） |
| npm 版本 | 0.15.0 | 5.0.1 |
| 打包大小 | gzip 后 657 字节，压缩后 1,424 字节，版本 0.15.0，2026 年 12 月 24 日。只计 JavaScript 部分，不包括原生代码 | gzip 后 23,285 字节，压缩后 83,954 字节，版本 5.0.1，2026 年 12 月 25 日 |
| 每周下载量 | 360,708，2026 年 12 月 16 日至 2026 年 12 月 22 日（[来源](https://api.npmjs.org/downloads/point/last-week/capacitor-secure-storage-plugin)） | 220，2026 年 12 月 16 日至 2026 年 12 月 22 日（[来源](https://api.npmjs.org/downloads/point/last-week/strata-storage)） |

两个大小都由我们自己在 2026 年 12 月 24 日测量：esbuild 0.28.2，整个主入口，压缩，不含 peer 依赖，然后 gzip。
