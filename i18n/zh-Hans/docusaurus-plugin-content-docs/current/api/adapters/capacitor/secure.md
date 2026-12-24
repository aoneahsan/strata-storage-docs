---
description: "用 Strata Storage 的 secure 适配器，把敏感的值保存在 iOS Keychain 或 Android Keystore 加密中：设置、配置和它的限制。"
---

# Secure Storage 适配器

在 Capacitor 应用中，通过 Strata Storage 的原生 secure 适配器保存敏感的值。

## 设置 {#setup}

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage();
await registerCapacitorAdapters(storage);

await storage.set('session_token', token, {
  storage: 'secure',
  ttl: 3_600_000,
});
const savedToken = await storage.get<string>('session_token', { storage: 'secure' });
await storage.remove('session_token', { storage: 'secure' });
```

请在第一次原生操作之前调用 `registerCapacitorAdapters`。在浏览器中运行时，它不会注册任何原生适配器。

## 配置和限制 {#configuration-and-limits}

`StrataConfig.adapters.secure` 接受布尔值。逐次操作的 `StorageOptions` 支持 `storage`、`ttl`、`encrypt` 和其他通用的 Strata 选项。它**不**提供 Keychain 可访问性、生物识别要求或认证提示。不要依靠这个适配器来做生物识别确认流程。

请把存储的值当作凭据对待：键只用于本应用，合适时使用较短的 TTL，并在用户退出登录时删除。原生行为和持久性需要在 iOS 和 Android 设备上验证，见[真机验证指南](../../../guides/platforms/device-verification.md)。

## 另请参阅 {#see-also}

- [Capacitor 平台指南](../../../guides/platforms/capacitor.md)
- [加密指南](../../../guides/features/encryption.md)
