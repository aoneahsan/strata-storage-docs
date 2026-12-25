---
description: "دليل التشفير في Strata Storage: البدء السريع، والإعدادات، وكلمات المرور المخصصة، ومعالجة فشل فك التشفير، وإدارة كلمة المرور بأمان."
---

# دليل التشفير

دليل كامل لاستخدام ميزات التشفير في Strata Storage.

## نظرة عامة {#overview}

يوفر Strata Storage تشفيرًا مدمجًا مع مصادقة عبر Web Crypto API ‏(`globalThis.crypto.subtle`)، بمسار الشيفرة نفسه على الويب وفي webview الخاص بـ Capacitor وفي Node.js / SSR (تتطلب الحزمة Node 24.13 أو أحدث). وتتوفر خوارزميتان:

- **`AES-GCM`** (الافتراضية): تشفير مع مصادقة (AEAD).
- **`AES-CBC`**: مع مصادقة بطريقة **Encrypt-then-MAC** ‏(HMAC-SHA256 على `iv ‖ ciphertext`، بمفتاح منفصل بفصل النطاق، ويُتحقق منه قبل فك التشفير).

## البدء السريع {#quick-start}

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

## إعدادات التشفير {#encryption-configuration}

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

> **العدد الافتراضي لتكرارات PBKDF2 هو 600,000** (توصية OWASP لـ PBKDF2-HMAC-SHA256). ويُخزَّن عدد التكرارات مع كل نص مشفّر ويُستخدم عند فك التشفير، فلا يعطّل رفع القيمة الافتراضية البيانات الأقدم أبدًا.

## أمثلة الاستخدام {#usage-examples}

### تشفير أساسي {#basic-encryption}

```typescript
// Encrypt specific data
await storage.set('api_key', secretKey, {
  encrypt: true
});

// Retrieve and auto-decrypt
const key = await storage.get('api_key');
```

### كلمة مرور مخصصة {#custom-password}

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

### معالجة فك التشفير {#handling-decryption}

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

## أفضل ممارسات الأمان {#security-best-practices}

### 1. إدارة كلمات المرور {#1-password-management}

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

### 2. تدوير المفاتيح {#2-key-rotation}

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

### 3. الجمع مع التخزين الآمن {#3-secure-storage-combination}

```typescript
// Combine encryption with secure storage on mobile
await storage.set('highly_sensitive', data, {
  storage: 'secure',  // Use Keychain/Keystore
  encrypt: true       // Additional encryption layer
});
```

## اعتبارات المنصات {#platform-considerations}

### منصة الويب {#web-platform}

- تستخدم Web Crypto API
- تتطلب HTTPS في الإنتاج
- لا يتوفر SubtleCrypto في السياقات غير الآمنة

### iOS وAndroid {#ios-and-android}

- يعمل التشفير في WebView الخاص بالتطبيق بشيفرة Web Crypto نفسها المستخدمة في المتصفح.
- لحفظ قيمة في iOS Keychain أو تحت مفتاح في Android Keystore، يُستخدم محوّل `secure`. وهو ميزة منفصلة، ولا يضيف Strata نافذة مصادقة حيوية إلى أي منهما.

## معالجة الأخطاء {#error-handling}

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

## الأثر في الأداء {#performance-impact}

- يضيف التشفير اشتقاق مفتاح PBKDF2 وعمل AES إلى كل كتابة وقراءة مشفّرة؛ وينبغي قياس الكلفة على البيانات والجهاز الفعليين.
- عند تفعيل الضغط والتشفير معًا، يضغط Strata Storage قبل التشفير.
- لا تُشفَّر إلا القيم التي تحتاج إلى ذلك.

## استخدام متقدم {#advanced-usage}

### تشفير مخصص {#custom-encryption}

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

### استعلامات على قيم مشفّرة {#encrypted-queries}

```typescript
// Query encrypted data (requires decryption)
const results = await storage.query({
  type: 'user'
}, {
  encryptionPassword: password
});
```

## انظر أيضًا {#see-also}

- [مرجع API - التشفير](../../api/features/encryption.md)
- [محوّل Secure Storage](../../api/adapters/capacitor/secure.md)
- [أمثلة تشفير متقدمة](../../examples/advanced/encryption.md)
