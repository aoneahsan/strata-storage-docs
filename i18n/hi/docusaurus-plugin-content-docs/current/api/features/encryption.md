---
description: "Strata Storage का एन्क्रिप्शन API: EncryptionManager, EncryptionConfig और EncryptedData, साथ में encrypt(), decrypt() और generatePassword() और उनके विकल्प।"
---

# एन्क्रिप्शन API रेफ़रेंस

Strata Storage के एन्क्रिप्शन फ़ीचर का API दस्तावेज़।

> **रनटाइम का सपोर्ट:** एन्क्रिप्शन Web Crypto API (`crypto.subtle`) इस्तेमाल करता है। Node/SSR में इस्तेमाल के लिए पैकेज को Node 24.13 या नया चाहिए। एन्क्रिप्शन पर निर्भर होने से पहले अपने रनटाइम में `globalThis.crypto.subtle` जाँच लें।

## क्लास {#classes}

### EncryptionManager {#encryptionmanager}

Web Crypto API से एन्क्रिप्ट और डिक्रिप्ट करने के काम संभालता है।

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

> `encrypt` JSON में बदली जा सकने वाली कोई भी वैल्यू लेता है (इनपुट पर `JSON.stringify` चलाता है), और `decrypt` सीधी स्ट्रिंग नहीं, असली वैल्यू वापस बनाकर लौटाता है (`Promise<T>`)। कुंजी, सॉल्ट और IV अंदर ही बनते हैं; `generateKey`/`generateSalt`/`generateIV` जैसा कोई सार्वजनिक मेथड नहीं है।

## इंटरफ़ेस {#interfaces}

### EncryptionConfig {#encryptionconfig}

`EncryptionManager` के विकल्प (एल्गोरिदम और कुंजी बनाने के पैरामीटर):

```typescript
interface EncryptionConfig {
  algorithm?: 'AES-GCM' | 'AES-CBC'; // default: 'AES-GCM'
  keyLength?: 128 | 192 | 256;       // AES key length in bits (default: 256)
  iterations?: number;               // PBKDF2 iterations (default: 600000)
  saltLength?: number;               // Salt length in bytes (default: 16)
  keyDerivation?: 'PBKDF2';          // Only PBKDF2 is supported
}
```

