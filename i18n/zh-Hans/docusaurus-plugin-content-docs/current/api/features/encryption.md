---
description: "Strata Storage 的加密 API：EncryptionManager、EncryptionConfig 和 EncryptedData，以及 encrypt()、decrypt() 和 generatePassword() 的选项。"
---

# 加密 API 参考

Strata Storage 加密功能的 API 文档。

> **运行环境支持：** 加密使用 Web Crypto API（`crypto.subtle`）。在 Node/SSR 中使用时，这个包需要 Node 24.13 或更高版本。依赖加密之前，请先在目标运行环境中检查 `globalThis.crypto.subtle`。

## 类 {#classes}

### EncryptionManager {#encryptionmanager}

使用 Web Crypto API 管理加密和解密操作。

```typescript
class EncryptionManager {
  constructor(config?: EncryptionConfig)
  isAvailable(): boolean
  encrypt(data: unknown, password: string): Promise<EncryptedData>
  decrypt<T = unknown>(encrypted: EncryptedData, password: string): Promise<T>
  generatePassword(length?: number): string
  hash(data: string): Promise<string>
  clearCache(): void
}
```

> `encrypt` 接受任何可用 JSON 序列化的值（它会对输入执行 `JSON.stringify`），`decrypt` 返回反序列化后的原始值（`Promise<T>`），而不是原始字符串。密钥、盐和 IV 的生成都在内部完成，没有公开的 `generateKey`/`generateSalt`/`generateIV`。

## 接口 {#interfaces}

### EncryptionConfig {#encryptionconfig}

`EncryptionManager` 接受的选项（算法和 KDF 参数）：

```typescript
interface EncryptionConfig {
  algorithm?: 'AES-GCM' | 'AES-CBC'; // default: 'AES-GCM'
  keyLength?: 128 | 192 | 256;       // AES key length in bits (default: 256)
  iterations?: number;               // PBKDF2 iterations (default: 600000)
  saltLength?: number;               // Salt length in bytes (default: 16)
  keyDerivation?: 'PBKDF2';          // Only PBKDF2 is supported
}
```

> `enabled` 和 `password` 是**存储级别**的选项，要在 `Strata` 构造函数的 `encryption` 部分设置（见[与 Strata 一起使用](#usage-with-strata)），而不是放在 `EncryptionManager` 的 `EncryptionConfig` 里。

**算法：**
- **`AES-GCM`**（默认）：带认证的加密（AEAD）；GCM 认证标签附加在密文之后。
- **`AES-CBC`**：CBC 模式**通过 Encrypt-then-MAC 认证**：从同一个密码派生出另一个 HMAC-SHA256 密钥（按用途分隔），`iv ‖ ciphertext` 的 HMAC 标签保存在 `mac` 中，并**在解密之前验证**。这样就堵住了 CBC 密文可被篡改和填充预言攻击的漏洞。

### EncryptedData {#encrypteddata}

```typescript
interface EncryptedData {
  data: string;        // Base64 encoded ciphertext
  salt: string;        // Base64 encoded salt
  iv: string;          // Base64 encoded initialization vector
  algorithm: string;   // Algorithm used ('AES-GCM' | 'AES-CBC')
  iterations: number;  // PBKDF2 iterations actually used (used on decrypt)
  mac?: string;        // Base64 HMAC-SHA256 over (iv || ciphertext) — AES-CBC only
}
```

> **对旧的 AES-CBC 数据是不兼容变更：** 在加入认证之前写入的 AES-CBC 密文没有 `mac`，现在读取时会拒绝解密，并给出明确的 "re-encrypt" 错误。请重新加密这些值（用旧版本读取，用这个版本写入），或改用 `AES-GCM`。**默认的 `AES-GCM` 数据不受影响。**

## 方法 {#methods}

### encrypt {#encrypt}

用配置的算法（默认 AES-GCM，或带认证的 AES-CBC）和 PBKDF2 密钥派生，加密任何可用 JSON 序列化的值。值会在内部执行 `JSON.stringify`；每次调用都会生成新的盐和 IV。

```typescript
async encrypt(data: unknown, password: string): Promise<EncryptedData>
```

**参数：**
- `data`：要加密的值（任何可用 JSON 序列化的值）
- `password`：用于加密的密码

**返回值：** Promise，结果是加密后的数据结构

**示例：**
```typescript
const encrypted = await encryptionManager.encrypt(
  { token: 'sensitive data' },
  'strong-password'
);
```

### decrypt {#decrypt}

解密由 `encrypt` 生成的数据，返回反序列化后的原始值。

```typescript
async decrypt<T = unknown>(encrypted: EncryptedData, password: string): Promise<T>
```

**参数：**
- `encrypted`：加密后的数据结构
- `password`：用于解密的密码

**返回值：** Promise，结果是原始值（已从 JSON 反序列化）

**抛出：** MAC 或认证检查失败，或密码错误时，抛出 `EncryptionError`

**示例：**
```typescript
try {
  const decrypted = await encryptionManager.decrypt<{ token: string }>(
    encrypted,
    'strong-password'
  );
} catch (error) {
  console.error('Wrong password or corrupted/tampered data');
}
```

### generatePassword {#generatepassword}

生成密码学安全的随机密码（无偏的拒绝采样）。

```typescript
generatePassword(length?: number): string
```

### hash {#hash}

返回输入字符串的 SHA-256 哈希值（十六进制）。

```typescript
async hash(data: string): Promise<string>
```

## 与 Strata 一起使用 {#usage-with-strata}

### 全局加密 {#global-encryption}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  encryption: {
    enabled: true,
    password: 'global-password',
    algorithm: 'AES-GCM', // or 'AES-CBC' (authenticated via Encrypt-then-MAC)
    iterations: 600000
  }
});

// All operations are encrypted
await storage.set('key', 'value');
```

### 逐次操作加密 {#per-operation-encryption}

```typescript
await storage.set('key', 'value', {
  encrypt: true,
  encryptionPassword: 'specific-password'
});
```

## 安全考虑 {#security-considerations}

1. **密码强度**：使用强且不重复的密码
2. **密钥派生**：迭代次数越多越安全，但也越慢
3. **盐**：始终使用随机的盐（自动处理）
4. **IV**：始终使用随机的 IV（自动处理）
5. **HTTPS**：在浏览器中使用 Web Crypto API 时必需

## 平台支持 {#platform-support}

加密功能在每个平台上都使用 **Web Crypto API**（`globalThis.crypto.subtle`），这里没有原生的 CryptoKit/Keystore 代码路径。（原生 Keychain/Keystore 属于另外的 [Secure 适配器](../adapters/capacitor/secure.md)，它关系到密钥放在*哪里*，与这里的内容加密功能不同。）

| 平台 | 支持情况 | 实现 |
|----------|---------|----------------|
| 网页（浏览器 / Web Worker） | ✅ | `crypto.subtle` |
| Capacitor（iOS/Android webview） | ✅ | `crypto.subtle` |
| Node.js / SSR（Node 24.13+） | ✅ 当 `crypto.subtle` 可用时 | `globalThis.crypto.subtle` |

## 错误处理 {#error-handling}

```typescript
import { EncryptionError } from 'strata-storage';

try {
  await storage.get('encrypted-key');
} catch (error) {
  if (error instanceof EncryptionError) {
    // Handle encryption/decryption errors
    console.error('Encryption error:', error.message);
  }
}
```

## 另请参阅 {#see-also}

- [加密指南](../../guides/features/encryption.md)
- [错误类型](../core/errors.md)
- [进阶加密示例](../../examples/advanced/encryption.md)
