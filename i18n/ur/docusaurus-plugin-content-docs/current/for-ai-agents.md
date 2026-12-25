---
slug: /ai
sidebar_label: "AI ایجنٹس کے لیے"
sidebar_position: 99
title: "AI ایجنٹس اور LLMs کے لیے"
keywords: [AI, LLM, agent, integration, strata-storage, machine-readable, recipes]
description: "کوڈ لکھنے والے AI ایجنٹس کے لیے strata-storage کا ایک صفحے کا نقشہ: انٹری پوائنٹس، ہر اڈاپٹر اور اختیاری خصوصیت، فریم ورکس، نسخے اور زیادہ استعمال ہونے والی کالز۔"
---

# AI ایجنٹس اور LLMs کے لیے

یہ صفحہ کوڈ لکھنے والے AI ایجنٹس (Claude Code،‏ Cursor،‏ Copilot وغیرہ) کے لیے `strata-storage` کا ایک اسکرین میں سمٹا ہوا نقشہ ہے۔ اس کا مقصد یہ ہے کہ آپ پوری سائٹ پڑھے بغیر، پراجیکٹ کی ضرورت کو درست اڈاپٹرز اور خصوصیات سے ملا کر، پیکیج کو **کسی بھی** پراجیکٹ میں شامل کر سکیں۔

> **پیکیج:** `strata-storage` · موجودہ میجر **5.x** · MIT · **کوئی رن ٹائم ڈیپنڈنسی نہیں**۔ انسٹال: `npm i strata-storage` (یا `yarn add strata-storage`)۔ Node ≥ 24.13۔

