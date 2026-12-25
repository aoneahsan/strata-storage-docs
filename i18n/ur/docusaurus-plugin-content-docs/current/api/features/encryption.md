---
description: "Strata Storage کا انکرپشن API: EncryptionManager،‏ EncryptionConfig اور EncryptedData، ساتھ میں encrypt()‎، decrypt()‎ اور generatePassword()‎ اور ان کے آپشنز۔"
---

# انکرپشن API کا حوالہ

Strata Storage کی انکرپشن کی خصوصیت کی API دستاویز۔

> **رن ٹائم کی سپورٹ:** انکرپشن Web Crypto API (`crypto.subtle`) استعمال کرتا ہے۔ Node/SSR میں استعمال کے لیے پیکیج کو Node 24.13 یا نیا چاہیے۔ انکرپشن پر انحصار سے پہلے اپنے رن ٹائم میں `globalThis.crypto.subtle` دیکھ لیں۔

## کلاسز {#classes}

### EncryptionManager {#encryptionmanager}

Web Crypto API سے انکرپٹ اور ڈی کرپٹ کرنے کے کام سنبھالتا ہے۔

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

> `encrypt` JSON میں بدلی جا سکنے والی کوئی بھی ویلیو لیتا ہے (ان پٹ پر `JSON.stringify` چلاتا ہے)، اور `decrypt` سیدھی سٹرنگ نہیں بلکہ اصل ویلیو واپس بنا کر لوٹاتا ہے (`Promise<T>`)۔ کلید، سالٹ اور IV اندر ہی بنتے ہیں؛ `generateKey`/`generateSalt`/`generateIV` جیسا کوئی عوامی میتھڈ نہیں ہے۔

## انٹرفیسز {#interfaces}

### EncryptionConfig {#encryptionconfig}

`EncryptionManager` کے آپشنز (الگورتھم اور کلید بنانے کے پیرامیٹرز):

```typescript
interface EncryptionConfig {
  algorithm?: 'AES-GCM' | 'AES-CBC'; // default: 'AES-GCM'
  keyLength?: 128 | 192 | 256;       // AES key length in bits (default: 256)
  iterations?: number;               // PBKDF2 iterations (default: 600000)
  saltLength?: number;               // Salt length in bytes (default: 16)
  keyDerivation?: 'PBKDF2';          // Only PBKDF2 is supported
}
```

