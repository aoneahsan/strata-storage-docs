---
sidebar_position: 3
title: "فوری آغاز: ویلیو لکھیں اور پڑھیں"
sidebar_label: "فوری آغاز"
description: "Strata Storage انسٹال کریں، ساتھ آنے والے ویب اڈاپٹرز سے پہلی ویلیو لکھیں، پڑھیں اور ہٹائیں، ایپ کے لیے ایک انسٹنس کنفیگر کریں، پھر کوئی گائیڈ چنیں۔"
---

# فوری آغاز

آپ کے پہلے `set()` کو ایک دستیاب اڈاپٹر چاہیے۔ `strata-storage/default` کا `storage` انسٹنس معیاری ویب اڈاپٹرز رجسٹر کرتا ہے اور پہلے استعمال پر شروع ہوتا ہے۔ آپ کو نہ اسے بنانا ہے، نہ شروع کرنا۔

<a id="install"></a>
## 📦 انسٹال {#install}

```bash
yarn add strata-storage
```

پیکیج صرف ESM میں ہے اور ڈویلپمنٹ کے ماحول میں [Node 24.13 یا نیا](https://github.com/aoneahsan/strata-storage/blob/main/package.json) چاہیے۔ اس کی کوئی رن ٹائم ڈیپنڈنسی نہیں۔ React،‏ Vue،‏ Angular،‏ Firebase اور Capacitor والے حصے الگ راستوں سے اختیاری طور پر امپورٹ ہوتے ہیں اور ان کی اپنی peer ضروریات ہیں۔

<a id="write-and-read-a-value"></a>
## 🛠️ ویلیو لکھیں اور پڑھیں {#write-and-read-a-value}

```typescript
import { storage } from 'strata-storage/default';

await storage.set('draft', { title: 'First pass' });
const draft = await storage.get<{ title: string }>('draft');

console.log(draft?.title); // First pass

await storage.remove('draft');
console.log(await storage.has('draft')); // false
```

ڈیفالٹ ترجیح کی ترتیب `localStorage`، `indexedDB`، `sessionStorage`، پھر `memory` ہے۔ انسٹنس `cookies` اور `cache` بھی رجسٹر کرتا ہے؛ storage کے آپشن کے بغیر `keys()`، `clear()` اور `size()` تمام رجسٹر شدہ اڈاپٹرز پر چلتے ہیں۔ `subscribe()` ان رجسٹر شدہ اڈاپٹرز کو سنتا ہے جو تبدیلی کے ایونٹس بھیج سکتے ہیں۔ URL اڈاپٹر ایکسپورٹ ہوتا ہے مگر اسے خود رجسٹر کرنا پڑتا ہے۔ بغیر دائرے کے `clear()` کال کرنے سے پہلے [اسٹوریج کا انتخاب](/configuration#storage-selection) دیکھیں۔

`T` دیا جائے تو `get<T>()`، `T | null` لوٹاتا ہے؛ اس کے بغیر نتیجہ `unknown | null` ہے۔ ٹائپ پیرامیٹر TypeScript کو آپ کے ڈیٹا کی شکل بتاتا ہے۔ یہ رن ٹائم پر محفوظ ڈیٹا نہیں جانچتا۔

<a id="configure-one-instance-for-your-app"></a>
## ⚙️ اپنی ایپ کے لیے ایک انسٹنس کنفیگر کریں {#configure-one-instance-for-your-app}

اڈاپٹرز کی ترجیح یا خصوصیات مختلف چاہییں تو `defineStorage()` استعمال کریں۔ یہ معیاری ویب اڈاپٹرز رجسٹر کرتا ہے اور `storage` کی طرح پہلے استعمال پر شروع ہوتا ہے۔

```typescript
import { defineStorage } from 'strata-storage';

export const appStorage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await appStorage.set('theme', 'dark');
const theme = await appStorage.get<string>('theme');
```

`defaultStorages` ترجیح کی ترتیب طے کرتا ہے؛ یہ رجسٹر ہونے والے اڈاپٹرز کو محدود **نہیں** کرتا۔ کسی اڈاپٹر کو باہر رکھنا ہو تو کنفیگریشن میں `adapters: { <name>: false }` لکھیں۔ اڈاپٹرز کے آپشنز اور 3.0 سے `localStorage` اور `sessionStorage` پر لگنے والا `strata:` سابقہ [کنفیگریشن](/configuration) میں سمجھایا گیا ہے۔

<a id="choose-a-framework-or-native-guide"></a>
## 📱 فریم ورک یا نیٹو گائیڈ چنیں {#choose-a-framework-or-native-guide}

مرکزی API provider کے بغیر چلتا ہے۔ فریم ورک ہو تو `defineStorage()` سے انسٹنس بنائیں اور اسے جوڑیں:

- [React](/examples/frameworks/react): `createStrataHooks()` سے ہکس جوڑیں۔
- [Vue](/examples/frameworks/vue): `createStrataComposables()` سے کمپوزیبلز جوڑیں۔
- [Angular](/examples/frameworks/angular): `provideStrata()` سے انسٹنس دیں۔

iOS اور Android پر Capacitor اڈاپٹرز رجسٹر کریں، `yarn cap sync` چلائیں، اور ڈیوائس پر لکھ کر اور پڑھ کر جانچیں۔ براؤزر کے ٹیسٹ میں Keychain،‏ Android Keystore کی انکرپشن، SQLite یا نیٹو فائل سسٹم کی جانچ نہیں ہوتی۔ [ڈیوائس پر جانچ کی گائیڈ](/guides/platforms/device-verification) پر چلیں۔

<a id="explore-feature-guides-and-limits"></a>
## 🎛️ خصوصیات کی گائیڈز اور حدود دیکھیں {#explore-feature-guides-and-limits}

- [انکرپشن](/guides/features/encryption) اور [کمپریشن](/guides/features/compression) ضرورت پر آن ہوتے ہیں اور اے سنکرونس API استعمال کرتے ہیں۔
- [میعاد](/api/features/ttl) میں مقررہ یا کھسکتے TTL کی سپورٹ ہے۔
- [کوئریز](/guides/features/queries) محفوظ ویلیوز چھانتی ہیں؛ Strata Storage پھر بھی کلائنٹ کی طرف کی/ویلیو اسٹوریج ہے، کئی صارفین کا ڈیٹابیس نہیں۔
- [کی کے سابقے کی مائیگریشن](/configuration#key-prefix) 2.x کی `localStorage` اور `sessionStorage` کیز میں سے شرط پر پوری اترنے والی کیز کو پڑھتے وقت منتقل کرتی ہے، اکٹھا نہیں۔
- براؤزر کی ایک ہی ایپ ہے اور صرف `localStorage` چاہیے تو اسے براہِ راست استعمال کریں۔

<a id="api-reference"></a>
## ➡️ API حوالہ {#api-reference}

میتھڈز اور آپشنز کی تفصیل کے لیے [API حوالہ](/api/core/strata) کھولیں، یا لکھ کر واپس پڑھنے کی ایک اور مثال کے لیے [بنیادی استعمال کی مثالیں](/examples/basic-usage) آزمائیں۔
