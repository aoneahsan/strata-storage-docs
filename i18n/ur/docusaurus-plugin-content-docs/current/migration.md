---
title: "Strata Storage کی مائیگریشن گائیڈ"
sidebar_position: 9
topics: [migration, capacitor, web]
description: "Strata Storage کے موجودہ سیٹ اپ پر آئیں: ویب پر defineStorage()‎، ضرورت پر Capacitor اڈاپٹرز، موجودہ کیز کا کیا ہوتا ہے، اور جانچ کیسے کریں۔"
---

# Strata Storage کی مائیگریشن گائیڈ

مرکزی پیکیج `Strata` کلاس ایکسپورٹ کرتا ہے، مگر `new Strata()` **کسی رجسٹر شدہ اڈاپٹر کے بغیر** شروع ہوتا ہے۔ معیاری ویب سیٹ کے لیے `defineStorage()` استعمال کریں، یا اسٹوریج کے میتھڈز کال کرنے سے پہلے اڈاپٹرز خود رجسٹر کریں۔ نیٹو اڈاپٹرز `strata-storage/capacitor` انٹری پوائنٹ میں ہیں۔

## 4.x سے 5.0 پر {#from-4x-to-50}

**4.x بند ہو چکا ہے اور اس کی مزید کوئی ریلیز نہیں آئے گی۔** 5.x استعمال کریں۔

**ناکام ریڈ ایرر دیتا ہے۔** چاروں نیٹو اسٹورز، `localStorage`، `sessionStorage` اور Cache API پر `get()` پہلے دونوں صورتوں میں `null` لوٹاتا تھا: جب کچھ محفوظ نہ ہو، اور جب ریڈ ناکام ہو۔ اب ناکامی پر نیا `StorageReadError` آتا ہے (`code: 'STORAGE_READ_FAILED'`)؛ `null` کا مطلب ہے کہ کچھ محفوظ نہیں۔ آپ `null` کو “سائن آؤٹ” سمجھتے ہیں تو اب کلیدوں کا اسٹور لاک ہونے پر لوگ سائن آؤٹ نہیں ہوتے۔

```typescript
import { StorageReadError } from 'strata-storage';

try {
  const session = await storage.get('session', { storage: 'secure' });
  if (session === null) showSignIn();
} catch (error) {
  if (error instanceof StorageReadError) retryLater();
  else throw error;
}
```

**`secure` کبھی بغیر انکرپشن والے اسٹور پر نہیں جاتا۔** `defaultStorages: ['secure', 'localStorage']` ہو اور کوئی نیٹو اڈاپٹر رجسٹر نہ ہو تو 4.x ویلیو `localStorage` میں لکھ دیتا تھا۔ 5.0 ایرر دیتا ہے۔ صرف براؤزرز میں اجازت دینی ہو تو `allowInsecureFallback: 'web'` رکھیں، اور ہر جگہ دینی ہو تو `true`۔ فہرست کا کوئی اور اسٹور جو رجسٹر نہ ہوا ہو، پہلے کی طرح چھوڑ دیا جاتا ہے، کنسول میں ایک انتباہ کے ساتھ۔

```typescript
const storage = defineStorage({
  defaultStorages: ['secure', 'localStorage'],
  allowInsecureFallback: 'web',
});
await registerCapacitorAdapters(storage);
```

**بنا بنایا `storage` اب `strata-storage/default` میں ہے،** `ensureInitialized` اور ڈیفالٹ ایکسپورٹ سمیت۔ `strata-storage` امپورٹ کرنے سے اب انسٹنس نہیں بنتا۔ اس سے ایک چھوٹا ایکسپورٹ لینے کا خرچ gzip کے بعد 0.3 kB ہے، جو پہلے 20.4 kB تھا۔ `defineStorage()` کال کرنے والی ایپ میں ویب اڈاپٹرز اب بھی آتے ہیں، اور وہ 0.9 kB بڑھتی ہے۔

```diff
- import { storage } from 'strata-storage';
+ import { storage } from 'strata-storage/default';
```

