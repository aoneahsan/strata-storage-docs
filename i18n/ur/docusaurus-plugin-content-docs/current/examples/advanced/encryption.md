---
description: "Strata Storage کی انکرپشن کی مثالیں: انسٹنس پر AES-GCM آن کرنا، صرف ضرورت والی کیز انکرپٹ کرنا، رن ٹائم پر پاس ورڈ سنبھالنا اور اچھے طریقے۔"
---

# انکرپشن کی ایڈوانسڈ مثالیں

Strata کا انکرپشن مینیجر تبھی چلتا ہے جب انسٹنس پر `encryption.enabled: true` ہو۔ اس کنفیگریشن کے بغیر والے انسٹنس پر `encrypt: true` دینے سے انکرپشن آن نہیں ہوتی۔ یہ مثالیں اے سنکرونس API اور کال کرنے والی ایپ کا دیا ہوا پاس ورڈ استعمال کرتی ہیں۔

## بنیادی انکرپشن {#basic-encryption}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ encryption: { enabled: true } });
const password = await askUserForPassword();

await storage.set('private-draft', { text: 'First draft' }, {
  encryptionPassword: password,
});
const draft = await storage.get<{ text: string }>('private-draft', {
  encryptionPassword: password,
});
```

اصل پاس ورڈ سورس کوڈ میں نہ لکھیں اور اسے انکرپٹ کیے ہوئے ڈیٹا کے پاس محفوظ نہ کریں۔

## کنفیگریشن کے آپشنز {#configuration-options}

```typescript
const storage = defineStorage({
  encryption: {
    enabled: true,
    algorithm: 'AES-GCM',
    keyLength: 256,
    iterations: 600_000,
    saltLength: 16,
  },
});
```

پیکیج ہر انکرپٹڈ لکھائی کے لیے نیا سالٹ اور IV بناتا ہے۔ `keySize` اور اپنا لکھا ہوا `salt` کنفیگریشن کے آپشنز نہیں ہیں۔ بعد میں پڑھنے کے لیے صارف کا وہی پاس ورڈ رکھیں؛ ڈی کرپٹ کرنے کے لیے درکار سالٹ اور دہرائیوں کی تعداد ہر ریکارڈ کے ساتھ ہوتی ہے۔

## پلیٹ فارم کے حساب سے انکرپشن {#platform-specific-encryption}

Web Crypto والی انکرپشن کنفیگر کیے ہوئے Strata انسٹنس سے چلتی ہے۔ Capacitor ایپ اس کی جگہ رجسٹر کرنے کے بعد نیٹو `secure` اڈاپٹر استعمال کر سکتی ہے:

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage();
await registerCapacitorAdapters(storage);
await storage.set('session_token', token, { storage: 'secure' });
```

نیٹو رویے کو iOS اور Android کی ڈیوائس پر جانچنا ضروری ہے۔ اس API میں نہ بایومیٹرک تصدیق کا پیغام ہے، نہ ہر کال پر Keychain کی رسائی کی سطح کی سیٹنگ۔

## چن کر انکرپٹ کرنا {#selective-encryption}

```typescript
const storage = defineStorage({ encryption: { enabled: true } });

await storage.set('theme', 'dark', { encrypt: false });
await storage.set('private-draft', draft, {
  encrypt: true,
  encryptionPassword: password,
});
```

کنفیگر کیا ہوا انسٹنس ڈیفالٹ طور پر ہر لکھائی انکرپٹ کرتا ہے، اس لیے جس ویلیو کو جان بوجھ کر سادہ رکھنا ہو، اس پر `encrypt: false` دیں۔

## کلیدیں سنبھالنا {#key-management}

انکرپٹڈ ویلیو پڑھنے کے لیے پاس ورڈ دوبارہ دینا پڑتا ہے۔ ایپ سے وہ کھو جائے تو Strata اس ویلیو کو ڈی کرپٹ نہیں کر سکتا۔ پاس ورڈ کی ریکوری اکاؤنٹ یا صارف کے مرحلے پر چھوڑیں؛ پیکیج پاس ورڈ کی نقل رکھنے کی کوئی سروس نہیں دیتا۔

```typescript
try {
  const draft = await storage.get('private-draft', {
    encryptionPassword: password,
  });
  // Use draft only after the read succeeds.
} catch {
  // Show a local recovery path without logging the password or value.
}
```

## عملی مثالیں {#real-world-examples}

نجی ڈرافٹ کے لیے ایسی اسٹوریج چنیں جس میں کافی جگہ ہو، اور کام کی میعاد رکھیں:

```typescript
await storage.set('draft:123', draft, {
  storage: 'indexedDB',
  encrypt: true,
  encryptionPassword: password,
  ttl: 86_400_000,
});
```

صرف اس وجہ سے کہ مقامی انکرپشن موجود ہے، کارڈ نمبر یا سرور کی تصدیق کا راز محفوظ نہ کریں۔ یہ کام اسی سروس کے پاس رہنے دیں جس کی یہ ذمہ داری ہے۔

## اچھے طریقے {#best-practices}

- پہلی انکرپٹڈ لکھائی سے پہلے انسٹنس پر انکرپشن آن کریں۔
- اے سنکرونس API استعمال کریں؛ سنکرونس ریڈ اور رائٹ انکرپٹ یا ڈی کرپٹ نہیں کر سکتے۔
- پاس ورڈ پیکیج کے باہر سے دیں اور وہیں اس کی حفاظت کریں۔
- جس جس پلیٹ فارم پر چلانا ہو، وہاں لکھ کر واپس پڑھیں اور جانچیں۔
- ڈیوائس پر رہنے والی لاگ اِن معلومات کے لیے نیٹو `secure` اڈاپٹر تبھی استعمال کریں جب اس کا نیٹو راستہ جانچ چکے ہوں۔

## یہ بھی دیکھیں {#see-also}

- [انکرپشن گائیڈ](../../guides/features/encryption.md)
- [انکرپشن API](../../api/features/encryption.md)
- [انکرپشن کی بنیادی مثالیں](../encryption.md)
