---
description: "Strata Storage में एन्क्रिप्शन की गाइड: क्विक स्टार्ट, कॉन्फ़िगरेशन, अपना पासवर्ड, डिक्रिप्शन की विफलता संभालना, और पासवर्ड को सुरक्षित रखना।"
---

# एन्क्रिप्शन गाइड

Strata Storage के एन्क्रिप्शन फ़ीचर इस्तेमाल करने की पूरी गाइड।

## एक नज़र में {#overview}

Strata Storage में Web Crypto API (`globalThis.crypto.subtle`) से पुष्टि वाला एन्क्रिप्शन साथ आता है। वेब, Capacitor के webview और Node.js / SSR पर एक ही कोड चलता है (पैकेज को Node 24.13 या नया चाहिए)। दो एल्गोरिदम हैं:

- **`AES-GCM`** (डिफ़ॉल्ट): पुष्टि वाला एन्क्रिप्शन (AEAD)।
- **`AES-CBC`**: **Encrypt-then-MAC** से पुष्टि (`iv ‖ ciphertext` पर HMAC-SHA256, अलग उद्देश्य की अलग कुंजी के साथ, जिसकी जाँच डिक्रिप्ट करने से पहले होती है)।

## क्विक स्टार्ट {#quick-start}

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

## एन्क्रिप्शन का कॉन्फ़िगरेशन {#encryption-configuration}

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

> **PBKDF2 का डिफ़ॉल्ट 600,000 इटरेशन है** (PBKDF2-HMAC-SHA256 के लिए OWASP की सलाह)। हर रिकॉर्ड के इटरेशन की संख्या एन्क्रिप्ट किए डेटा के साथ रहती है और डिक्रिप्ट करते समय वही इस्तेमाल होती है, इसलिए डिफ़ॉल्ट बढ़ाने से पुराना डेटा कभी नहीं टूटता।

## इस्तेमाल के उदाहरण {#usage-examples}

### बुनियादी एन्क्रिप्शन {#basic-encryption}

```typescript
// Encrypt specific data
await storage.set('api_key', secretKey, {
  encrypt: true
});

// Retrieve and auto-decrypt
const key = await storage.get('api_key');
```

### अपना पासवर्ड {#custom-password}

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

### डिक्रिप्शन संभालना {#handling-decryption}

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

## सुरक्षा के अच्छे तरीक़े {#security-best-practices}

### 1. पासवर्ड संभालना {#1-password-management}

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

### 2. कुंजी बदलना {#2-key-rotation}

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

### 3. Secure स्टोरेज के साथ {#3-secure-storage-combination}

```typescript
// Combine encryption with secure storage on mobile
await storage.set('highly_sensitive', data, {
  storage: 'secure',  // Use Keychain/Keystore
  encrypt: true       // Additional encryption layer
});
```

## प्लैटफ़ॉर्म की बातें {#platform-considerations}

### वेब प्लैटफ़ॉर्म {#web-platform}

- Web Crypto API इस्तेमाल करता है
- प्रोडक्शन में HTTPS ज़रूरी है
- असुरक्षित context में SubtleCrypto उपलब्ध नहीं होता

### iOS और Android {#ios-and-android}

- एन्क्रिप्शन ऐप के WebView में उसी Web Crypto कोड से चलता है जो ब्राउज़र में चलता है।
- वैल्यू को iOS Keychain में या Android Keystore की कुंजी के नीचे रखना हो, तो `secure` अडैप्टर इस्तेमाल करें। वह अलग फ़ीचर है, और Strata दोनों में से किसी में बायोमेट्रिक का संदेश नहीं जोड़ता।

## एरर संभालना {#error-handling}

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

## परफ़ॉर्मेंस पर असर {#performance-impact}

- एन्क्रिप्शन से हर लिखाई और रीड पर PBKDF2 से कुंजी बनाने और AES का काम जुड़ता है; ख़र्च अपने डेटा और डिवाइस पर मापें।
- कम्प्रेशन और एन्क्रिप्शन दोनों चालू हों, तो Strata Storage पहले कम्प्रेस करता है, फिर एन्क्रिप्ट।
- सिर्फ़ वही वैल्यू एन्क्रिप्ट करें जिन्हें इसकी ज़रूरत है।

## उन्नत इस्तेमाल {#advanced-usage}

### अपना एन्क्रिप्शन {#custom-encryption}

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

### एन्क्रिप्ट किए डेटा पर क्वेरी {#encrypted-queries}

```typescript
// Query encrypted data (requires decryption)
const results = await storage.query({
  type: 'user'
}, {
  encryptionPassword: password
});
```

## यह भी देखें {#see-also}

- [API रेफ़रेंस - एन्क्रिप्शन](../../api/features/encryption.md)
- [Secure Storage अडैप्टर](../../api/adapters/capacitor/secure.md)
- [एन्क्रिप्शन के उन्नत उदाहरण](../../examples/advanced/encryption.md)
