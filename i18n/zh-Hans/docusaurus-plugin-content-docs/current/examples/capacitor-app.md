---
description: "用于 Capacitor 应用的 Strata Storage 实例：注册原生适配器，按平台选择存储，保留应用状态，并在 iOS 或 Android 手机上测试。"
---

# Capacitor 应用示例

Capacitor 应用注册原生适配器之后，可以在网页、iOS 和 Android 上使用同样的 `set()` 和 `get()` 调用。浏览器构建只会用到网页适配器；原生持久化需要在设备上测试。

## Capacitor 基本设置 {#basic-capacitor-setup}

```typescript
import { Capacitor } from '@capacitor/core';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const native = Capacitor.isNativePlatform();
const storage = defineStorage({
  namespace: 'my-app',
  defaultStorages: native
    ? ['sqlite', 'preferences', 'memory']
    : ['indexedDB', 'localStorage', 'memory'],
});
if (native) await registerCapacitorAdapters(storage);

await storage.set('draft', { title: 'First pass' });
const draft = await storage.get<{ title: string }>('draft');
```

在应用的启动流程中创建一次这个实例，并在各个界面之间共享。请在第一次原生存储操作之前调用 `registerCapacitorAdapters()`。

## 按平台存储 {#platform-specific-storage}

```typescript
if (native) {
  await storage.set('theme', 'dark', { storage: 'preferences' });
  await storage.set('offline-draft', draft, { storage: 'sqlite' });
  await storage.set('device-credential', credential, { storage: 'secure' });
} else {
  await storage.set('theme', 'dark', { storage: 'localStorage' });
  await storage.set('offline-draft', draft, { storage: 'indexedDB' });
}
```

明确指定的原生存储类型，在普通浏览器中不可用。共用的代码请选择一个浏览器后备；在两种设备上都检查原生存储是否可用，以及写入后能否读回。

## 生物识别 {#biometric-authentication}

Strata 的 `secure` 适配器不提供生物识别提示，也没有 `biometricOnly` 选项。如果宿主应用需要生物识别检查，必须自己选择并验证另外的认证机制。那项检查并不保证通过 Strata 写入的值，以后读取时仍受生物识别保护。

## 保留应用状态 {#app-state-persistence}

```typescript
import { App } from '@capacitor/app';

const listener = await App.addListener('appStateChange', async ({ isActive }) => {
  if (!isActive) {
    await storage.set('lastPauseAt', Date.now(), {
      storage: native ? 'preferences' : 'localStorage',
    });
  }
});

// Remove the listener when the app shell is disposed.
await listener.remove();
```

请按[真机验证指南](../guides/platforms/device-verification.md)测试重启后的持久性和每个适配器。当数据必须持久保存时，应用状态事件不能代替等待写入完成。

## 另请参阅 {#see-also}

- [Capacitor 平台指南](../guides/platforms/capacitor.md)
- [原生适配器参考](../api/adapters/README.md)
