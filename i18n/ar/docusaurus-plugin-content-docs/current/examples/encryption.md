---
description: "تشفير قيم Strata Storage بـ Web Crypto: تفعيل التشفير على المثيل، وتوفير كلمة المرور لكل استدعاء أو لكل مثيل، وتشفير ما يحتاج إلى ذلك فقط."
---

# أمثلة التشفير

يستخدم Strata ‏Web Crypto للقيم المشفّرة. يُنشأ مثيل مع تفعيل التشفير، ثم تُوفَّر كلمة مرور على مستوى العملية أو المثيل. ومثيل `defineStorage()` البسيط لا يهيئ مدير التشفير، حتى لو مررت `set()` لاحقة `encrypt: true`.

## تشفير أساسي {#basic-encryption}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ encryption: { enabled: true } });
const password = await askUserForPassword();

await storage.set('private-draft', { text: 'A draft' }, {
  encryptionPassword: password,
});
const draft = await storage.get<{ text: string }>('private-draft', {
  encryptionPassword: password,
});
```

يجب أن تكون كلمة المرور متاحة من جديد لفك تشفير القيمة. لا ينبغي كتابتها في الشيفرة ولا حفظها بجوار البيانات المشفّرة.

## التشفير العام {#global-encryption}

```typescript
const storage = defineStorage({
  encryption: { enabled: true, password },
});

await storage.set('private-draft', { text: 'A draft' });
const draft = await storage.get('private-draft');
```

تنطبق كلمة المرور المضبوطة على العمليات المشفّرة في ذلك المثيل. وحمايتها مسؤولية التطبيق المستدعي.

## تشفير انتقائي {#selective-encryption}

```typescript
const storage = defineStorage({ encryption: { enabled: true } });

await storage.set('theme', 'dark', { encrypt: false });
await storage.set('private-draft', draft, {
  encrypt: true,
  encryptionPassword: password,
});

const savedTheme = await storage.get('theme');
const savedDraft = await storage.get('private-draft', {
  encryptionPassword: password,
});
```

عند تفعيل التشفير العام، تحتاج كل كتابة يُقصد تركها بلا تشفير إلى `encrypt: false`.

## إدارة كلمات المرور {#password-management}

تُستخدم خطوة فتح يملكها التطبيق. ولا يصح اعتبار غياب قيمة التحقق فتحًا ناجحًا. مثلًا، تُنشأ علامة بعد أن يضع المستخدم كلمة مرور لأول مرة، ثم تُشترط تلك العلامة في مرات الفتح التالية:

```typescript
const storage = defineStorage({ encryption: { enabled: true } });

async function createPassword(password: string): Promise<void> {
  await storage.set('_verification', 'ready', { encryptionPassword: password });
}

async function unlock(password: string): Promise<boolean> {
  try {
    return await storage.get<string>('_verification', {
      encryptionPassword: password,
    }) === 'ready';
  } catch {
    return false;
  }
}
```

يفحص هذا هل تفك كلمة المرور المدخلة تشفير العلامة. وهو مثال محلي، لا نظام مصادقة للحسابات.

## اشتقاق المفتاح {#key-derivation}

يشتق Strata مفتاح التشفير من كلمة المرور المدخلة بخوارزمية PBKDF2. ويقبل إعداد `encryption` ‏`iterations` و`saltLength` و`keyLength` و`algorithm`. ويولّد salt جديدًا لكل كتابة مشفّرة، فلا يحتاج التطبيق إلى حساب تجزئة كلمة المرور بنفسه.

```typescript
const storage = defineStorage({
  encryption: {
    enabled: true,
    iterations: 600_000,
    saltLength: 16,
    keyLength: 256,
    algorithm: 'AES-GCM',
  },
});
```

## تخزين ملفات مشفّرة {#encrypted-file-storage}

لا يُخزَّن `File` ككائن حي من كائنات المتصفح. تُحوَّل بايتاته إلى قيمة قابلة للتحويل إلى نص قبل الكتابة، مع مراعاة حصة المحوّل المختار:

```typescript
const bytes = new Uint8Array(await file.arrayBuffer());
await storage.set(`file:${file.name}`, Array.from(bytes), {
  storage: 'indexedDB',
  encrypt: true,
  encryptionPassword: password,
});
```

## بيانات نماذج آمنة {#secure-form-data}

```typescript
async function saveDraft(formId: string, value: unknown, password: string) {
  await storage.set(`form:${formId}`, value, {
    encrypt: true,
    encryptionPassword: password,
    ttl: 3_600_000,
  });
}
```

ينبغي إبقاء كلمة المرور متاحة لقراءة لاحقة، وإزالة المسودة عندما يتخلى عنها المستخدم.

## انظر أيضًا {#see-also}

- [دليل التشفير](../guides/features/encryption.md)
- [واجهة التشفير](../api/features/encryption.md)
