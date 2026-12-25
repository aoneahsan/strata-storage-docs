---
title: "iOS پلیٹ فارم گائیڈ"
topics: [ios, capacitor]
description: "iOS پر Strata Storage: Capacitor پلگ اِن انسٹال اور سیٹ اپ کریں، UserDefaults،‏ Keychain،‏ SQLite اور فائلوں میں سے چنیں، اور اصلی ڈیوائس پر پڑھ کر جانچیں۔"
---

# iOS پلیٹ فارم گائیڈ

Strata Storage کا Capacitor پلگ اِن iOS پر `preferences` (UserDefaults)، `secure` (Keychain)، `sqlite` اور `filesystem` اڈاپٹرز دیتا ہے۔

Strata Storage 5.x،‏ Capacitor 9 اور iOS 16 یا نئے کے لیے ہے۔

## انسٹالیشن {#installation}

```bash
yarn add strata-storage
yarn cap sync ios
```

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
await storage.set('session_token', token, {
  storage: 'secure',
  ttl: 3_600_000,
});
```

یہ فنکشن نیٹو اڈاپٹرز صرف Capacitor ایپ کے اندر رجسٹر کرتا ہے۔ پوری ایپ میں یہی تیار `storage` انسٹنس استعمال کریں۔

## اسٹوریج کا چناؤ {#storage-choices}

| اڈاپٹر | کس کام کے لیے | حد |
|---|---|---|
| `preferences` | ایپ کی چھوٹی سیٹنگز | انکرپٹڈ نہیں؛ `StrataConfig` میں iCloud سنک کا آپشن نہیں |
| `secure` | حساس کی/ویلیو ڈیٹا | `StorageOptions` میں بایومیٹرک تصدیق کے پیغام یا Keychain کی رسائی کی سطح کا آپشن نہیں |
| `sqlite` | ترتیب والا، زیادہ کی/ویلیو ڈیٹا | اوپری سطح کے `Strata` میں ایک ساتھ مکمل ہونے والا `transaction()` API نہیں |
| `filesystem` | فائلوں میں JSON ویلیوز | فولڈر نیٹو اڈاپٹر نے پکا طے کر رکھا ہے |

Capacitor پلگ اِن کی تعریفوں میں Keychain اور UserDefaults کے نچلی سطح کے میتھڈز شامل ہیں، مگر `Strata` کے اڈاپٹر آپشنز App Groups، بایومیٹرک کی شرط، iCloud سنک یا ہر کال کا فولڈر نہیں دیتے۔ ایپ کو ان میں سے کچھ چاہیے تو الگ سے جانچا ہوا نیٹو کوڈ استعمال کریں۔

## جانچ {#verification}

سمولیٹر یا ڈیوائس پر [نیٹو ڈیوائس کے ٹیسٹ](./device-verification.md) چلائیں۔ ایپ زبردستی بند کر کے دوبارہ کھولنے کے بعد ویلیوز دیکھیں، پھر تصدیق کریں کہ ہر اڈاپٹر کون سا نیٹو اسٹوریج راستہ استعمال کر رہا ہے۔ براؤزر کا ٹیسٹ یہ ثابت نہیں کر سکتا کہ Keychain،‏ UserDefaults،‏ SQLite یا فائل سسٹم میں ڈیٹا برقرار رہتا ہے۔

## یہ بھی دیکھیں {#see-also}

- [Capacitor گائیڈ](./capacitor.md)
- [SQLite اڈاپٹر](../../api/adapters/capacitor/sqlite.md)
- [Secure اڈاپٹر](../../api/adapters/capacitor/secure.md)
