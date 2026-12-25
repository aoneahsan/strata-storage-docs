---
title: "Android پلیٹ فارم گائیڈ"
topics: [android, capacitor]
description: "Android پر Strata Storage: Capacitor پلگ اِن انسٹال اور سیٹ اپ کریں، preferences،‏ secure،‏ sqlite اور filesystem میں سے چنیں، اور ڈیوائس پر پڑھ کر جانچیں۔"
---

# Android پلیٹ فارم گائیڈ

Strata Storage کا Capacitor پلگ اِن Android پر `preferences` (SharedPreferences)، `secure` (انکرپٹڈ preferences)، `sqlite` اور `filesystem` اڈاپٹرز دیتا ہے۔

## انسٹالیشن {#installation}

```bash
yarn add strata-storage
yarn cap sync android
```

Strata Storage 5.x،‏ Capacitor 9 کے لیے ہے۔ اس کی Android لائبریری API 37 پر کمپائل ہوتی ہے اور اسے API 26 یا نیا چاہیے۔ `secure` اڈاپٹر AES-256-GCM سے، Android Keystore میں رکھی کلیدوں کے ساتھ انکرپٹ کرتا ہے؛ 4.x کی لکھی ہوئی ہر ویلیو پہلی بار پڑھے جانے پر نئی فائل میں چلی جاتی ہے۔ لائبریری R8 کے ضروری اصول ساتھ لاتی ہے۔ target SDK آپ کی ایپ خود طے کرتی ہے؛ ریلیز سے پہلے ملی ہوئی (merged) کنفیگریشن دیکھ لیں۔

## نیٹو سیٹ اپ {#native-setup}

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: ['sqlite', 'preferences', 'memory'],
});
await registerCapacitorAdapters(storage);

await storage.set('theme', 'dark', { storage: 'preferences' });
await storage.set('draft:1', { title: 'First draft' }, { storage: 'sqlite' });
await storage.set('token', token, { storage: 'secure' });
```

نیٹو اڈاپٹرز کے لیے چلتی ہوئی Capacitor Android ایپ چاہیے۔ Filesystem اڈاپٹر ایپ کا اندرونی فولڈر استعمال کرتا ہے، اس لیے اس API کو بیرونی اسٹوریج کی وسیع اجازتیں نہیں چاہییں۔ ان کاموں کے لیے `MANAGE_EXTERNAL_STORAGE` یا پرانی read/write اجازتیں شامل نہ کریں۔

## اسٹوریج کا چناؤ {#storage-choices}

| اڈاپٹر | کس کام کے لیے | حد |
|---|---|---|
| `preferences` | ایپ کی چھوٹی سیٹنگز | انکرپٹڈ نہیں |
| `secure` | حساس کی/ویلیو ڈیٹا | `StorageOptions` میں بایومیٹرک تصدیق کے پیغام کا آپشن نہیں |
| `sqlite` | ترتیب والا، زیادہ کی/ویلیو ڈیٹا | اوپری سطح کے `Strata` میں ایک ساتھ مکمل ہونے والا `transaction()` API نہیں |
| `filesystem` | ہر کی کے لیے فائل میں ایک JSON ویلیو | ہر کال پر فولڈر کا آپشن نہیں |

کنفیگریشن کے فیلڈز `adapters.preferences` اور `adapters.secure` صرف true/false لیتے ہیں۔ `directory`، `allowBackup`، `keyAlias` اور `userAuthenticationRequired` جیسے ہر کال کے آپشنز عوامی TypeScript API میں نہیں ہیں۔ Android کے بیک اپ کا اصول Strata کے `set()` آپشن سے نہیں، اپنی ایپ کی نیٹو کنفیگریشن میں طے کریں۔

## جانچ {#verification}

پیکیج sync کرنے کے بعد [نیٹو ڈیوائس کے ٹیسٹ](./device-verification.md) چلائیں۔ ڈیوائس یا ایمولیٹر پر پڑھنا/لکھنا، زبردستی بند کرنے کے بعد ڈیٹا کا رہنا، SQLite اسٹورز کی علیحدگی اور فائل والے کام جانچیں۔ ویب براؤزر میں نیٹو برج استعمال ہی نہیں ہوتا۔

## یہ بھی دیکھیں {#see-also}

- [Capacitor گائیڈ](./capacitor.md)
- [SQLite اڈاپٹر](../../api/adapters/capacitor/sqlite.md)
- [Secure اڈاپٹر](../../api/adapters/capacitor/secure.md)
