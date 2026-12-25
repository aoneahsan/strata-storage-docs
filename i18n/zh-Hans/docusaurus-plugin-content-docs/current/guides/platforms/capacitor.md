---
title: "Capacitor 平台指南"
topics: [capacitor, ios, android]
description: "在 Capacitor 应用中使用 Strata Storage：从 strata-storage/capacitor 注册原生的 preferences、sqlite、secure 和 filesystem 适配器，然后测试它们。"
---

# Capacitor 平台指南

Strata Storage 的主入口提供网页适配器。原生的 `preferences`、`sqlite`、`secure` 和 `filesystem` 适配器需要通过 `strata-storage/capacitor` 主动启用。

Strata Storage 5.x 面向 Capacitor 9。原生插件需要 Android API 26 或更高版本，以及 iOS 16 或更高版本。

## 安装 {#installation}

```bash
yarn add strata-storage @capacitor/core
yarn cap sync
```

安装这个包之后，请构建并同步宿主应用的原生项目。原生插件只在 Capacitor iOS 或 Android 应用中运行。

## 基本设置 {#basic-setup}

```typescript
import { Capacitor } from '@capacitor/core';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: Capacitor.isNativePlatform()
    ? ['sqlite', 'preferences', 'memory']
    : ['indexedDB', 'localStorage', 'memory'],
});
await registerCapacitorAdapters(storage);

await storage.set('draft', { title: 'First draft' });
const draft = await storage.get<{ title: string }>('draft');
```

`defineStorage()` 注册网页适配器。在原生平台上，`registerCapacitorAdapters()` 会加上原生适配器并刷新实例；在浏览器中则直接返回，不注册它们。请在第一次原生操作之前调用。整个应用请使用一个准备好的实例，不要为每个界面创建一个。

## 平台检测 {#platform-detection}

```typescript
import { Capacitor } from '@capacitor/core';

const platform = Capacitor.getPlatform(); // 'web', 'ios' or 'android'
const native = Capacitor.isNativePlatform();
```

当某个值有特定的存储要求时，请明确选择适配器：

```typescript
await storage.set('theme', 'dark', { storage: 'preferences' });
await storage.set('session_token', token, { storage: 'secure', ttl: 3_600_000 });
```

`storage` 选项选择的是已注册的适配器。它不会让 `preferences` 在浏览器中可用。共用的代码请在 `defaultStorages` 列表中保留网页后备，并在真机上测试每条明确的原生路径。

## 原生适配器配置 {#native-adapter-configuration}

`StrataConfig.adapters.preferences` 和 `.secure` 接受布尔值。顶层的 `StorageOptions` 不提供生物识别提示、逐次调用的文件系统目录或 Android 偏好设置文件名。需要分开的 SQLite 数据库时，请创建不同的 `SqliteAdapter` 实例，把每个注册到各自的 `Strata` 实例，然后调用 `refreshAdapters()`；见 [SQLite 适配器参考](../../api/adapters/capacitor/sqlite.md)。

## 测试 {#testing}

请在 iOS 和 Android 上都按[真机验证指南](./device-verification.md)操作。浏览器测试只会用到网页适配器和插件的后备，不会检验原生持久性。修改原生代码之后，请先同步并重新构建宿主应用再测试。

## 另请参阅 {#see-also}

- [Android 指南](./android.md)
- [iOS 指南](./ios.md)
- [网页指南](./web.md)
- [多个存储的示例](../../examples/multi-storage.md)
