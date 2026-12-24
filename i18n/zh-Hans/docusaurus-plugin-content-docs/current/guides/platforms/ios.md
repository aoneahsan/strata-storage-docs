---
title: "iOS 平台指南"
topics: [ios, capacitor]
description: "iOS 上的 Strata Storage：安装并设置 Capacitor 插件，在 UserDefaults、Keychain、SQLite 和文件之间选择，并在真机上验证读取。"
---

# iOS 平台指南

Strata Storage 的 Capacitor 插件在 iOS 上提供 `preferences`（UserDefaults）、`secure`（Keychain）、`sqlite` 和 `filesystem` 适配器。

Strata Storage 5.x 面向 Capacitor 9 和 iOS 16 或更高版本。

## 安装 {#installation}

```bash
yarn add strata-storage
yarn cap sync ios
```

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
await storage.set('session_token', token, {
  storage: 'secure',
  ttl: 3_600_000,
});
```

这个辅助函数只在 Capacitor 应用中注册原生适配器。请在整个应用中使用准备好的 `storage` 实例。

## 存储选择 {#storage-choices}

| 适配器 | 用途 | 限制 |
|---|---|---|
| `preferences` | 小型应用设置 | 不加密；`StrataConfig` 中没有 iCloud 同步选项 |
| `secure` | 敏感的键值数据 | `StorageOptions` 中没有生物识别提示或 Keychain 可访问性选项 |
| `sqlite` | 较大的结构化键值数据 | 顶层的 `Strata` 没有原子的 `transaction()` API |
| `filesystem` | 保存为文件的 JSON 值 | 目录由原生适配器固定 |

Capacitor 插件的定义中包含更底层的 Keychain 和 UserDefaults 方法，但 `Strata` 适配器的选项不提供 App Groups、生物识别要求、iCloud 同步或逐次调用指定目录。如果应用需要其中某种行为，请使用另外验证过的原生集成。

## 验证 {#verification}

请在模拟器或真机上运行[原生设备测试矩阵](./device-verification.md)。强制退出并重新打开应用后检查值，再确认每个适配器使用的原生存储路径。浏览器测试无法证明 Keychain、UserDefaults、SQLite 或文件系统的持久性。

## 另请参阅 {#see-also}

- [Capacitor 指南](./capacitor.md)
- [SQLite 适配器](../../api/adapters/capacitor/sqlite.md)
- [Secure 适配器](../../api/adapters/capacitor/secure.md)
