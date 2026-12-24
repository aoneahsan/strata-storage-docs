---
title: "Strata Storage کے مسائل حل کرنا"
topics: [troubleshooting, capacitor]
description: "Strata Storage کے مسائل کا حل: انسٹالیشن اور peer کے انتباہ، رن ٹائم ایررز، براؤزر، iOS اور Android کے مسائل، سست کالز، کھویا ہوا ڈیٹا اور TypeScript کے ایررز۔"
---

# مسائل حل کرنا

Strata Storage استعمال کرتے ہوئے پیش آنے والے عام مسائل اور ان کے حل۔

## فہرستِ مضامین {#table-of-contents}

- [انسٹالیشن کے مسائل](#installation-issues)
- [رن ٹائم ایررز](#runtime-errors)
- [پلیٹ فارم کے مسائل](#platform-specific-issues)
- [رفتار کے مسائل](#performance-issues)
- [ڈیٹا برقرار رہنے کے مسائل](#data-persistence-issues)
- [TypeScript کے مسائل](#typescript-issues)

## انسٹالیشن کے مسائل {#installation-issues}

### پیکیج نہیں ملا {#package-not-found}

**مسئلہ**: `npm install strata-storage` پیکیج نہ ملنے کے ایرر پر ناکام ہوتا ہے۔

**حل**:
```bash
# Clear npm cache
npm cache clean --force

# Try installing again
npm install strata-storage

# Or use specific version
npm install strata-storage@latest
```

### Peer ڈیپنڈنسی کے انتباہ {#peer-dependency-warnings}

**مسئلہ**: peer ڈیپنڈنسیز نہ ہونے کے انتباہ آتے ہیں۔

**حل**: peer ڈیپنڈنسیز اختیاری ہیں۔ صرف وہی انسٹال کریں جن کی ضرورت ہو:

```bash
# For React projects
npm install react

# For Vue projects
npm install vue

# For Angular projects
npm install @angular/core

# For Capacitor projects
npm install @capacitor/core
```

### انسٹالیشن کے دوران بلڈ کے ایررز {#build-errors-during-installation}

**مسئلہ**: iOS/Android پر نیٹو ماڈیول کے بلڈ ایررز۔

**حل**:
```bash
# iOS: Update CocoaPods
cd ios && pod update && cd ..

# Android: Clean gradle cache
cd android && ./gradlew clean && cd ..

# Sync Capacitor
npx cap sync
```

## رن ٹائم ایررز {#runtime-errors}

### “Storage not initialized” {#storage-not-initialized}

**مسئلہ**: ہاتھ سے بنائے ہوئے `Strata` انسٹنس پر کوئی اڈاپٹر رجسٹر نہیں، یا مانگا گیا اڈاپٹر دستیاب نہیں۔

**حل**: معیاری ویب اڈاپٹرز کے لیے `defineStorage()` استعمال کریں۔ یہ پہلے استعمال پر شروع ہوتا ہے:

```typescript
import { defineStorage } from 'strata-storage';
const storage = defineStorage();

await storage.set('key', 'value');
```

### کنسول میں “Failed to get key … is not valid JSON” {#failed-to-get-key--is-not-valid-json-in-the-console}

**علامت۔** ہر بار صفحہ کھلنے پر ان میں سے ایک یا زیادہ:

```
[strata-storage] Failed to get key _cltk from sessionStorage: SyntaxError: Unexpected token 's', "ts3hsf" is not valid JSON
[strata-storage] Failed to get key logger-level from localStorage: SyntaxError: Unexpected token 'w', "warn" is not valid JSON
```

**2.9.0 میں حل ہو چکا ہے؛ اپ گریڈ کریں۔** `yarn up strata-storage` (یا `npm i strata-storage@latest`)۔ نہ کوڈ میں تبدیلی، نہ مائیگریشن: آپ کی کیز وہیں رہتی ہیں جہاں ہیں۔

**ہو کیا رہا تھا۔** `localStorage` اور `sessionStorage` اوریجن کے ہر دوسرے اسکرپٹ کے ساتھ مشترک ہیں، اور 3.0.0 سے پہلے ویب اڈاپٹرز کا کی کا سابقہ خالی تھا، اس لیے اڈاپٹر کی نام والی جانچ اوریجن کی ہر کی سے مل جاتی تھی، دوسروں کی کیز سمیت۔ پھر وہ ہر ایک کو JSON سمجھ کر پارس کرتا اور ناکامی کو `error` سطح پر لکھتا تھا۔ `_cltk` Microsoft Clarity کی سیشن کی ہے؛ وجہ عموماً کوئی اینالیٹکس ٹیگ ہوتا ہے، آپ کا کوڈ نہیں۔ جن ایپس کا لاگر Sentry کو بھیجتا تھا، انہیں ہر صفائی پر دوسروں کی ہر کی کی ایک رپورٹ ملتی تھی۔

اس کے دو اور نتیجے تھے، اور دونوں اسی درستی سے ختم ہوئے: `keys()` وہ کیز بھی لوٹاتا تھا جو لائبریری نے کبھی لکھی ہی نہیں، اور TTL کی صفائی کسی اور کی ایسی کی **مٹا** سکتی تھی جس کے JSON میں اتفاق سے گزرا ہوا `expires` ہو۔

**2.9.0 کے بعد** اڈاپٹر کی کو اپنا تبھی مانتا ہے جب محفوظ ویلیو `StorageValue` ریپر ہو۔ دوسروں کی کیز خاموشی سے چھوڑ دی جاتی ہیں؛ جو ویلیو ہماری نہیں، وہ اس کا ثبوت ہے کہ کی کسی اور کی ہے، ایرر نہیں۔ کیا کیا چھوڑا جا رہا ہے، یہ دیکھنے کے لیے:

```typescript
import { setLogLevel } from 'strata-storage';
setLogLevel('debug');
// [strata-storage] sessionStorage: skipping key "_cltk" — value is not readable as
// sessionStorage data (not written by this adapter).
```

**ابھی اپ گریڈ نہیں کر سکتے** تو لاگ کی سطح اتنی کر دیں کہ `error` بھی نہ لکھا جائے (`setLogLevel('silent')`؛ دھیان رہے کہ اس سے اصل ایررز بھی خاموش ہو جاتے ہیں)، یا `Strata` خود بنائیں اور صرف وہی اڈاپٹرز رجسٹر کریں جو آپ استعمال کرتے ہیں۔ 2.9.0 پر دونوں میں سے کسی کی ضرورت نہیں۔

### “Operation 'subscribe' is not supported by indexedDB adapter” {#operation-subscribe-is-not-supported-by-indexeddb-adapter}

**علامت۔** آپشنز کے بغیر `storage.subscribe(cb)` ایرر دیتا ہے، اور اکثر اس کے ساتھ ایپ بھی شروع نہیں ہوتی:

```
NotSupportedError: Operation 'subscribe' is not supported by indexedDB adapter
```

**2.9.0 میں حل ہو چکا ہے؛ اپ گریڈ کریں۔** بغیر دائرے والی شکل ہر رجسٹر شدہ اڈاپٹر پر جاتی تھی، جبکہ `indexedDB`، `cookies` اور `cache` تبدیلی کے ایونٹس نہیں بھیج سکتے؛ یوں “ہر اڈاپٹر کو سنیں” والی شکل، جو ڈاکیومنٹیشن میں درج تھی، ہر ڈیفالٹ انسٹنس پر ناکام ہوتی تھی۔ اب جن اسٹوریجز پر نظر نہیں رکھی جا سکتی وہ چھوڑ دی جاتی ہیں، اور جو خبر دے سکتی ہیں آپ ان سے جڑ جاتے ہیں۔

**2.9.0 سے پہلے کا حل** (اب بھی درست ہے، اور ایک ہی اسٹوریج سے غرض ہو تو زیادہ مناسب):

```typescript
storage.subscribe(cb, { storage: 'localStorage' });
```

### QuotaExceededError {#quotaexceedederror}

**مسئلہ**: براؤزر کی اسٹوریج کا کوٹہ پار ہو گیا۔

**حل**: `localStorage` اور `sessionStorage` میں فی اوریجن تقریباً 5 MB آتا ہے۔ بڑی ویلیوز IndexedDB میں رکھیں، اور دوبارہ کوشش سے پہلے وہ ہٹا دیں جن کی میعاد ختم ہو چکی ہے:

```typescript
import { QuotaExceededError } from 'strata-storage';

try {
  await storage.set('data', largeData, { storage: 'localStorage' });
} catch (error) {
  if (!(error instanceof QuotaExceededError)) throw error;
  await storage.cleanupExpired();
  await storage.set('data', largeData, { storage: 'indexedDB' });
}
```

### EncryptionError {#encryptionerror}

**مسئلہ**: انکرپٹ یا ڈیکرپٹ کرنا ناکام ہوتا ہے۔

**حل**:

```typescript
// Ensure encryption is properly configured
const storage = defineStorage({
  encryption: {
    enabled: true,
    password: 'your-password' // Use consistent password
  }
});

// Don't change password after storing encrypted data
// or you won't be able to decrypt it
```

### StorageNotAvailableError {#storagenotavailableerror}

**مسئلہ**: مانگا گیا اسٹوریج اڈاپٹر دستیاب نہیں۔

**حل**:

```typescript
// Check available storage types first
const storage = defineStorage();

const available = storage.getAvailableStorageTypes();
console.log('Available:', available);

// Use available storage type
if (available.includes('indexedDB')) {
  await storage.set('key', 'value', { storage: 'indexedDB' });
} else {
  // Fallback to default
  await storage.set('key', 'value');
}
```

## پلیٹ فارم کے مسائل {#platform-specific-issues}

### ویب براؤزر کے مسائل {#web-browser-issues}

#### پرائیویٹ/Incognito موڈ {#privateincognito-mode}

**مسئلہ**: پرائیویٹ براؤزنگ میں اسٹوریج نہیں چلتی۔

**حل**: متبادل کے طور پر memory اڈاپٹر استعمال کریں:

```typescript
const storage = defineStorage({
  defaultStorages: ['localStorage', 'indexedDB', 'memory']
});
```

#### Safari میں localStorage بند {#safari-localstorage-disabled}

**مسئلہ**: Safari کی پرائیویسی سیٹنگز میں localStorage بند ہے۔

**حل**: خودکار متبادل پہلے سے موجود ہے، یا خود کنفیگر کریں:

```typescript
const storage = defineStorage({
  defaultStorages: ['indexedDB', 'memory'] // Skip localStorage
});
```

#### الگ اوریجن کے مسائل {#cross-origin-issues}

**مسئلہ**: دوسرے اوریجن کی اسٹوریج تک رسائی نہیں ہوتی۔

**حل**: براؤزر ہر اوریجن کی اسٹوریج الگ رکھتا ہے۔ ویلیو `postMessage` سے بھیجیں، جس اوریجن کو بھیج رہے ہیں اس کا نام دیں، اور جو ملے اس کا اوریجن جانچیں:

```typescript
// In the iframe
window.parent.postMessage({ theme: 'dark' }, 'https://app.example.com');

// In the parent
window.addEventListener('message', async (event) => {
  if (event.origin !== 'https://widget.example.com') return;
  await storage.set('theme', event.data.theme);
});
```

### iOS کے مسائل {#ios-issues}

#### ڈیوائس دوبارہ چلنے کے بعد Keychain پڑھا نہیں جاتا {#keychain-read-fails-after-a-restart}

**مسئلہ**: iOS پر `secure` اڈاپٹر `StorageReadError` دیتا ہے۔

**حل**: ڈیوائس دوبارہ چلنے کے بعد جب تک ایک بار ان لاک نہ ہو، Keychain کی چیزیں نہیں پڑھی جا سکتیں۔ آپ کی ایپ پس منظر میں چلتی ہے تو سامنے آنے پر دوبارہ کوشش کریں۔ اس ایرر کو “کچھ محفوظ نہیں” نہ سمجھیں۔ Strata Face ID کی اجازت نہیں مانگتا، اس لیے `Info.plist` میں اس کے اندراج کی ضرورت نہیں۔

#### ایپ اپ ڈیٹ کے بعد ڈیٹا غائب {#data-lost-after-app-update}

**مسئلہ**: ایپ اپ ڈیٹ کرنے کے بعد ڈیٹا غائب ہو جاتا ہے۔

**حل**: WebView کی اپنی اسٹوریج میں رکھی ویلیوز سسٹم صاف کر سکتا ہے۔ نیٹو ایپ میں جس ڈیٹا کا باقی رہنا ضروری ہے، اسے نیٹو اڈاپٹر میں رکھیں:

```typescript
await storage.set('key', 'value', { storage: 'preferences' });
```

#### SQLite ڈیٹابیس نہیں کھلتی {#sqlite-database-cant-be-opened}

**مسئلہ**: SQLite ڈیٹابیس نہ بنتی ہے، نہ اس تک رسائی ہوتی ہے۔

**حل**: Strata ڈیٹابیس ایپ کے دستاویزات والے فولڈر میں بناتا ہے، اس لیے کوئی پاتھ سیٹ نہیں کرنا۔ `npx cap sync` چلائیں، ایپ دوبارہ بلڈ کریں، اور ایرر میں نیٹو پیغام پڑھیں۔

### Android کے مسائل {#android-issues}

#### SharedPreferences کی انکرپشن ناکام {#sharedpreferences-encryption-fails}

**مسئلہ**: `secure` اڈاپٹر ایرر دیتا ہے۔

**حل**: Strata Storage 5.x کو Android API 26 یا نیا چاہیے۔ جس ڈیوائس پر ایپ انسٹال ہے اس کا Android ورژن اور merged `minSdk` دیکھیں، پھر secure اڈاپٹر کا نیٹو ایکسیپشن دیکھیں۔ حساس ڈیٹا بغیر انکرپشن والے اڈاپٹر سے دوبارہ لکھنے کی کوشش نہ کریں۔

`StorageReadError` بتائے کہ ڈیٹا جس کلید سے انکرپٹ ہوا تھا وہ “not on this device” ہے، تو اس کا مطلب ہے کہ ایپ کا ڈیٹا بیک اپ سے بحال ہوا ہے؛ Android کلید کا بیک اپ کبھی نہیں لیتا۔ `await storage.clear({ storage: 'secure' })` کال کریں، پھر صارف سے دوبارہ سائن اِن کروائیں۔

#### SQLite ڈیٹابیس لاک ہے {#sqlite-database-locked}

**مسئلہ**: ڈیٹابیس لاک ہونے کا ایرر۔

**حل**: ایک انسٹنس بنائیں اور جہاں ضرورت ہو وہاں اسے امپورٹ کریں:

```typescript
// storage.ts
export const storage = defineStorage();
```

## رفتار کے مسائل {#performance-issues}

### لکھنا سست ہے {#slow-writes}

**مسئلہ**: ڈیٹا لکھنے میں وقت لگتا ہے۔

**حل**: جو لکھائیاں ایک دوسرے پر منحصر نہیں وہ ایک ساتھ شروع کریں، اور چھوٹی ویلیوز کے لیے کمپریشن بند رکھیں:

```typescript
await Promise.all([
  storage.set('key1', 'value1'),
  storage.set('key2', 'value2'),
  storage.set('key3', 'value3')
]);

await storage.set('small', 'value', { compress: false });
```

### پڑھنا سست ہے {#slow-reads}

**مسئلہ**: ڈیٹا پڑھنے میں وقت لگتا ہے۔

**حل**: جو کیز ایک دوسرے پر منحصر نہیں وہ ایک ساتھ پڑھیں، اور جو ویلیو بار بار پڑھنی ہو اسے ایپ کی اپنی حالت میں رکھیں۔ کوئری اسٹور کا ہر ریکارڈ پڑھتی ہے، اس لیے کی معلوم ہو تو `get()` استعمال کریں:

```typescript
const values = await Promise.all(
  ['key1', 'key2', 'key3'].map((key) => storage.get(key))
);
```

### میموری زیادہ استعمال ہوتی ہے {#high-memory-usage}

**مسئلہ**: ایپ بہت زیادہ میموری لیتی ہے۔

**حل**: memory اڈاپٹر کو بائٹس میں حد دیں، اور بڑی ویلیوز IndexedDB یا SQLite میں رکھیں:

```typescript
const storage = defineStorage({
  adapters: { memory: { maxSize: 5 * 1024 * 1024 } }
});

await storage.set('large', bigData, { storage: 'indexedDB' });
```

## ڈیٹا برقرار رہنے کے مسائل {#data-persistence-issues}

### ڈیٹا باقی نہیں رہتا {#data-not-persisting}

**مسئلہ**: صفحہ ری لوڈ ہونے پر ڈیٹا غائب ہو جاتا ہے۔

**حل**:

```typescript
// Don't use sessionStorage or memory for persistent data
await storage.set('key', 'value', {
  storage: 'localStorage' // Persists across sessions
});

// Or use default (picks best persistent storage)
await storage.set('key', 'value');
```

### براؤزر اپ ڈیٹ کے بعد ڈیٹا غائب {#data-lost-after-browser-update}

**مسئلہ**: براؤزر کی اپ ڈیٹ سے اسٹوریج صاف ہو جاتی ہے۔

**حل**: ڈیٹا ایک سے زیادہ جگہ رکھیں:

```typescript
// Store in both localStorage and IndexedDB
await storage.set('important', value, { storage: 'localStorage' });
await storage.set('important', value, { storage: 'indexedDB' });

// Implement backup
async function backupData() {
  const keys = await storage.keys(undefined, { storage: 'indexedDB' });
  const data = Object.fromEntries(await Promise.all(
    keys.map(async (key) => [key, await storage.get(key, { storage: 'indexedDB' })])
  ));
  return data; // Encrypt and transfer through your own authenticated backup API.
}
```

### TTL سے ڈیٹا نہیں ہٹتا {#ttl-not-expiring-data}

**مسئلہ**: TTL گزرنے کے بعد ڈیٹا خود نہیں ہٹتا۔

**حل**: دیکھیں کہ TTL کی صفائی آن ہے:

```typescript
const storage = defineStorage({
  ttl: {
    autoCleanup: true,
    cleanupInterval: 60000 // Check every minute
  }
});

// Verify TTL is set correctly
await storage.set('temp', 'value', {
  ttl: 5000 // 5 seconds
});

// Wait and check
setTimeout(async () => {
  const value = await storage.get('temp'); // Should be null
  console.log(value);
}, 6000);
```

## TypeScript کے مسائل {#typescript-issues}

### ٹائپ کے ایررز {#type-errors}

**مسئلہ**: TypeScript ٹائپ کے ایررز دیتا ہے۔

**حل**:

```typescript
// Use generic types
interface User {
  id: number;
  name: string;
}

const storage = defineStorage();

// Type-safe operations
await storage.set<User>('user', { id: 1, name: 'John' });
const user = await storage.get<User>('user');

// user is typed as User | null
if (user) {
  console.log(user.name); // Type-safe
}
```

### ٹائپس نہیں ملتیں {#missing-type-definitions}

**مسئلہ**: امپورٹ کے ایررز آتے ہیں یا ٹائپس نہیں ملتیں۔

**حل**:

```typescript
// Ensure types are imported correctly
import { defineStorage, type StrataConfig } from 'strata-storage';

// Or use namespace imports
import * as StrataStorage from 'strata-storage';
const storage = StrataStorage.defineStorage();
```

### فریم ورک والے حصوں کی ٹائپس {#framework-integration-types}

**مسئلہ**: React/Vue/Angular میں ٹائپ کے ایررز۔

**حل**:

```typescript
// React
import { useStorage } from 'strata-storage/react';

function MyComponent() {
  const [value, setValue, loading] = useStorage<string>('key');
  // value is typed as string | null
}

// Vue
import { useStorage } from 'strata-storage/vue';

interface MyData {
  value: string;
}

const { value, loading } = useStorage<MyData>('key');
// value is Ref<MyData | null>
```

## مسئلہ اب بھی باقی ہے؟ {#still-having-issues}

مسئلہ پھر بھی حل نہ ہو تو:

1. **عام سوالات دیکھیں**: [عام سوالات](./faq.md)
2. **ڈاکس دیکھیں**: [ڈاکیومنٹیشن](https://stratastorage-docs.aoneahsan.com)
3. **ڈیبگ موڈ آن کریں**:
   ```typescript
   const storage = defineStorage({
     debug: { enabled: true, verbosity: 'verbose' }
   });
   ```
4. **ہم سے رابطہ کریں**: [مسئلہ بتائیں](https://stratastorage.aoneahsan.com/contact)

مسئلہ بتاتے وقت یہ ضرور لکھیں:
- Strata Storage کا ورژن
- پلیٹ فارم (ویب/iOS/Android)
- براؤزر/OS کا ورژن
- مسئلہ دکھانے والا کم سے کم کوڈ
- ایرر کے پیغام اور اسٹیک ٹریس
- اب تک آپ کیا آزما چکے ہیں

## مدد حاصل کریں {#getting-help}

- **رابطہ / مسئلہ بتائیں**: [stratastorage.aoneahsan.com/contact](https://stratastorage.aoneahsan.com/contact)
- **ڈاکیومنٹیشن**: [stratastorage-docs.aoneahsan.com](https://stratastorage-docs.aoneahsan.com)
- **ای میل**: aoneahsan@gmail.com
