---
description: "Strata Storage کی انکرپشن کی گائیڈ: فوری آغاز، کنفیگریشن، اپنے پاس ورڈ، ڈی کرپٹ نہ ہونے پر کیا کریں، اور پاس ورڈ کو حفاظت سے سنبھالنا۔"
---

# انکرپشن گائیڈ

Strata Storage کی انکرپشن کی خصوصیات استعمال کرنے کی مکمل گائیڈ۔

## جائزہ {#overview}

Strata Storage میں تصدیق والی انکرپشن ساتھ آتی ہے، جو Web Crypto API (`globalThis.crypto.subtle`) استعمال کرتی ہے؛ ویب، Capacitor کے webview اور Node.js / SSR پر کوڈ ایک ہی ہے (پیکیج کو Node 24.13 یا نیا چاہیے)۔ دو الگورتھم دستیاب ہیں:

- **`AES-GCM`** (ڈیفالٹ): تصدیق والی انکرپشن (AEAD)۔
- **`AES-CBC`**: تصدیق **Encrypt-then-MAC** سے ہوتی ہے (`iv ‖ ciphertext` پر HMAC-SHA256، الگ مقصد کی الگ کلید کے ساتھ، جو ڈی کرپٹ کرنے سے پہلے جانچا جاتا ہے)۔

## فوری آغاز {#quick-start}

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

## انکرپشن کی کنفیگریشن {#encryption-configuration}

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

> **PBKDF2 کی ڈیفالٹ دہرائیاں 600,000 ہیں** (PBKDF2-HMAC-SHA256 کے لیے OWASP کی ہدایت)۔ ہر ریکارڈ کی دہرائیوں کی تعداد اس کے انکرپٹ کیے ہوئے متن کے ساتھ محفوظ ہوتی ہے اور ڈی کرپٹ کرتے وقت استعمال ہوتی ہے، اس لیے ڈیفالٹ بڑھانے سے پرانا ڈیٹا کبھی خراب نہیں ہوتا۔

## استعمال کی مثالیں {#usage-examples}

### بنیادی انکرپشن {#basic-encryption}

```typescript
// Encrypt specific data
await storage.set('api_key', secretKey, {
  encrypt: true
});

// Retrieve and auto-decrypt
const key = await storage.get('api_key');
```

### اپنا پاس ورڈ {#custom-password}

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

### ڈی کرپشن سنبھالنا {#handling-decryption}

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

## سیکیورٹی کے اچھے طریقے {#security-best-practices}

### 1. پاس ورڈ سنبھالنا {#1-password-management}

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

### 2. کلید کی تبدیلی {#2-key-rotation}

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

### 3. محفوظ اسٹوریج کے ساتھ ملانا {#3-secure-storage-combination}

```typescript
// Combine encryption with secure storage on mobile
await storage.set('highly_sensitive', data, {
  storage: 'secure',  // Use Keychain/Keystore
  encrypt: true       // Additional encryption layer
});
```

## پلیٹ فارم کی باتیں {#platform-considerations}

### ویب پلیٹ فارم {#web-platform}

- Web Crypto API استعمال ہوتا ہے
- پروڈکشن میں HTTPS ضروری ہے
- غیر محفوظ context میں SubtleCrypto دستیاب نہیں ہوتا

### iOS اور Android {#ios-and-android}

- انکرپشن ایپ کے WebView میں اسی Web Crypto کوڈ سے چلتی ہے جس سے براؤزر میں۔
- ویلیو کو iOS Keychain میں یا Android Keystore کی کلید کے تحت رکھنا ہو تو `secure` اڈاپٹر استعمال کریں۔ یہ ایک الگ خصوصیت ہے، اور Strata دونوں میں سے کسی میں بایومیٹرک تصدیق کا پیغام شامل نہیں کرتا۔

## ایررز سنبھالنا {#error-handling}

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

## کارکردگی پر اثر {#performance-impact}

- انکرپشن ہر انکرپٹڈ لکھائی اور ریڈ میں PBKDF2 سے کلید بنانے اور AES کا کام بڑھاتی ہے؛ خرچ اپنے ڈیٹا اور ڈیوائس پر ناپیں۔
- کمپریشن اور انکرپشن دونوں آن ہوں تو Strata Storage انکرپٹ کرنے سے پہلے کمپریس کرتا ہے۔
- صرف وہی ویلیوز انکرپٹ کریں جنہیں ضرورت ہو۔

## ایڈوانسڈ استعمال {#advanced-usage}

### اپنی انکرپشن {#custom-encryption}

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

### انکرپٹڈ ڈیٹا پر کوئری {#encrypted-queries}

```typescript
// Query encrypted data (requires decryption)
const results = await storage.query({
  type: 'user'
}, {
  encryptionPassword: password
});
```

## یہ بھی دیکھیں {#see-also}

- [API حوالہ - انکرپشن](../../api/features/encryption.md)
- [Secure اسٹوریج اڈاپٹر](../../api/adapters/capacitor/secure.md)
- [انکرپشن کی ایڈوانسڈ مثالیں](../../examples/advanced/encryption.md)
