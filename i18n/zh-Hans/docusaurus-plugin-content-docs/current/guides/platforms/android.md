---
title: "Android 平台指南"
topics: [android, capacitor]
description: "Android 上的 Strata Storage：安装并设置 Capacitor 插件，在 preferences、secure、sqlite 和 filesystem 之间选择，并在设备上验证读取。"
---

# Android 平台指南

Strata Storage 的 Capacitor 插件在 Android 上提供 `preferences`（SharedPreferences）、`secure`（加密的偏好设置）、`sqlite` 和 `filesystem` 适配器。

## 安装 {#installation}

```bash
yarn add strata-storage
yarn cap sync android
```

Strata Storage 5.x 面向 Capacitor 9。它的 Android 库以 API 37 编译，需要 API 26 或更高版本。`secure` 适配器用 AES-256-GCM 和保存在 Android Keystore 中的密钥加密；4.x 写入的值会在第一次被读取时移到新文件。这个库会提供 R8 规则。目标 SDK 由宿主应用选择；发布之前请检查合并后的配置。

## 原生设置 {#native-setup}

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: ['sqlite', 'preferences', 'memory'],
});
await registerCapacitorAdapters(storage);

await storage.set('theme', 'dark', { storage: 'preferences' });
await storage.set('draft:1', { title: 'First draft' }, { storage: 'sqlite' });
await storage.set('token', token, { storage: 'secure' });
```

原生适配器需要正在运行的 Capacitor Android 应用。Filesystem 适配器使用应用的内部目录，所以这个 API 不需要宽泛的外部存储权限。不要为这些适配器操作添加 `MANAGE_EXTERNAL_STORAGE` 或旧的读写权限。

## 存储选择 {#storage-choices}

| 适配器 | 用途 | 限制 |
|---|---|---|
| `preferences` | 小型应用设置 | 不加密 |
| `secure` | 敏感的键值数据 | `StorageOptions` 没有生物识别提示选项 |
| `sqlite` | 较大的结构化键值数据 | 顶层的 `Strata` 没有原子的 `transaction()` API |
| `filesystem` | 每个键一个保存为文件的 JSON 值 | 没有逐次调用指定目录的选项 |

`adapters.preferences` 和 `adapters.secure` 配置字段是布尔值。`directory`、`allowBackup`、`keyAlias` 和 `userAuthenticationRequired` 这类逐次调用的选项，不在公开的 TypeScript API 中。Android 备份策略请在宿主应用的原生配置中处理，而不是通过 Strata 的 `set()` 选项。

## 验证 {#verification}

同步这个包之后，请运行[原生设备测试矩阵](./device-verification.md)。在真机或模拟器上检查读写、强制停止后的持久性、SQLite 隔离和基于文件的操作。网页浏览器不会用到原生桥接。

## 另请参阅 {#see-also}

- [Capacitor 指南](./capacitor.md)
- [SQLite 适配器](../../api/adapters/capacitor/sqlite.md)
- [Secure 适配器](../../api/adapters/capacitor/secure.md)