> مشین کے پڑھنے کے لیے ساتھ کی فائلیں: [`/llms.txt`](https://stratastorage-docs.aoneahsan.com/llms.txt) (فہرست) اور [`/llms-full.txt`](https://stratastorage-docs.aoneahsan.com/llms-full.txt) (تمام ڈاکس ایک ہی فائل میں، ایک بار میں پڑھنے کے لیے)۔ npm پیکیج کے اندر [`AI-INTEGRATION-GUIDE.md`](https://www.npmjs.com/package/strata-storage) بھی آتی ہے۔

## یہ کیا ہے {#what-it-is}

کئی اسٹوریجز پر ایک ہی **اے سنکرونس + سنکرونس** کی/ویلیو API: ویب (localStorage،‏ IndexedDB،‏ cookies،‏ Cache API، میموری، URL)،‏ Capacitor کے ذریعے نیٹو موبائل (Preferences،‏ Keychain/Keystore،‏ SQLite،‏ Filesystem)، اور اختیاری ریموٹ (Firebase)۔ **کوئی رن ٹائم ڈیپنڈنسی نہیں**؛ فریم ورک، نیٹو اور Firebase کی ڈیپنڈنسیز اختیاری peer ڈیپنڈنسیز ہیں۔ خصوصیات (انکرپشن، کمپریشن، TTL، کوئریز، سنک، سالمیت/ریکوری) ضرورت پر آن ہوتی ہیں اور کسی بھی اسٹوریج پر مل کر چلتی ہیں۔

## انٹری پوائنٹس (امپورٹ کا نقشہ) {#entry-points-import-map}

| امپورٹ | کیا ملتا ہے |
|--------|----------|
| `strata-storage` | `Strata`، `defineStorage`، تمام ویب اڈاپٹرز، `URLAdapter`، خصوصیات کے مددگار فنکشنز۔ |
| `strata-storage/default` | بنا بنایا `storage` انسٹنس اور `ensureInitialized`۔ |
| `strata-storage/capacitor` | `PreferencesAdapter`, `SecureAdapter`, `SqliteAdapter`, `FilesystemAdapter`. |
| `strata-storage/firebase` | `enableFirebaseSync`, `isFirebaseAvailable`. |
| `strata-storage/react` | `createStrataHooks` (provider کے بغیر) + `<StrataProvider>`۔ |
| `strata-storage/vue` | `createStrataComposables` + `StrataPlugin`. |
| `strata-storage/angular` | `provideStrata` / `StrataService` (RxJS)۔ |

## اڈاپٹرز (`{ storage: '...' }` سے چنیں) {#adapters-pick-by--storage--}

| `storage` | پلیٹ فارم | سنکرونس API؟ | تبدیلی پر نظر | کوئری ہو سکتی ہے | کب استعمال کریں |
|-----------|----------|-----------|------------|-----------|----------|
| `memory` | سب | ✅ | ✅ | ✅ | ٹیسٹ، عارضی کیش |
| `localStorage` | ویب | ✅ | ✅ | ✅ | چھوٹا مستقل ڈیٹا |
| `sessionStorage` | ویب | ✅ | ✅ | ✅ | ایک سیشن کا ڈیٹا |
| `indexedDB` | ویب | ❌ | ❌ | ✅ | بڑا / ترتیب والا ڈیٹا |
| `cookies` | ویب | ✅ | ❌ | ✅ | چھوٹا ڈیٹا، جسے سرور پڑھ سکے |
| `cache` | ویب | ❌ | ❌ | ✅ | آف لائن فائلیں / بڑے blobs |
| `url` | ویب | ✅ | ✅ | ✅ | URL میں شیئر کی جا سکنے والی UI حالت |
| `preferences` | Capacitor | ❌ | ❌ | ✅ | سادہ نیٹو سیٹنگز |
| `secure` | Capacitor | ❌ | ❌ | ✅ | راز (Keychain/Keystore) |
| `sqlite` | Capacitor | ❌ | ❌ | ✅ | ترتیب والا / کئی اسٹورز (`database`+`table`) |
| `filesystem` | Capacitor | ❌ | ❌ | ✅ | دستاویز جیسی ویلیوز |
| `firestore` | Firebase | ❌ | ✅ | ✅ | ڈیوائسز/صارفین کے درمیان دستاویز کا سنک |
| `realtime` | Firebase | ❌ | ✅ | ❌ | کم تاخیر والی مشترکہ حالت |

سنکرونس API والے اڈاپٹرز `getSync/setSync/...` کی سپورٹ کرتے ہیں؛ باقی صرف اے سنکرونس ہیں۔ [اڈاپٹرز کا حوالہ](./api/adapters/README.md) دیکھیں۔

`defineStorage()` ویب اڈاپٹرز خود رجسٹر کرتا ہے، **`url` کے سوا**؛ `{ storage: 'url' }` استعمال کرنے سے پہلے `storage.registerAdapter(new URLAdapter())` کال کریں (`strata-storage` سے امپورٹ ہوتا ہے)۔ نیٹو اڈاپٹرز کے لیے `registerCapacitorAdapters()` چاہیے؛ `firestore`/`realtime` کے لیے `enableFirebaseSync()`۔

## خصوصیات (اختیاری، کسی بھی اسٹوریج پر مل کر چلتی ہیں) {#features-opt-in-compose-on-any-backend}

| خصوصیت | کیسے آن کریں |
|---------|-------------|
| انکرپشن | `encryption: { enabled, password, algorithm }` کنفیگریشن، یا ہر کام پر `{ encrypt: true, encryptionPassword }` |
| کمپریشن | `{ compress: true }` (الگورتھم `'lz'`) |
| TTL / میعاد | `{ ttl: ms }`; `getTTL`/`extendTTL`/`persist` |
| کوئری | `query(condition)` محفوظ ویلیو کے اپنے فیلڈز کے ناموں سے ملان کرتا ہے (MongoDB جیسے آپریٹرز) |
| ٹیگز | `{ tags: [...] }` ویلیوز کے گروپ بناتا ہے؛ `clear({ tags })` سے چھانیں (`query()` سے ٹیگز پر کوئری نہیں ہو سکتی) |
| ٹیبز کے درمیان سنک | `sync: { enabled: true, storages: ['localStorage'] }` |
| ڈیوائسز کے درمیان سنک | `enableFirebaseSync(storage, config)` |
| سالمیت / ریکوری | `{ integrity, durableWrites, mirror, autoBackup }`; `snapshot()`/`restore()` |
| namespace | `namespace` (کنفیگریشن میں یا ہر کام پر) کیز کو الگ رکھتا ہے |

انکرپشن (2.7.0): `AES-GCM` (ڈیفالٹ، AEAD) یا `AES-CBC` (تصدیق Encrypt-then-MAC سے)؛ PBKDF2 کی ڈیفالٹ 600,000 دہرائیاں۔ [انکرپشن API](./api/features/encryption.md) دیکھیں۔

## فریم ورکس کے ساتھ (provider کے بغیر) {#framework-bindings-provider-free}

```ts
// React
import { createStrataHooks } from 'strata-storage/react';
export const { useStorage } = createStrataHooks(defineStorage());

// Vue
import { createStrataComposables } from 'strata-storage/vue';
export const { useStorage } = createStrataComposables(defineStorage());

// Angular
import { provideStrata } from 'strata-storage/angular'; // providers: [provideStrata(defineStorage())]
```

## نسخے {#recipes}

**ویب ایپ، تیز مستقل اسٹور**
```ts
import { defineStorage } from 'strata-storage';
export const storage = defineStorage({ defaultStorages: ['indexedDB', 'localStorage'] });
await storage.set('cart', items);
```

**موبائل پر محفوظ ویلیو (Capacitor)**
```ts
import { defineStorage } from 'strata-storage';
import { SecureAdapter } from 'strata-storage/capacitor';
const storage = defineStorage();
storage.registerAdapter(new SecureAdapter());
await storage.set('token', jwt, { storage: 'secure' });
```

**ڈیوائسز کے درمیان سنک (Firebase)**
```ts
import { enableFirebaseSync } from 'strata-storage/firebase';
await enableFirebaseSync(storage, { apiKey, authDomain, projectId, appId, firestore: true });
await storage.set('profile', data, { storage: 'firestore' });
```

**انکرپٹڈ راز، میعاد کے ساتھ**
```ts
await storage.set('otp', code, { encrypt: true, encryptionPassword: pw, ttl: 300_000 });
```

**محفوظ ویلیوز پر کوئری** (شرط محفوظ ویلیو کے اپنے فیلڈز کے ناموں سے ملتی ہے)
```ts
const rows = await storage.query({ status: 'active', score: { $gte: 10 } });
// => Array<{ key: string; value: T }>
```

## پیکیج اور رابطہ {#package--contact}

- **ڈاکس:** <https://stratastorage-docs.aoneahsan.com> · **ویب سائٹ:** <https://stratastorage.aoneahsan.com> · **npm:** <https://www.npmjs.com/package/strata-storage>
- **Strata Storage ٹیم** نے ❤️ سے بنایا؛ دیکھ بھال [Ahsan Mahmood](https://aoneahsan.com) کرتے ہیں۔
- سوال، مسئلہ یا پیکیج شامل کرنے میں مدد: **aoneahsan@gmail.com**۔

> ایجنٹس کے لیے احتیاط: براؤزر میں انکرپشن کے لیے **محفوظ context** (HTTPS/localhost) چاہیے تاکہ `crypto.subtle` ملے؛ `getSync`/`setSync` ان اڈاپٹرز پر ایرر دیتے ہیں جو صرف اے سنکرونس ہیں، اور انکرپٹڈ/کمپریس شدہ ویلیوز پر بھی؛ وہاں اے سنکرونس API استعمال کریں۔

## سب سے زیادہ استعمال ہونے والا API {#most-used-api}

`get<T>` · `set<T>` · `remove` · `has` · `keys` · `clear` · `query<T>` · `subscribe` · `getSync`/`setSync`/… · `snapshot`/`restore` · `getTTL`/`extendTTL`/`persist` · `cleanupExpired` · `registerAdapter`۔ مکمل سگنیچرز: [کور API](./api/core/strata.md)۔

## یہ بھی دیکھیں {#see-also}

- [انسٹالیشن](./installation.md) · [فوری آغاز](./quick-start.md) · [کنفیگریشن](./configuration.md)
- [Capacitor](./guides/platforms/capacitor.md) · [Firebase](./guides/platforms/firebase.md)
- [تبدیلیوں کا ریکارڈ](./reference/changelog.md)
