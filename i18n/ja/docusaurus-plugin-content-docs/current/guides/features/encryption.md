---
description: "Strata Storage の暗号化ガイド：クイックスタート、設定、独自のパスワード、復号に失敗したときの対処、パスワードの安全な管理。"
---

# 暗号化ガイド

Strata Storage の暗号化機能を使うための、ひと通りのガイドです。

## 概要 {#overview}

Strata Storage には、Web Crypto API（`globalThis.crypto.subtle`）を使う認証付き暗号が組み込まれています。ウェブ、Capacitor の webview、Node.js / SSR（パッケージには Node 24.13 以降が必要）で、同じコードの経路を使います。選べるアルゴリズムは 2 つです。

- **`AES-GCM`**（既定）：認証付き暗号（AEAD）です。
- **`AES-CBC`**：**Encrypt-then-MAC** で認証します（`iv ‖ ciphertext` に対する HMAC-SHA256。用途を分けた別の鍵を使い、復号の前に検証します）。

## クイックスタート {#quick-start}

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

## 暗号化の設定 {#encryption-configuration}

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

> **PBKDF2 の反復回数は、既定で 600,000 回です**（PBKDF2-HMAC-SHA256 についての OWASP の指針）。反復回数はレコードごとに暗号文と一緒に保存され、復号のときに使われるので、既定値を上げても古いデータが読めなくなることはありません。

## 使い方のサンプル {#usage-examples}

### 基本の暗号化 {#basic-encryption}

```typescript
// Encrypt specific data
await storage.set('api_key', secretKey, {
  encrypt: true
});

// Retrieve and auto-decrypt
const key = await storage.get('api_key');
```

### 独自のパスワード {#custom-password}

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

### 復号の処理 {#handling-decryption}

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

## セキュリティのよい使い方 {#security-best-practices}

### 1. パスワードの管理 {#1-password-management}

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

### 2. 鍵のローテーション {#2-key-rotation}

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

### 3. 安全なストレージとの組み合わせ {#3-secure-storage-combination}

```typescript
// Combine encryption with secure storage on mobile
await storage.set('highly_sensitive', data, {
  storage: 'secure',  // Use Keychain/Keystore
  encrypt: true       // Additional encryption layer
});
```

## プラットフォームごとの注意 {#platform-considerations}

### ウェブプラットフォーム {#web-platform}

- Web Crypto API を使います
- 本番では HTTPS が必要です
- 安全でないコンテキストでは SubtleCrypto を使えません

### iOS と Android {#ios-and-android}

- 暗号化は、ブラウザーと同じ Web Crypto のコードで、アプリの WebView の中で動きます。
- 値を iOS Keychain に置く、または Android Keystore の鍵で守るには、`secure` アダプターを使ってください。これは別の機能です。どちらにも、Strata が生体認証の画面を加えることはありません。

## エラー処理 {#error-handling}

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

## 性能への影響 {#performance-impact}

- 暗号化した値の書き込みと読み取りのたびに、PBKDF2 の鍵導出と AES の処理が加わります。自分のデータと端末で負荷を測ってください。
- 圧縮と暗号化の両方をオンにすると、Strata Storage は暗号化の前に圧縮します。
- 暗号化するのは、必要な値だけにしてください。

## 高度な使い方 {#advanced-usage}

### 独自の暗号化 {#custom-encryption}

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

### 暗号化した値のクエリ {#encrypted-queries}

```typescript
// Query encrypted data (requires decryption)
const results = await storage.query({
  type: 'user'
}, {
  encryptionPassword: password
});
```

## 関連項目 {#see-also}

- [API リファレンス - 暗号化](../../api/features/encryption.md)
- [Secure ストレージアダプター](../../api/adapters/capacitor/secure.md)
- [高度な暗号化のサンプル](../../examples/advanced/encryption.md)
