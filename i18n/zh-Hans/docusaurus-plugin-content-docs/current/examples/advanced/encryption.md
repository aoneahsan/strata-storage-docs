---
description: "Strata Storage 加密示例：在实例上开启 AES-GCM，只加密需要加密的键，在运行时管理密码，以及值得遵循的做法。"
---

# 进阶加密示例

只有实例设置了 `encryption.enabled: true`，Strata 的加密管理器才会运行。在没有这项配置的实例上使用 `encrypt: true`，不会开启加密。这些示例使用异步 API，密码由调用的应用提供。

## 基本加密 {#basic-encryption}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ encryption: { enabled: true } });
const password = await askUserForPassword();

await storage.set('private-draft', { text: 'First draft' }, {
  encryptionPassword: password,
});
const draft = await storage.get<{ text: string }>('private-draft', {
  encryptionPassword: password,
});
```

不要把真实密码写进源代码，也不要把它和密文存放在一起。

## 配置选项 {#configuration-options}

```typescript
const storage = defineStorage({
  encryption: {
    enabled: true,
    algorithm: 'AES-GCM',
    keyLength: 256,
    iterations: 600_000,
    saltLength: 16,
  },
});
```

这个包每次加密写入都会生成新的盐和 IV。`keySize` 和固定的 `salt` 不是配置选项。以后读取时请使用同一个用户密码；每条记录都带有解密所需的盐和迭代次数。

## 按平台加密 {#platform-specific-encryption}

Web Crypto 加密通过已配置的 Strata 实例工作。Capacitor 应用在注册之后，也可以改用原生的 `secure` 适配器：

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage();
await registerCapacitorAdapters(storage);
await storage.set('session_token', token, { storage: 'secure' });
```

原生行为需要在 iOS 和 Android 设备上验证。这个 API 不提供生物识别提示，也没有逐次调用的 Keychain 可访问性设置。

## 选择性加密 {#selective-encryption}

```typescript
const storage = defineStorage({ encryption: { enabled: true } });

await storage.set('theme', 'dark', { encrypt: false });
await storage.set('private-draft', draft, {
  encrypt: true,
  encryptionPassword: password,
});
```

配置过的实例默认对每次写入加密，所以有意不加密的值需要写 `encrypt: false`。

## 密钥管理 {#key-management}

读取加密的值时，必须再次提供密码。如果应用丢失了密码，Strata 无法解密那个值。请让账户或用户流程负责找回密码；这个包不提供密钥托管服务。

```typescript
try {
  const draft = await storage.get('private-draft', {
    encryptionPassword: password,
  });
  // Use draft only after the read succeeds.
} catch {
  // Show a local recovery path without logging the password or value.
}
```

## 真实场景示例 {#real-world-examples}

对于私人草稿，请选择空间足够的存储后端，并设置合适的过期时间：

```typescript
await storage.set('draft:123', draft, {
  storage: 'indexedDB',
  encrypt: true,
  encryptionPassword: password,
  ttl: 86_400_000,
});
```

不要仅仅因为本地有加密选项，就存储银行卡号或服务器认证机密。这些流程请交给负责它们的服务。

## 最佳实践 {#best-practices}

- 第一次加密写入之前，先在实例上开启加密。
- 使用异步 API；同步读写不能加密或解密。
- 在包之外提供并保护密码。
- 在每个目标平台上验证写入并读回。
- 只有在测试过原生路径之后，才用原生的 `secure` 适配器保存设备上的凭据。

## 另请参阅 {#see-also}

- [加密指南](../../guides/features/encryption.md)
- [加密 API](../../api/features/encryption.md)
- [基本加密示例](../encryption.md)
