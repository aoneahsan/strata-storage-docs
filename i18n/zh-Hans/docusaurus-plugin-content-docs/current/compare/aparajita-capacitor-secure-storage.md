---
title: "从 @aparajita/capacitor-secure-storage 迁移"
sidebar_label: "从 @aparajita/capacitor-secure-storage 迁移"
description: "把 SecureStorage 调用换成 Strata Storage 的 secure 适配器，复制 JSON 值，以及什么时候 iCloud Keychain 同步意味着你应该留下。"
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# 从 @aparajita/capacitor-secure-storage 迁移

如果你使用 iCloud Keychain 同步或逐个条目的 keychain 访问设置，请留下。Strata 的 `secure` 适配器两者都不提供，复制数据也带不过来。如果不需要这些，而安全存储只是应用写入的多个存储之一，迁移就有意义。

## 写明存储名称的安全调用 {#secure-calls-with-the-store-named}

| @aparajita/capacitor-secure-storage | Strata Storage |
|---|---|
| `SecureStorage.set(key, data)` | `storage.set(key, data, { storage: 'secure' })` |
| `SecureStorage.get(key)` | `storage.get(key, { storage: 'secure' })` |
| `SecureStorage.remove(key)` | `storage.remove(key, { storage: 'secure' })` |
| `SecureStorage.keys()` | `storage.keys(undefined, { storage: 'secure' })` |
| `SecureStorage.clear()` | `storage.clear({ storage: 'secure' })` |
| `SecureStorage.setKeyPrefix(prefix)` | 每次调用时传 `{ namespace }` |

两者都接受 JSON 形式的数据，所以值不需要改变形状。

## 在设备上复制 {#copy-on-the-device}

```ts
import { SecureStorage } from '@aparajita/capacitor-secure-storage';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

export const storage = defineStorage();

export async function moveSecrets(): Promise<void> {
  await registerCapacitorAdapters(storage);
  if (await storage.get<boolean>('moved:aparajita', { storage: 'secure' })) return;
  for (const key of await SecureStorage.keys()) {
    const value = await SecureStorage.get(key);
    if (value !== null) await storage.set(key, value, { storage: 'secure' });
  }
  await storage.set('moved:aparajita', true, { storage: 'secure' });
}
```

如果你在旧插件上设置过键前缀或同步选项，请在运行之前设置同样的值：`keys()` 只列出当前前缀下的键。

## 在网页上 {#on-the-web}

这个插件的 README 说不要在生产环境的网页上使用它。在 Strata 中，`secure` 适配器也只支持原生端。对于网页版本，请选择一种浏览器存储并开启[加密](../guides/features/encryption.md)。加密需要从某处获得密码，而打包文件中自带的密码什么都保护不了，所以这是你必须自己作出的设计决定。

在以后的版本中清除旧条目之前，请先在[每台设备](../guides/platforms/device-verification.md)上检查迁移后的值。

## README 和 npm 条目写了什么 {#what-the-readme-and-npm-entry-say}

2026 年 12 月 24 日对照该插件的 README 和 npm 条目核实。如果某一行写着“我们查看的页面没有说明”，表示那些页面没有提到是或否。[自己查看 @aparajita/capacitor-secure-storage](https://github.com/aparajita/capacitor-secure-storage)，或看[并排对比页面](https://stratastorage.aoneahsan.com/compare/aparajita-capacitor-secure-storage)。

| 存储或能力 | @aparajita/capacitor-secure-storage | Strata Storage |
|---|---|---|
| localStorage | 部分支持。在网页上，数据以未加密的形式存在 localStorage 中，仅供调试；README 说不要在生产环境的网页上使用（[来源](https://github.com/aparajita/capacitor-secure-storage/blob/main/README.md)，2026 年 12 月 24 日） | 是 |
| IndexedDB | 我们查看的页面没有说明 | 是 |
| sessionStorage | 我们查看的页面没有说明 | 是 |
| Cookies | 我们查看的页面没有说明 | 是 |
| 把 URL 参数用作存储 | 我们查看的页面没有说明 | 是 |
| iOS Keychain | 是（[来源](https://github.com/aparajita/capacitor-secure-storage/blob/main/README.md)，2026 年 12 月 24 日） | 是 |
| Android 安全存储（由 Keystore 支持） | 是（[来源](https://github.com/aparajita/capacitor-secure-storage/blob/main/README.md)，2026 年 12 月 24 日） | 是 |
| 原生偏好设置（UserDefaults / SharedPreferences） | 我们查看的页面没有说明 | 是 |
| 网页和原生存储共用一套 API | 部分支持。只有安全存储共用一套 API（[来源](https://github.com/aparajita/capacitor-secure-storage/blob/main/README.md)，2026 年 12 月 24 日） | 是 |
| 没有运行时依赖 | 是。从 9.0.0 起，@capacitor/core 是 peer 依赖（[来源](https://registry.npmjs.org/@aparajita/capacitor-secure-storage/latest)，2026 年 12 月 24 日） | 是 |

| 包的信息 | @aparajita/capacitor-secure-storage | Strata Storage |
|---|---|---|
| 许可证 | MIT（[来源](https://registry.npmjs.org/@aparajita/capacitor-secure-storage/latest)） | MIT（[来源](https://registry.npmjs.org/strata-storage/latest)） |
| npm 版本 | 9.0.0 | 5.0.0 |
| 打包大小 | gzip 后 1,684 字节，压缩后 5,023 字节，版本 9.0.0，2026 年 12 月 24 日。只计 JavaScript 部分，不包括原生代码 | gzip 后 23,101 字节，压缩后 83,615 字节，版本 5.0.0，2026 年 12 月 24 日 |
| 每周下载量 | 677,217，2026 年 12 月 16 日至 2026 年 12 月 22 日（[来源](https://api.npmjs.org/downloads/point/last-week/@aparajita/capacitor-secure-storage)） | 220，2026 年 12 月 16 日至 2026 年 12 月 22 日（[来源](https://api.npmjs.org/downloads/point/last-week/strata-storage)） |

两个大小都由我们自己在 2026 年 12 月 24 日测量：esbuild 0.28.2，整个主入口，压缩，不含 peer 依赖，然后 gzip。
