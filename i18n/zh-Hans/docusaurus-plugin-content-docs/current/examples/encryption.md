---
description: "用 Web Crypto 加密 Strata Storage 的值：在实例上开启加密，逐次调用或在实例上提供密码，并且只加密需要加密的内容。"
---

# 加密示例

Strata 使用 Web Crypto 加密值。请创建开启加密的实例，然后在操作或实例级别提供密码。普通的 `defineStorage()` 实例不会初始化加密管理器，即使之后的 `set()` 传入 `encrypt: true` 也一样。

## 基本加密 {#basic-encryption}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ encryption: { enabled: true } });
const password = await askUserForPassword();

await storage.set('private-draft', { text: 'A draft' }, {
  encryptionPassword: password,
});
const draft = await storage.get<{ text: string }>('private-draft', {
  encryptionPassword: password,
});
```

解密时必须再次提供密码。不要把它写死在代码里，也不要和加密数据存放在一起。

## 全局加密 {#global-encryption}

```typescript
const storage = defineStorage({
  encryption: { enabled: true, password },
});

await storage.set('private-draft', { text: 'A draft' });
const draft = await storage.get('private-draft');
```

配置的密码用于该实例上的加密操作。请在调用的应用中保护好它。

## 选择性加密 {#selective-encryption}

```typescript
const storage = defineStorage({ encryption: { enabled: true } });

await storage.set('theme', 'dark', { encrypt: false });
await storage.set('private-draft', draft, {
  encrypt: true,
  encryptionPassword: password,
});

const savedTheme = await storage.get('theme');
const savedDraft = await storage.get('private-draft', {
  encryptionPassword: password,
});
```

全局开启加密后，每次有意不加密的写入都要标明 `encrypt: false`。

## 密码管理 {#password-management}

请使用由应用掌管的解锁步骤。不要把缺少验证值当作解锁成功。例如，在用户第一次设置密码后创建一个标记，以后解锁时都要求它存在：

```typescript
const storage = defineStorage({ encryption: { enabled: true } });

async function createPassword(password: string): Promise<void> {
  await storage.set('_verification', 'ready', { encryptionPassword: password });
}

async function unlock(password: string): Promise<boolean> {
  try {
    return await storage.get<string>('_verification', {
      encryptionPassword: password,
    }) === 'ready';
  } catch {
    return false;
  }
}
```

这会检查提供的密码能否解密该标记。它是一个本地示例，不是账户认证系统。

## 密钥派生 {#key-derivation}

Strata 用 PBKDF2 从提供的密码派生加密密钥。`encryption` 配置接受 `iterations`、`saltLength`、`keyLength` 和 `algorithm`。它会为每次加密写入生成新的盐，所以应用不需要自己对密码做哈希。

```typescript
const storage = defineStorage({
  encryption: {
    enabled: true,
    iterations: 600_000,
    saltLength: 16,
    keyLength: 256,
    algorithm: 'AES-GCM',
  },
});
```

## 加密存储文件 {#encrypted-file-storage}

`File` 不会作为活动的浏览器对象存储。写入之前，请把它的字节转换成可序列化的值，并考虑所选适配器的配额：

```typescript
const bytes = new Uint8Array(await file.arrayBuffer());
await storage.set(`file:${file.name}`, Array.from(bytes), {
  storage: 'indexedDB',
  encrypt: true,
  encryptionPassword: password,
});
```

## 安全的表单数据 {#secure-form-data}

```typescript
async function saveDraft(formId: string, value: unknown, password: string) {
  await storage.set(`form:${formId}`, value, {
    encrypt: true,
    encryptionPassword: password,
    ttl: 3_600_000,
  });
}
```

请保留密码供以后读取时使用，并在用户放弃草稿时删除它。

## 另请参阅 {#see-also}

- [加密指南](../guides/features/encryption.md)
- [加密 API](../api/features/encryption.md)
