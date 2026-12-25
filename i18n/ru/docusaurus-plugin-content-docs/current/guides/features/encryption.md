---
description: "Руководство по шифрованию в Strata Storage: быстрый старт, настройка, свой пароль, обработка сбоев расшифровки и безопасное обращение с паролем."
---

# Руководство по шифрованию

Полное руководство по шифрованию в Strata Storage.

## Обзор {#overview}

В Strata Storage встроено шифрование с аутентификацией на основе Web Crypto API (`globalThis.crypto.subtle`). В вебе, в webview Capacitor и в Node.js / SSR работает один и тот же код (пакету нужен Node 24.13 или новее). Доступны два алгоритма:

- **`AES-GCM`** (по умолчанию) — шифрование с аутентификацией (AEAD).
- **`AES-CBC`** — аутентификация по схеме **Encrypt-then-MAC** (HMAC-SHA256 над `iv ‖ ciphertext`, с отдельным ключом и разделением доменов, проверка до расшифровки).

## Быстрый старт {#quick-start}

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

## Настройка шифрования {#encryption-configuration}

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

> **PBKDF2 по умолчанию делает 600 000 итераций** (рекомендация OWASP для PBKDF2-HMAC-SHA256). Число итераций хранится вместе с каждым шифротекстом и используется при расшифровке, поэтому увеличение значения по умолчанию никогда не ломает старые данные.

## Примеры использования {#usage-examples}

### Простое шифрование {#basic-encryption}

```typescript
// Encrypt specific data
await storage.set('api_key', secretKey, {
  encrypt: true
});

// Retrieve and auto-decrypt
const key = await storage.get('api_key');
```

### Свой пароль {#custom-password}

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

### Обработка расшифровки {#handling-decryption}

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

## Рекомендации по безопасности {#security-best-practices}

### 1. Управление паролем {#1-password-management}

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

### 2. Смена ключей {#2-key-rotation}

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

### 3. Вместе с защищённым хранилищем {#3-secure-storage-combination}

```typescript
// Combine encryption with secure storage on mobile
await storage.set('highly_sensitive', data, {
  storage: 'secure',  // Use Keychain/Keystore
  encrypt: true       // Additional encryption layer
});
```

## Что учесть на платформах {#platform-considerations}

### Веб-платформа {#web-platform}

- Использует Web Crypto API
- В продакшене требует HTTPS
- В небезопасном контексте SubtleCrypto недоступен

### iOS и Android {#ios-and-android}

- Шифрование выполняется в WebView приложения тем же кодом Web Crypto, что и в браузере.
- Чтобы хранить значение в iOS Keychain или под ключом из Android Keystore, используйте адаптер `secure`. Это отдельная возможность, и запроса биометрии Strata не добавляет ни там, ни там.

## Обработка ошибок {#error-handling}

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

## Влияние на производительность {#performance-impact}

- Шифрование добавляет к каждой зашифрованной записи и чтению вывод ключа PBKDF2 и работу AES; измерьте цену на своих данных и устройстве.
- Если включены и сжатие, и шифрование, Strata Storage сначала сжимает, потом шифрует.
- Шифруйте только те значения, которым это нужно.

## Расширенное использование {#advanced-usage}

### Собственное шифрование {#custom-encryption}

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

### Запросы по зашифрованным данным {#encrypted-queries}

```typescript
// Query encrypted data (requires decryption)
const results = await storage.query({
  type: 'user'
}, {
  encryptionPassword: password
});
```

## См. также {#see-also}

- [Справочник API: шифрование](../../api/features/encryption.md)
- [Адаптер защищённого хранилища](../../api/adapters/capacitor/secure.md)
- [Сложные примеры шифрования](../../examples/advanced/encryption.md)
