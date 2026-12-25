---
description: "Strata Storage 加密指南：快速入门、配置、自定义密码、处理解密失败，以及安全地管理密码。"
---

# 加密指南

使用 Strata Storage 加密功能的完整指南。

## 概览 {#overview}

Strata Storage 使用 Web Crypto API（`globalThis.crypto.subtle`）提供内置的认证加密，在网页、Capacitor webview 和 Node.js / SSR 中都走同一条代码路径（这个包需要 Node 24.13 或更高版本）。有两种算法可用：

- **`AES-GCM`**（默认）：带认证的加密（AEAD）。
- **`AES-CBC`**：通过 **Encrypt-then-MAC** 认证（对 `iv ‖ ciphertext` 计算 HMAC-SHA256，使用按用途分隔的单独密钥，解密之前先验证）。

## 快速入门 {#quick-start}

```typescript
import { defineStorage } from 'strata-storage';

// Enable encryption globally
const storage = defineStorage({
  encryption: {
    enabled: true,
    password: 'your-secure-password'
  }
});

// Or per operation
await storage.set('sensitive', data, {
  encrypt: true,
  encryptionPassword: 'specific-password'
});
```

## 加密配置 {#encryption-configuration}

```typescript
interface EncryptionConfig {
  enabled?: boolean;                 // Enable encryption by default (storage-level)
  password?: string;                 // Default password (storage-level)
  algorithm?: 'AES-GCM' | 'AES-CBC'; // Encryption algorithm (default: 'AES-GCM')
  keyLength?: 128 | 192 | 256;       // AES key length in bits (default: 256)
  keyDerivation?: 'PBKDF2';          // Key derivation function (only PBKDF2)
  iterations?: number;               // PBKDF2 iterations (default: 600000)
  saltLength?: number;               // Salt length in bytes (default: 16)
}
```

> **PBKDF2 迭代次数默认为 600,000**（OWASP 对 PBKDF2-HMAC-SHA256 的建议）。每条记录的迭代次数与密文一起保存，解密时使用，所以提高默认值绝不会让旧数据无法读取。

## 用法示例 {#usage-examples}

### 基本加密 {#basic-encryption}

```typescript
// Encrypt specific data
await storage.set('api_key', secretKey, {
  encrypt: true
});

// Retrieve and auto-decrypt
const key = await storage.get('api_key');
```

### 自定义密码 {#custom-password}

```typescript
// Use different passwords for different data
await storage.set('user_data', userData, {
  encrypt: true,
  encryptionPassword: userPassword
});

await storage.set('admin_data', adminData, {
  encrypt: true,
  encryptionPassword: adminPassword
});
```

### 处理解密 {#handling-decryption}

```typescript
// Skip decryption
const encrypted = await storage.get('secret', {
  skipDecryption: true
});
console.log(encrypted); // Raw encrypted data

// Ignore decryption errors
const data = await storage.get('secret', {
  ignoreDecryptionErrors: true
});
// Returns null if decryption fails
```

## 安全最佳实践 {#security-best-practices}

### 1. 管理密码 {#1-password-management}

```typescript
class SecurePasswordManager {
  // Generate strong passwords
  generatePassword(): string {
    return storage.generatePassword(32);
  }
  
  // Derive from user input
  async derivePassword(userInput: string, salt: string) {
    const hash = await storage.hash(userInput + salt);
    return hash;
  }
}
```

### 2. 密钥轮换 {#2-key-rotation}

```typescript
class KeyRotation {
  async rotateEncryptionKey(oldPassword: string, newPassword: string) {
    // Get all encrypted items
    const keys = await storage.keys();
    
    for (const key of keys) {
      // Decrypt with old password
      const value = await storage.get(key, {
        encryptionPassword: oldPassword
      });
      
      if (value !== null) {
        // Re-encrypt with new password
        await storage.set(key, value, {
          encrypt: true,
          encryptionPassword: newPassword
        });
      }
    }
  }
}
```

### 3. 与安全存储结合 {#3-secure-storage-combination}

```typescript
// Combine encryption with secure storage on mobile
await storage.set('highly_sensitive', data, {
  storage: 'secure',  // Use Keychain/Keystore
  encrypt: true       // Additional encryption layer
});
```

## 平台注意事项 {#platform-considerations}

### 网页平台 {#web-platform}

- 使用 Web Crypto API
- 生产环境中需要 HTTPS
- 在不安全的上下文中，SubtleCrypto 不可用

### iOS 和 Android {#ios-and-android}

- 加密在应用的 WebView 中运行，使用与浏览器相同的 Web Crypto 代码。
- 要把值保存在 iOS Keychain 中，或用 Android Keystore 中的密钥保护，请使用 `secure` 适配器。它是另一项功能，Strata 不会给两者加上生物识别提示。

## 错误处理 {#error-handling}

```typescript
import { EncryptionError } from 'strata-storage';

try {
  await storage.get('encrypted_data');
} catch (error) {
  if (error instanceof EncryptionError) {
    console.error('Decryption failed:', error.message);
    // Handle wrong password, corrupted data, etc.
  }
}
```

## 对性能的影响 {#performance-impact}

- 加密会给每次加密写入和读取增加 PBKDF2 密钥派生和 AES 运算；请用你的数据和设备测量成本。
- 如果同时开启压缩和加密，Strata Storage 会先压缩后加密。
- 只加密需要加密的值。

## 高级用法 {#advanced-usage}

### 自定义加密 {#custom-encryption}

```typescript
// Implement custom encryption adapter
class CustomEncryption {
  async encrypt(data: string, password: string): Promise<EncryptedData> {
    // Custom implementation
  }
  
  async decrypt(encrypted: EncryptedData, password: string): Promise<string> {
    // Custom implementation
  }
}
```

### 查询加密的数据 {#encrypted-queries}

```typescript
// Query encrypted data (requires decryption)
const results = await storage.query({
  type: 'user'
}, {
  encryptionPassword: password
});
```

## 另请参阅 {#see-also}

- [API 参考 - 加密](../../api/features/encryption.md)
- [Secure Storage 适配器](../../api/adapters/capacitor/secure.md)
- [进阶加密示例](../../examples/advanced/encryption.md)
