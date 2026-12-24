---
description: "ضرورت کے حساب سے Strata Storage کی مثالیں: بنیادی کالز، انکرپشن اور TTL جیسی خصوصیات، ویب اور نیٹو پلیٹ فارمز، فریم ورکس، اور عملی طریقے۔"
---

# Strata Storage کی مثالیں

یہاں عملی مثالیں ہیں جو دکھاتی ہیں کہ مختلف حالات میں Strata Storage کیسے استعمال ہوتا ہے۔

## بنیادی مثالیں {#basic-examples}

- [بنیادی استعمال](./basic-usage.md) - سادہ get/set
- [کنفیگریشن](./configuration.md) - کنفیگریشن کے مختلف آپشنز
- [ایررز سنبھالنا](./error-handling.md) - اسٹوریج کے ایررز سے نمٹنا

## خصوصیات کی مثالیں {#feature-examples}

- [انکرپشن](./encryption.md) - ڈیٹا کی محفوظ اسٹوریج
- [کمپریشن](./compression.md) - ڈیٹا کمپریس کرنے کی مثالیں
- [TTL/میعاد](./ttl-expiration.md) - خود بخود ختم ہونے والا ڈیٹا
- [ٹیبز کے درمیان سنک](./cross-tab-sync.md) - کئی ٹیبز کو سنک رکھنا
- [کوئریز](./queries.md) - ڈیٹا پر ایڈوانسڈ کوئریز
- [مائیگریشنز](./migrations.md) - ڈیٹا مائیگریشن کی مثالیں

## پلیٹ فارمز کی مثالیں {#platform-examples}

- [ویب ایپ](./web-app.md) - براؤزر میں استعمال
- [React Native](./react-native.md) - پیکیج کی سپورٹ کی حد اور دوسرے راستے
- [Capacitor ایپ](./capacitor-app.md) - Capacitor پلگ اِن کا استعمال
- [Ionic ایپ](./ionic-app.md) - Ionic فریم ورک کے ساتھ

## فریم ورکس کی مثالیں {#framework-examples}

- [React Hooks](./react-hooks.md) - React کے ساتھ استعمال
- [Vue کمپوزیبلز](./vue-composables.md) - Vue 3 کے ساتھ
- [Angular سروسز](./angular-services.md) - Angular کے ساتھ

## ایڈوانسڈ مثالیں {#advanced-examples}

- [کئی اسٹوریجز](./multi-storage.md) - ایک سے زیادہ قسم کی اسٹوریج کا استعمال
- [کارکردگی بہتر کرنا](./performance.md) - رفتار بڑھانا
- [آف لائن سپورٹ](./offline-support.md) - پہلے آف لائن چلنے والی ایپس بنانا
- [ڈیٹا سنک کرنا](./data-sync.md) - اپنے سرور کے ساتھ سنک

## عملی مثالیں {#real-world-examples}

- [صارف کی تصدیق](./user-auth.md) - سرور کے پاس سیشن اور مقامی UI حالت
- [خریداری کی ٹوکری](./shopping-cart.md) - آن لائن دکان کی ٹوکری سنبھالنا
- [فارم کا ڈیٹا برقرار رکھنا](./form-persistence.md) - ادھورا فارم محفوظ کرنا
- [کیش سنبھالنا](./cache-management.md) - API کے جواب کیش کرنا
- [اینالیٹکس](./analytics.md) - اینالیٹکس کا ڈیٹا رکھنا

## مثالیں چلانا {#running-examples}

کچھ صفحات پر مکمل کوڈ ہے؛ کچھ ایپ کے کسی ایک حصے کو دکھاتے ہیں اور انہیں آپ کا اپنا ڈیٹا، سرور یا فریم ورک کا سیٹ اپ چاہیے۔ براؤزر میں لکھ کر واپس پڑھنے کی اس جانچی ہوئی مثال سے شروع کریں:

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('draft', 'First pass');
const draft = await storage.get<string>('draft');
```

مکمل ایپ کے لیے ریپوزٹری میں [ڈیمو ایپ](https://github.com/aoneahsan/strata-storage/tree/main/example-apps/demo-app) دیکھیں۔
