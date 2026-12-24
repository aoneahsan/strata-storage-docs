---
description: "Strata Storage کی ویلیوز Web Crypto سے انکرپٹ کریں: انسٹنس پر انکرپشن آن کریں، پاس ورڈ ہر کال پر یا انسٹنس پر دیں، اور صرف ضرورت کی چیزیں انکرپٹ کریں۔"
---

# انکرپشن کی مثالیں

Strata انکرپٹڈ ویلیوز کے لیے Web Crypto استعمال کرتا ہے۔ انکرپشن آن کر کے انسٹنس بنائیں، پھر پاس ورڈ ہر کام پر یا انسٹنس پر دیں۔ سادہ `defineStorage()` انسٹنس انکرپشن مینیجر شروع نہیں کرتا، چاہے بعد کا کوئی `set()`، `encrypt: true` ہی کیوں نہ دے۔

## بنیادی انکرپشن {#basic-encryption}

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

ویلیو ڈی کرپٹ کرنے کے لیے پاس ورڈ دوبارہ دستیاب ہونا چاہیے۔ اسے کوڈ میں نہ لکھیں اور انکرپٹ کیے ہوئے ڈیٹا کے پاس محفوظ نہ کریں۔

## پورے انسٹنس پر انکرپشن {#global-encryption}

```typescript
const storage = defineStorage({
  encryption: { enabled: true, password },
});

await storage.set('private-draft', { text: 'A draft' });
const draft = await storage.get('private-draft');
```

کنفیگر کیا ہوا پاس ورڈ اس انسٹنس کے انکرپٹڈ کاموں پر لاگو ہوتا ہے۔ اس کی حفاظت کال کرنے والی ایپ میں کریں۔

## چن کر انکرپٹ کرنا {#selective-encryption}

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

انکرپشن پورے انسٹنس پر آن ہو تو جان بوجھ کر سادہ رکھی جانے والی ہر لکھائی پر `encrypt: false` دیں۔

## پاس ورڈ سنبھالنا {#password-management}

کھولنے کا مرحلہ ایپ کا اپنا رکھیں۔ جانچ والی ویلیو نہ ملے تو اسے کامیاب نہ سمجھیں۔ مثلاً صارف پہلی بار پاس ورڈ رکھے تو ایک نشانی بنائیں، پھر بعد میں ہر بار اسی نشانی کا ہونا لازمی کریں:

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

یہ دیکھتا ہے کہ دیا گیا پاس ورڈ نشانی کو ڈی کرپٹ کرتا ہے یا نہیں۔ یہ ایک مقامی مثال ہے، اکاؤنٹ کی تصدیق کا نظام نہیں۔

## کلید بنانا {#key-derivation}

Strata دیے گئے پاس ورڈ سے PBKDF2 کے ذریعے انکرپشن کلید بناتا ہے۔ `encryption` کی کنفیگریشن `iterations`، `saltLength`، `keyLength` اور `algorithm` لیتی ہے۔ ہر انکرپٹڈ لکھائی کے لیے نیا سالٹ بنتا ہے، اس لیے ایپ کو پاس ورڈ کا ہیش خود بنانے کی ضرورت نہیں۔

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

## انکرپٹڈ فائل اسٹوریج {#encrypted-file-storage}

`File` براؤزر کے زندہ آبجیکٹ کی شکل میں محفوظ نہیں ہوتی۔ لکھنے سے پہلے اس کے بائٹس کو ایسی ویلیو میں بدلیں جو سیریلائز ہو سکے، اور سائز چنے ہوئے اڈاپٹر کے کوٹے کے اندر رکھیں:

```typescript
const bytes = new Uint8Array(await file.arrayBuffer());
await storage.set(`file:${file.name}`, Array.from(bytes), {
  storage: 'indexedDB',
  encrypt: true,
  encryptionPassword: password,
});
```

## فارم کا محفوظ ڈیٹا {#secure-form-data}

```typescript
async function saveDraft(formId: string, value: unknown, password: string) {
  await storage.set(`form:${formId}`, value, {
    encrypt: true,
    encryptionPassword: password,
    ttl: 3_600_000,
  });
}
```

پاس ورڈ بعد میں پڑھنے کے لیے دستیاب رکھیں، اور صارف ڈرافٹ چھوڑ دے تو اسے ہٹا دیں۔

## یہ بھی دیکھیں {#see-also}

- [انکرپشن گائیڈ](../guides/features/encryption.md)
- [انکرپشن API](../api/features/encryption.md)
