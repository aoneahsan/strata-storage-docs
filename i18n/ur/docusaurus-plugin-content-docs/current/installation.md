---
title: "Strata Storage انسٹال کریں"
sidebar_position: 2
topics: [installation, capacitor]
description: "Strata Storage 5.0.1 کو Node 24.13 یا نئے کے ساتھ انسٹال کریں، براؤزر میں لکھ کر جانچیں، پھر ضرورت پر فریم ورک، Capacitor اڈاپٹرز یا Firebase شامل کریں۔"
---

# انسٹالیشن

Strata Storage 5.0.1 کے لیے ڈویلپمنٹ کے ماحول میں Node 24.13 یا نیا چاہیے، اور یہ ESM میں آتا ہے۔ مرکزی پیکیج میں کوئی رن ٹائم ڈیپنڈنسی نہیں۔ فریم ورک، Firebase اور Capacitor والے حصے الگ راستوں سے اختیاری طور پر امپورٹ ہوتے ہیں اور ان کی اپنی peer ضروریات ہیں۔ اس کا نیٹو پلگ اِن Capacitor 9 کے لیے ہے۔ دیکھ بھال صرف 5.x کی ہوتی ہے: 4.x اور اس سے پرانے ورژنز کی مزید کوئی ریلیز نہیں آئے گی۔ 4.x سے آ رہے ہیں تو پہلے [مائیگریشن گائیڈ](./migration.md#from-4x-to-50) پڑھیں۔

## پیکیج شامل کریں {#add-the-package}

```bash
yarn add strata-storage
```

کوئی اور پیکیج مینیجر ہو تو اس کی عام پیکیج شامل کرنے والی کمانڈ چلائیں۔ براؤزر کا مرکزی انٹری پوائنٹ `strata-storage` ہے۔

## براؤزر میں لکھ کر جانچیں {#verify-a-browser-write}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('installation-check', 'ready', { storage: 'memory' });
const result = await storage.get<string>('installation-check', {
  storage: 'memory',
});
console.log(result); // ready
```

`defineStorage()` معیاری ویب اڈاپٹرز رجسٹر کرتا ہے اور پہلے استعمال پر شروع ہوتا ہے۔ memory والی جانچ مستقل اسٹوریج مانگے بغیر براؤزر کے صفحے میں چلتی ہے۔ اس کے بعد اسی اڈاپٹر کے ساتھ [فوری آغاز](./quick-start.md) چلائیں جو آپ کی ایپ استعمال کرے گی۔

## فریم ورک کا حصہ صرف ضرورت پر شامل کریں {#add-a-framework-binding-only-when-needed}

پیکیج `strata-storage/react`، `strata-storage/vue` اور `strata-storage/angular` ایکسپورٹ کرتا ہے۔ اپنی ایپ میں متعلقہ فریم ورک انسٹال کریں اور اس کی [مثال](./examples/README.md) پر چلیں۔ سادہ `defineStorage()` کال کو کسی فریم ورک کے Provider یا پلگ اِن کی ضرورت نہیں۔

## Capacitor اڈاپٹرز صرف Capacitor ایپ میں شامل کریں {#add-capacitor-adapters-only-in-a-capacitor-app}

اختیاری `@capacitor/core` پیکیج اپنی ایپ کے پیکیج مینیجر سے انسٹال کریں، اور پیکیج انسٹال کرنے کے بعد نیٹو پراجیکٹ sync کریں۔ نیٹو اسٹوریج چننے سے پہلے اڈاپٹرز رجسٹر کریں:

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage();
await registerCapacitorAdapters(storage);
await storage.set('device-setting', 'ready', { storage: 'preferences' });
const result = await storage.get<string>('device-setting', {
  storage: 'preferences',
});
```

اس کوڈ کے لیے چلتی ہوئی Capacitor iOS یا Android ایپ چاہیے۔ براؤزر ٹیب میں رجسٹر کرنے والا فنکشن نیٹو اڈاپٹرز شامل کیے بغیر لوٹ آتا ہے۔ [ڈیوائس پر جانچ کے قدم](./guides/platforms/device-verification.md) چلائیں، جن میں ایپ دوبارہ شروع ہونے کے بعد پڑھنا بھی شامل ہے۔ Secure اڈاپٹر پلیٹ فارم کی اسٹوریج استعمال کرتا ہے مگر بایومیٹرک تصدیق کے پیغام کا آپشن نہیں دیتا؛ صرف اس پیکیج کی وجہ سے Face ID کے استعمال کی عبارت شامل نہ کریں۔

## Firebase (اختیاری) {#optional-firebase-integration}

`firebase` پیکیج تبھی انسٹال کریں جب آپ کی ایپ [Firebase سنک](./guides/platforms/firebase.md) استعمال کرتی ہو۔ اس کا سیٹ اپ اور لاگ اِن کی تصدیق آپ کی ایپ کی ذمہ داری ہے۔ مرکزی پیکیج نہ کوئی ہوسٹ کیا ہوا اکاؤنٹ دیتا ہے، نہ ڈیوائسز کے درمیان خودکار سنک۔

## انکرپشن کے پاس ورڈ {#encryption-passwords}

انکرپشن کا پاس ورڈ براؤزر کی `.env` فائل یا کمپائل ہونے والی کنفیگریشن میں نہ رکھیں: بلڈ ٹولز اسے عوامی JavaScript میں شامل کر سکتے ہیں۔ انکرپٹڈ لکھائی کے لیے ایسا انسٹنس چاہیے جس پر انکرپشن آن ہو، **اور** پاس ورڈ بھی، جو صارف دے یا رن ٹائم کے کسی اور مناسب طریقے سے آئے۔ عین آپشنز اور ریکوری پر اثرات [انکرپشن گائیڈ](./guides/features/encryption.md) میں ہیں۔ سرور کا راز صرف سرور پر رہنا چاہیے۔

## مسائل حل کرنا {#troubleshooting}

- “No available storage adapters” کا مطلب عموماً یہ ہے کہ خود بنائے ہوئے `new Strata()` انسٹنس پر کوئی اڈاپٹر رجسٹر نہیں ہے۔ براؤزر کے معیاری سیٹ کے لیے `defineStorage()` استعمال کریں، یا اڈاپٹر خود رجسٹر کریں۔
- عام براؤزر کے صفحے سے نیٹو اڈاپٹر نہیں چنا جا سکتا۔ Capacitor رجسٹریشن اور ڈیوائس کا رن ٹائم دیکھیں۔
- پاس ورڈ نہ ہونے پر انکرپٹڈ لکھائی ایرر دے تو ایپ کے مرحلوں میں پاس ورڈ لیں؛ ایرر بند نہ کریں اور کوئی مقررہ پاس ورڈ بنڈل میں نہ ڈالیں۔

ایررز کی باقی صورتیں [مسائل حل کرنا](./reference/troubleshooting.md) میں دیکھیں۔