> `enabled` اور `password` **اسٹوریج کی سطح** کے آپشنز ہیں؛ یہ `Strata` کنسٹرکٹر کے `encryption` بلاک میں سیٹ ہوتے ہیں ([Strata کے ساتھ استعمال](#usage-with-strata) دیکھیں)، `EncryptionManager` کے `EncryptionConfig` میں نہیں۔

**الگورتھمز:**
- **`AES-GCM`** (ڈیفالٹ): تصدیق والا انکرپشن (AEAD)؛ GCM کا آتھ ٹیگ انکرپٹ کیے ہوئے متن کے آخر میں جڑتا ہے۔
- **`AES-CBC`**: CBC موڈ کی **تصدیق Encrypt-then-MAC سے ہوتی ہے**: اسی پاس ورڈ سے (الگ مقصد کے لیے) ایک الگ HMAC-SHA256 کلید بنتی ہے، `iv ‖ ciphertext` پر HMAC ٹیگ `mac` میں رکھا جاتا ہے اور **ڈی کرپٹ کرنے سے پہلے جانچا جاتا ہے**۔ اس سے CBC میں رد و بدل اور padding oracle والی کمزوری بند ہو جاتی ہے۔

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

> **پرانے AES-CBC ڈیٹا کے لیے غیر مطابق تبدیلی:** تصدیق شامل ہونے سے پہلے لکھے گئے AES-CBC ڈیٹا میں `mac` نہیں ہے، اور اب پڑھنے پر وہ دوبارہ انکرپٹ کرنے کا کہنے والے واضح ایرر کے ساتھ ناکام ہوتا ہے۔ ان ویلیوز کو دوبارہ انکرپٹ کریں (پرانے بلڈ سے پڑھیں، اس سے لکھیں) یا `AES-GCM` پر لے جائیں۔ **ڈیفالٹ `AES-GCM` ڈیٹا پر کوئی اثر نہیں پڑتا۔**

## میتھڈز {#methods}

### encrypt {#encrypt}

JSON میں بدلی جا سکنے والی کسی بھی ویلیو کو طے شدہ الگورتھم سے انکرپٹ کرتا ہے (ڈیفالٹ AES-GCM، یا تصدیق والا AES-CBC)، کلید PBKDF2 سے بنتی ہے۔ ویلیو پر اندر `JSON.stringify` چلتا ہے؛ سالٹ اور IV ہر کال پر نئے بنتے ہیں۔

```typescript
async encrypt(data: unknown, password: string): Promise<EncryptedData>
```

**پیرامیٹرز:**
- `data`: جو ویلیو انکرپٹ کرنی ہے (JSON میں بدلی جا سکنے والی کوئی بھی)
- `password`: انکرپشن کا پاس ورڈ

**کیا لوٹتا ہے:** Promise، جس سے انکرپٹ کیے ہوئے ڈیٹا کی بناوٹ ملتی ہے

**مثال:**
```typescript
const encrypted = await encryptionManager.encrypt(
  { token: 'sensitive data' },
  'strong-password'
);
```

### decrypt {#decrypt}

`encrypt` کا بنایا ہوا ڈیٹا ڈی کرپٹ کر کے اصل ویلیو لوٹاتا ہے۔

```typescript
async decrypt<T = unknown>(encrypted: EncryptedData, password: string): Promise<T>
```

**پیرامیٹرز:**
- `encrypted`: انکرپٹ کیے ہوئے ڈیٹا کی بناوٹ
- `password`: ڈی کرپشن کا پاس ورڈ

**کیا لوٹتا ہے:** Promise، جس سے اصل ویلیو ملتی ہے (JSON سے واپس بنی ہوئی)

**ایرر:** MAC یا تصدیق کی جانچ ناکام ہو، یا پاس ورڈ غلط ہو، تو `EncryptionError`

**مثال:**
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

کرپٹوگرافک لحاظ سے بے ترتیب پاس ورڈ بناتا ہے (بغیر جھکاؤ والی ریجیکشن سیمپلنگ)۔

```typescript
generatePassword(length?: number): string
```

### hash {#hash}

ان پٹ سٹرنگ کا SHA-256 ہیش ہیکس میں لوٹاتا ہے۔

```typescript
async hash(data: string): Promise<string>
```

## Strata کے ساتھ استعمال {#usage-with-strata}

### پورے انسٹنس پر انکرپشن {#global-encryption}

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

### ہر کام پر انکرپشن {#per-operation-encryption}

```typescript
await storage.set('key', 'value', {
  encrypt: true,
  encryptionPassword: 'specific-password'
});
```

## سکیورٹی سے متعلق باتیں {#security-considerations}

1. **پاس ورڈ کی مضبوطی**: مضبوط پاس ورڈ رکھیں جو کہیں اور استعمال نہ ہوا ہو
2. **کلید بنانا**: زیادہ دہرائی = زیادہ محفوظ، مگر سست
3. **سالٹ**: ہمیشہ بے ترتیب سالٹ (خود بخود ہوتا ہے)
4. **IV**: ہمیشہ بے ترتیب IV (خود بخود ہوتا ہے)
5. **HTTPS**: براؤزر میں Web Crypto API کے لیے ضروری

## پلیٹ فارم کی سپورٹ {#platform-support}

انکرپشن کی خصوصیت ہر پلیٹ فارم پر **Web Crypto API** (`globalThis.crypto.subtle`) استعمال کرتی ہے؛ یہاں نیٹو CryptoKit/Keystore کا کوئی کوڈ نہیں ہے۔ (نیٹو Keychain/Keystore ایک الگ [Secure اڈاپٹر](../adapters/capacitor/secure.md) ہے، جس کا تعلق اس سے ہے کہ کلیدیں *کہاں* رہتی ہیں، مواد انکرپٹ کرنے والی اس خصوصیت سے نہیں۔)

| پلیٹ فارم | سپورٹ | کیا استعمال ہوتا ہے |
|----------|---------|----------------|
| ویب (براؤزر / Web Worker) | ✅ | `crypto.subtle` |
| Capacitor (iOS/Android webview) | ✅ | `crypto.subtle` |
| Node.js / SSR (Node 24.13+) | ✅ جب `crypto.subtle` دستیاب ہو | `globalThis.crypto.subtle` |

## ایررز سنبھالنا {#error-handling}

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

## یہ بھی دیکھیں {#see-also}

- [انکرپشن گائیڈ](../../guides/features/encryption.md)
- [ایررز کی اقسام](../core/errors.md)
- [انکرپشن کی ایڈوانسڈ مثالیں](../../examples/advanced/encryption.md)
