---
description: "واجهة التشفير في Strata Storage: ‏EncryptionManager وEncryptionConfig وEncryptedData، ومعها encrypt()‎ وdecrypt()‎ وgeneratePassword()‎ بخياراتها."
---

# مرجع واجهة التشفير

توثيق API لميزة التشفير في Strata Storage.

> **دعم بيئة التشغيل:** يستخدم التشفير Web Crypto API ‏(`crypto.subtle`). وتتطلب الحزمة Node 24.13 أو أحدث للاستخدام في Node/SSR. ينبغي التحقق من `globalThis.crypto.subtle` في بيئة التشغيل المستهدفة قبل الاعتماد على التشفير.

## الفئات {#classes}

### EncryptionManager {#encryptionmanager}

تدير عمليات التشفير وفك التشفير عبر Web Crypto API.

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

> تقبل `encrypt` أي قيمة قابلة للتحويل إلى JSON (وتطبق `JSON.stringify` على المدخل)، وتعيد `decrypt` القيمة الأصلية بعد إعادة بنائها (`Promise<T>`)، لا نصًا خامًا. ويجري اشتقاق المفتاح وsalt وIV داخليًا؛ فلا توجد دوال عامة باسم `generateKey`/`generateSalt`/`generateIV`.

## الواجهات {#interfaces}

### EncryptionConfig {#encryptionconfig}

الخيارات التي يقبلها `EncryptionManager` (معاملات الخوارزمية واشتقاق المفتاح):

```typescript
interface EncryptionConfig {
  algorithm?: 'AES-GCM' | 'AES-CBC'; // default: 'AES-GCM'
  keyLength?: 128 | 192 | 256;       // AES key length in bits (default: 256)
  iterations?: number;               // PBKDF2 iterations (default: 600000)
  saltLength?: number;               // Salt length in bytes (default: 16)
  keyDerivation?: 'PBKDF2';          // Only PBKDF2 is supported
}
```

> `enabled` و`password` خياران على **مستوى التخزين**؛ يُضبطان في كتلة `encryption` في مُنشئ `Strata` (انظر [الاستخدام مع Strata](#usage-with-strata))، لا داخل `EncryptionConfig` الخاصة بـ `EncryptionManager`.

**الخوارزميات:**
- **`AES-GCM`** (الافتراضية): تشفير مع مصادقة (AEAD)؛ يُلحق وسم المصادقة في GCM بالنص المشفّر.
- **`AES-CBC`**: وضع CBC **مُصادَق عليه بطريقة Encrypt-then-MAC**: يُشتق مفتاح HMAC-SHA256 منفصل (بفصل النطاق) من كلمة المرور نفسها، ويُخزَّن وسم HMAC على `iv ‖ ciphertext` في `mac` و**يُتحقق منه قبل فك التشفير**. ويسد ذلك ثغرة قابلية التعديل وpadding oracle في CBC.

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

> **تغيير غير متوافق لبيانات AES-CBC القديمة:** النصوص المشفّرة بـ AES-CBC قبل إضافة المصادقة لا تحمل `mac`، وتفشل الآن عند القراءة بخطأ واضح يطلب إعادة التشفير. ينبغي إعادة تشفير تلك القيم (بقراءتها بنسخة أقدم وكتابتها بهذه) أو نقلها إلى `AES-GCM`. **ولا تتأثر بيانات `AES-GCM`، وهي الافتراضية.**

## الدوال {#methods}

### encrypt {#encrypt}

تشفّر أي قيمة قابلة للتحويل إلى JSON بالخوارزمية المضبوطة (AES-GCM افتراضيًا، أو AES-CBC مع مصادقة) مع اشتقاق المفتاح بـ PBKDF2. تُحوَّل القيمة داخليًا بـ `JSON.stringify`؛ ويُولَّد salt وIV لكل استدعاء.

```typescript
async encrypt(data: unknown, password: string): Promise<EncryptedData>
```

**المعاملات:**
- `data`: القيمة المطلوب تشفيرها (أي قيمة قابلة للتحويل إلى JSON)
- `password`: كلمة مرور التشفير

**القيمة المعادة:** ‏Promise ينتهي إلى بنية البيانات المشفّرة

**مثال:**
```typescript
const encrypted = await encryptionManager.encrypt(
  { token: 'sensitive data' },
  'strong-password'
);
```

### decrypt {#decrypt}

تفك تشفير البيانات التي أنتجتها `encrypt`، وتعيد القيمة الأصلية بعد إعادة بنائها.

```typescript
async decrypt<T = unknown>(encrypted: EncryptedData, password: string): Promise<T>
```

**المعاملات:**
- `encrypted`: بنية البيانات المشفّرة
- `password`: كلمة مرور فك التشفير

**القيمة المعادة:** ‏Promise ينتهي إلى القيمة الأصلية (بعد إعادة بنائها من JSON)

**ترمي:** ‏`EncryptionError` إذا فشل فحص MAC أو المصادقة أو كانت كلمة المرور خاطئة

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

تولّد كلمة مرور عشوائية بمستوى تشفيري (أخذ عينات بالرفض دون انحياز).

```typescript
generatePassword(length?: number): string
```

### hash {#hash}

تعيد تجزئة SHA-256 للنص المدخل بالترميز الست عشري.

```typescript
async hash(data: string): Promise<string>
```

## الاستخدام مع Strata {#usage-with-strata}

### التشفير العام {#global-encryption}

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

### التشفير لكل عملية {#per-operation-encryption}

```typescript
await storage.set('key', 'value', {
  encrypt: true,
  encryptionPassword: 'specific-password'
});
```

## اعتبارات الأمان {#security-considerations}

1. **قوة كلمة المرور**: استخدام كلمات مرور قوية وفريدة
2. **اشتقاق المفتاح**: تكرارات أكثر تعني أمانًا أعلى وسرعة أقل
3. **Salt**: استخدام قيم عشوائية دائمًا (يحدث تلقائيًا)
4. **IV**: استخدام قيم عشوائية دائمًا (يحدث تلقائيًا)
5. **HTTPS**: مطلوب لـ Web Crypto API في المتصفحات

## دعم المنصات {#platform-support}

تستخدم ميزة التشفير **Web Crypto API** ‏(`globalThis.crypto.subtle`) على كل منصة؛ ولا يوجد هنا مسار شيفرة أصلي عبر CryptoKit أو Keystore. (Keychain/Keystore الأصلي هو [محوّل Secure](../adapters/capacitor/secure.md) المنفصل، وهو يخص *مكان* حفظ المفاتيح، لا ميزة تشفير المحتوى هذه.)

| المنصة | الدعم | التنفيذ |
|----------|---------|----------------|
| الويب (متصفح / Web Worker) | ✅ | `crypto.subtle` |
| Capacitor ‏(webview على iOS/Android) | ✅ | `crypto.subtle` |
| Node.js / SSR ‏(Node 24.13+) | ✅ عند توفر `crypto.subtle` | `globalThis.crypto.subtle` |

## معالجة الأخطاء {#error-handling}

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

## انظر أيضًا {#see-also}

- [دليل التشفير](../../guides/features/encryption.md)
- [أنواع الأخطاء](../core/errors.md)
- [أمثلة تشفير متقدمة](../../examples/advanced/encryption.md)