**`strata-storage/capacitor` اب `@capacitor/core` خود امپورٹ کرتا ہے۔** پہلے یہ پلگ اِن کو `window.Capacitor` پر ڈھونڈتا تھا، جو تبھی ہوتا ہے جب ایپ `@capacitor/core` لوڈ کر چکی ہو۔ اس سے پہلے ہر نیٹو اسٹور خود کو ہمیشہ کے لیے غیر دستیاب بتا دیتا تھا۔

**پلگ اِن کا براؤزر والا ورژن اب `secure` نہیں دیتا۔** وہ یہ ویلیوز بغیر انکرپشن کے IndexedDB میں رکھتا تھا۔

**Android کی انکرپشن اب Android Keystore میں رکھی کلیدیں استعمال کرتی ہے** (اندراج کے لیے AES-256-GCM، ان کے ناموں کے لیے HMAC-SHA256)،‏ Jetpack کے متروک `EncryptedSharedPreferences` کی جگہ۔ 4.x کی لکھی ہوئی ہر ویلیو پہلی بار پڑھے جانے پر نئی فائل میں جاتی ہے؛ پرانی کاپی تبھی ہٹتی ہے جب نئی ڈسک پر آ چکی ہو۔ Gradle کا متروک ہونے والا نوٹ اب نہیں آتا۔ آپ کا اپنا نیٹو کوڈ پرانی فائل براہِ راست کھولتا ہے تو وہ ویلیوز اب Strata کے ذریعے پڑھیں۔

## ویب کا سیٹ اپ {#web-setup}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await storage.set('draft', { title: 'First draft' });
const draft = await storage.get<{ title: string }>('draft');
```

یہ فنکشن ویب اڈاپٹرز رجسٹر کرتا ہے اور پہلے کام پر شروع ہوتا ہے۔ `initialize()` خود کال کرنا اختیاری ہے۔ خود بنائے ہوئے `new Strata()` میں استعمال سے پہلے `registerWebAdapters(storage)` یا `storage.registerAdapter(...)` کال کرنا ضروری ہے۔

## Capacitor کا سیٹ اپ {#capacitor-setup}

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
```

`registerCapacitorAdapters()` نیٹو Capacitor پلیٹ فارم پر Preferences،‏ SQLite،‏ Secure اور Filesystem رجسٹر کرتا ہے، پھر انسٹنس کو تازہ کرتا ہے۔ براؤزر میں یہ کوئی نیٹو اڈاپٹر رجسٹر نہیں کرتا۔ اسے پیکیج کے مرکزی راستے سے نہیں، Capacitor والے ذیلی راستے سے امپورٹ کریں۔

## موجودہ کیز {#existing-keys}

ویب کے `localStorage` اور `sessionStorage` اڈاپٹرز اب اصل کی پر `strata:` کا سابقہ لگا کر لکھتے ہیں۔ لائبریری اپنے پرانے، بغیر سابقے والے ریپر پڑھتے وقت اپنا سکتی ہے۔ کوئی بیرونی اسکرپٹ Strata کے لوڈ ہونے سے پہلے اصل کی براہِ راست پڑھتا ہے تو `keyPrefix: false` کنفیگر کریں اور اپ گریڈ سے پہلے وہ اسکرپٹ جانچیں؛ کیز کی پہچان کا طریقہ [کنفیگریشن](./configuration.md#key-ownership) میں ہے۔

## مائیگریشن کی تصدیق کریں {#verify-the-migration}

1. پیکیج کے موجودہ ایکسپورٹس کے ساتھ بلڈ کریں اور ہر خود بنائے ہوئے `new Strata()` انسٹنس میں دیکھیں کہ اڈاپٹرز رجسٹر ہوتے ہیں۔
2. اپ گریڈ سے پہلے کی کوئی معلوم کی پڑھیں، نئی ویلیو لکھیں، ری لوڈ کریں اور اسے واپس پڑھیں۔
3. iOS اور Android پر نیٹو پراجیکٹ sync کریں اور [ڈیوائس پر جانچ کی گائیڈ](./guides/platforms/device-verification.md) چلائیں۔ براؤزر کے ٹیسٹ نیٹو اسٹوریج کا برقرار رہنا ثابت نہیں کر سکتے۔
