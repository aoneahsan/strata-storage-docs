---
title: "Capacitor پلیٹ فارم گائیڈ"
topics: [capacitor, ios, android]
description: "Capacitor ایپ میں Strata Storage: نیٹو preferences،‏ sqlite،‏ secure اور filesystem اڈاپٹرز strata-storage/capacitor سے رجسٹر کریں، پھر انہیں جانچیں۔"
---

# Capacitor پلیٹ فارم گائیڈ

Strata Storage کے مرکزی انٹری پوائنٹ میں ویب اڈاپٹرز آتے ہیں۔ نیٹو `preferences`، `sqlite`، `secure` اور `filesystem` اڈاپٹرز ضرورت پر `strata-storage/capacitor` سے شامل کیے جاتے ہیں۔

Strata Storage 5.x،‏ Capacitor 9 کے لیے ہے۔ نیٹو پلگ اِن کو Android API 26 یا نیا اور iOS 16 یا نیا چاہیے۔

## انسٹالیشن {#installation}

```bash
yarn add strata-storage @capacitor/core
yarn cap sync
```

پیکیج انسٹال کرنے کے بعد اپنی ایپ کے نیٹو پراجیکٹس بلڈ اور sync کریں۔ نیٹو پلگ اِن صرف Capacitor کی iOS یا Android ایپ کے اندر چلتا ہے۔

## بنیادی سیٹ اپ {#basic-setup}

```typescript
import { Capacitor } from '@capacitor/core';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: Capacitor.isNativePlatform()
    ? ['sqlite', 'preferences', 'memory']
    : ['indexedDB', 'localStorage', 'memory'],
});
await registerCapacitorAdapters(storage);

await storage.set('draft', { title: 'First draft' });
const draft = await storage.get<{ title: string }>('draft');
```

`defineStorage()` ویب اڈاپٹرز رجسٹر کرتا ہے۔ `registerCapacitorAdapters()` نیٹو پلیٹ فارم پر نیٹو اڈاپٹرز شامل کر کے انسٹنس کو تازہ کرتا ہے؛ براؤزر میں یہ انہیں رجسٹر کیے بغیر لوٹ آتا ہے۔ اسے پہلے نیٹو کام سے پہلے کال کریں۔ ہر اسکرین کے لیے الگ انسٹنس بنانے کے بجائے پوری ایپ میں ایک تیار انسٹنس استعمال کریں۔

## پلیٹ فارم پہچاننا {#platform-detection}

```typescript
import { Capacitor } from '@capacitor/core';

const platform = Capacitor.getPlatform(); // 'web', 'ios' or 'android'
const native = Capacitor.isNativePlatform();
```

ویلیو کو کسی خاص اسٹوریج کی ضرورت ہو تو اڈاپٹر کا نام دیں:

```typescript
await storage.set('theme', 'dark', { storage: 'preferences' });
await storage.set('session_token', token, { storage: 'secure', ttl: 3_600_000 });
```

`storage` کا آپشن رجسٹر شدہ اڈاپٹر چنتا ہے۔ اس سے `preferences` براؤزر میں دستیاب نہیں ہو جاتا۔ مشترکہ کوڈ کے لیے `defaultStorages` کی فہرست میں ویب کے متبادل رکھیں، اور نام دے کر چنے ہوئے ہر نیٹو راستے کو ڈیوائس پر جانچیں۔

## نیٹو اڈاپٹرز کی کنفیگریشن {#native-adapter-configuration}

`StrataConfig.adapters.preferences` اور `.secure` صرف true/false لیتے ہیں۔ اوپری سطح کے `StorageOptions` میں بایومیٹرک تصدیق کا پیغام، ہر کال کا فائل سسٹم فولڈر یا Android کی preferences فائل کا نام دینے کا آپشن نہیں ہے۔ الگ SQLite ڈیٹابیسز کے لیے الگ `SqliteAdapter` انسٹنس بنائیں، ہر ایک کو اس کے اپنے `Strata` انسٹنس پر رجسٹر کریں، پھر `refreshAdapters()` کال کریں؛ [SQLite اڈاپٹر کا حوالہ](../../api/adapters/capacitor/sqlite.md) دیکھیں۔

## ٹیسٹنگ {#testing}

[ڈیوائس پر جانچ کی گائیڈ](./device-verification.md) iOS اور Android دونوں پر چلائیں۔ براؤزر کا ٹیسٹ ویب اڈاپٹرز اور پلگ اِن کے متبادل کو آزماتا ہے، نیٹو اسٹوریج کو نہیں۔ نیٹو کوڈ بدلنے کے بعد، جانچنے سے پہلے ایپ کو sync کر کے دوبارہ بلڈ کریں۔

## یہ بھی دیکھیں {#see-also}

- [Android گائیڈ](./android.md)
- [iOS گائیڈ](./ios.md)
- [ویب گائیڈ](./web.md)
- [کئی اسٹوریجز کی مثالیں](../../examples/multi-storage.md)
