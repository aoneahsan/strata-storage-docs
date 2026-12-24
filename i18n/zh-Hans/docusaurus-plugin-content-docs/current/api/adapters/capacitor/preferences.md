---
description: "用 Strata Storage 把小型应用设置保存在原生偏好设置中：iOS 上是 UserDefaults，Android 上是 SharedPreferences。包括设置、配置和设备检查。"
---

# Preferences 适配器

通过 Capacitor 把小型应用设置保存在 iOS 和 Android 的原生偏好设置中。

## 设置 {#setup}

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({ namespace: 'myapp' });
await registerCapacitorAdapters(storage);

await storage.set('theme', 'dark', { storage: 'preferences' });
const theme = await storage.get<string>('theme', { storage: 'preferences' });
```

在原生 Capacitor 应用中，请在第一次原生存储操作之前调用 `registerCapacitorAdapters`。在浏览器中，这个注册函数会直接返回，不注册任何原生适配器。

## 配置 {#configuration}

`StrataConfig.adapters.preferences` 接受布尔值。它不提供 App Group、键前缀或 iCloud 同步选项。要区分不同的逻辑键组，请使用实例的 `namespace`。

```typescript
const storage = defineStorage({
  namespace: 'settings',
  defaultStorages: ['preferences', 'memory'],
  adapters: { preferences: true },
});
await registerCapacitorAdapters(storage);
```

较大的记录请使用 [SQLite 适配器](./sqlite.md)或 [Filesystem 适配器](./filesystem.md)。敏感的值请使用 [Secure 适配器](./secure.md)。

## 验证 {#verification}

原生端的读取、写入、持久性和可用性，仍然需要在 iOS 和 Android 设备上检查。见[真机验证指南](../../../guides/platforms/device-verification.md)。