> `enabled` और `password` **स्टोरेज के स्तर** के विकल्प हैं; इन्हें `Strata` कंस्ट्रक्टर के `encryption` ब्लॉक में सेट किया जाता है ([Strata के साथ इस्तेमाल](#usage-with-strata) देखें), `EncryptionManager` के `EncryptionConfig` में नहीं।

**एल्गोरिदम:**
- **`AES-GCM`** (डिफ़ॉल्ट): पुष्टि वाला एन्क्रिप्शन (AEAD); GCM का ऑथ टैग एन्क्रिप्ट किए टेक्स्ट के आख़िर में जुड़ता है।
- **`AES-CBC`**: CBC मोड की **पुष्टि Encrypt-then-MAC से होती है**: उसी पासवर्ड से (अलग उद्देश्य के लिए) एक अलग HMAC-SHA256 कुंजी बनती है, `iv ‖ ciphertext` पर HMAC टैग `mac` में रखा जाता है और **डिक्रिप्ट करने से पहले जाँचा जाता है**। इससे CBC में छेड़छाड़ और padding oracle वाली कमी बंद होती है।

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

> **पुराने AES-CBC डेटा के लिए बड़ा बदलाव:** पुष्टि जुड़ने से पहले लिखे AES-CBC डेटा में `mac` नहीं है, और अब पढ़ने पर वह "दोबारा एन्क्रिप्ट करें" वाले साफ़ एरर के साथ विफल होता है। उन वैल्यू को दोबारा एन्क्रिप्ट करें (पुराने बिल्ड से पढ़ें, इससे लिखें) या `AES-GCM` पर ले जाएँ। **डिफ़ॉल्ट `AES-GCM` डेटा पर कोई असर नहीं है।**

## मेथड {#methods}

### encrypt {#encrypt}

JSON में बदली जा सकने वाली किसी भी वैल्यू को तय एल्गोरिदम से एन्क्रिप्ट करता है (डिफ़ॉल्ट AES-GCM, या पुष्टि वाला AES-CBC), कुंजी PBKDF2 से बनती है। वैल्यू पर अंदर `JSON.stringify` चलता है; सॉल्ट और IV हर कॉल पर नए बनते हैं।

```typescript
async encrypt(data: unknown, password: string): Promise<EncryptedData>
```

**पैरामीटर:**
- `data`: जो वैल्यू एन्क्रिप्ट करनी है (JSON में बदली जा सकने वाली कोई भी)
- `password`: एन्क्रिप्शन का पासवर्ड

**क्या लौटता है:** Promise, जिससे एन्क्रिप्ट किए डेटा की संरचना मिलती है

**उदाहरण:**
```typescript
const encrypted = await encryptionManager.encrypt(
  { token: 'sensitive data' },
  'strong-password'
);
```

### decrypt {#decrypt}

`encrypt` के बनाए डेटा को डिक्रिप्ट करता है और असली वैल्यू लौटाता है।

```typescript
async decrypt<T = unknown>(encrypted: EncryptedData, password: string): Promise<T>
```

**पैरामीटर:**
- `encrypted`: एन्क्रिप्ट किए डेटा की संरचना
- `password`: डिक्रिप्शन का पासवर्ड

**क्या लौटता है:** Promise, जिससे असली वैल्यू मिलती है (JSON से वापस बनी)

**एरर:** MAC या पुष्टि की जाँच विफल हो, या पासवर्ड ग़लत हो, तो `EncryptionError`

**उदाहरण:**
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

क्रिप्टोग्राफ़िक रूप से रैंडम पासवर्ड बनाता है (बिना झुकाव वाली रिजेक्शन सैंपलिंग)।

```typescript
generatePassword(length?: number): string
```

### hash {#hash}

इनपुट स्ट्रिंग का SHA-256 हैश हेक्स में लौटाता है।

```typescript
async hash(data: string): Promise<string>
```

## Strata के साथ इस्तेमाल {#usage-with-strata}

### पूरे इंस्टेंस पर एन्क्रिप्शन {#global-encryption}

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

### हर काम पर एन्क्रिप्शन {#per-operation-encryption}

```typescript
await storage.set('key', 'value', {
  encrypt: true,
  encryptionPassword: 'specific-password'
});
```

## सुरक्षा से जुड़ी बातें {#security-considerations}

1. **पासवर्ड की मज़बूती**: मज़बूत पासवर्ड रखें, जो कहीं और इस्तेमाल न हुए हों
2. **कुंजी बनाना**: ज़्यादा इटरेशन = ज़्यादा सुरक्षित, पर धीमा
3. **सॉल्ट**: हमेशा रैंडम सॉल्ट (अपने आप होता है)
4. **IV**: हमेशा रैंडम IV (अपने आप होता है)
5. **HTTPS**: ब्राउज़र में Web Crypto API के लिए ज़रूरी

## प्लैटफ़ॉर्म का सपोर्ट {#platform-support}

एन्क्रिप्शन फ़ीचर हर प्लैटफ़ॉर्म पर **Web Crypto API** (`globalThis.crypto.subtle`) इस्तेमाल करता है; यहाँ नेटिव CryptoKit/Keystore का कोई कोड नहीं है। (नेटिव Keychain/Keystore एक अलग [Secure अडैप्टर](../adapters/capacitor/secure.md) है, जो इस बारे में है कि कुंजियाँ *कहाँ* रहती हैं, न कि सामग्री एन्क्रिप्ट करने वाला यह फ़ीचर।)

| प्लैटफ़ॉर्म | सपोर्ट | क्या इस्तेमाल होता है |
|----------|---------|----------------|
| वेब (ब्राउज़र / Web Worker) | ✅ | `crypto.subtle` |
| Capacitor (iOS/Android webview) | ✅ | `crypto.subtle` |
| Node.js / SSR (Node 24.13+) | ✅ जब `crypto.subtle` उपलब्ध हो | `globalThis.crypto.subtle` |

## एरर संभालना {#error-handling}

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

## यह भी देखें {#see-also}

- [एन्क्रिप्शन गाइड](../../guides/features/encryption.md)
- [एरर के टाइप](../core/errors.md)
- [एन्क्रिप्शन के उन्नत उदाहरण](../../examples/advanced/encryption.md)
