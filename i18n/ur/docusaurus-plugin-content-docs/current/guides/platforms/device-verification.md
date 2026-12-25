---
title: "نیٹو اسٹوریج کی ڈیوائس پر جانچ"
topics: [capacitor, ios, android, testing]
description: "انسٹال کی ہوئی iOS یا Android ایپ پر Strata Storage کے نیٹو اڈاپٹرز جانچیں: Capacitor 9 پر ایپ کا سیٹ اپ، sync، اور لکھنے، پڑھنے اور دوبارہ شروع کرنے کی جانچ۔"
---

# نیٹو اسٹوریج کو ڈیوائس پر جانچیں

> **کس کے لیے:** پیکیج کا مصنف (یا کوئی معاون جس کے پاس Xcode اور Android Studio ہوں)۔
>
> **مقصد:** معیار کی جانچیں (typecheck + build + lint) JS/TS کی پرت دیکھتی ہیں، نیٹو برج تک نہیں پہنچ سکتیں۔ iOS کے Swift یا Android کے Java کوڈ کی ہر تبدیلی کو سمولیٹر یا اصلی ڈیوائس پر ہاتھ سے جانچنا ضروری ہے۔ اس گائیڈ میں عین قدم اور متوقع نتائج ہیں تاکہ کچھ رہ نہ جائے۔
>
> **5.x کے لیے:** Capacitor 9 کی ایپ، Android API 26 یا نئے اور compile SDK 37 کے ساتھ، یا iOS 16 یا نیا۔

---

## فہرست {#contents}

1. [نیٹو جانچ خودکار کیوں نہیں ہو سکتی](#1-why-native-verification-cannot-be-automated)
2. [ایپ کا سیٹ اپ](#2-host-app-setup)
3. [ٹیسٹوں کا جدول](#3-test-matrix)
   - [3.1 Preferences (UserDefaults / SharedPreferences)](#31-preferences-userdefaults--sharedpreferences)
   - [3.2 Secure (Keychain / Android Keystore)](#32-secure-keychain--android-keystore)
   - [3.3 SQLite](#33-sqlite)
   - [3.4 Filesystem](#34-filesystem)
   - [3.5 اسٹوریج کی ہر قسم پر `isAvailable`](#35-isavailable-per-storage-type)
4. [متوقع اور اصل نتائج کی چیک لسٹ](#4-expected-vs-actual-checklist)
5. [مسائل حل کرنا](#5-troubleshooting)

---

## 1. نیٹو جانچ خودکار کیوں نہیں ہو سکتی {#1-why-native-verification-cannot-be-automated}

Capacitor برج JavaScript کی ہر کال کو سیریلائز کر کے `StrataStoragePlugin.m` میں رجسٹر کیے ہوئے نیٹو میتھڈ تک پہنچاتا ہے۔ کسی بھی ویب/Node ماحول میں `isCapacitor()`، `false` لوٹاتا ہے اور ہر `StrataStorage.*` کال ویب کے متبادل پر جاتی ہے؛ اصلی ڈیوائس یا سمولیٹر کے باہر iOS یا Android رن ٹائم چلانے کا کوئی طریقہ نہیں۔

یعنی چار چیزیں اصلی ڈیوائس کے باہر نہیں جانچی جا سکتیں:

- **SQLite کے کئی اسٹورز**: مختلف `database`/`table` ویلیوز والے دو `SqliteAdapter` انسٹنس ڈسک پر واقعی الگ ٹیبلز بناتے ہیں یا نہیں۔
- **لکھ کر واپس پڑھی ہوئی ویلیو کی شکل**: نیٹو `get` صرف اندر کی ویلیو کے بجائے پورا `StorageValue` ریپر (`created`، `updated`، `expires`، `tags`، `metadata` کے ساتھ) لوٹاتا ہے یا نہیں۔
- **`size(true)`**: نیٹو حصہ `detailed.keys / values / metadata` میں بائٹس کی تفصیل بھرتا ہے یا نہیں۔
- **Filesystem**: ریڈ اور رائٹ دونوں پلیٹ فارمز پر واقعی ایپ کے دستاویزات والے فولڈر تک پہنچتے ہیں یا نہیں۔

`StrataStoragePlugin.m` میں CAP_PLUGIN میکرو رجسٹر کرنے کی جگہ ہے: کوئی میتھڈ اس فہرست میں نہ ہو تو JS سے اس کی ہر کال خاموشی سے `undefined` لوٹاتی ہے۔ جب بھی کوئی میتھڈ دستیاب نہ لگے، سب سے پہلے یہی فہرست دیکھیں۔

---

## 2. ایپ کا سیٹ اپ {#2-host-app-setup}

آپ کو ایسی Capacitor ایپ چاہیے جس میں `strata-storage` مقامی ڈیپنڈنسی کے طور پر درج ہو۔ `example-apps/demo-app/` والی ڈیمو ایپ اس کام کی اصل ایپ ہے۔ بالکل نئی ایپ چاہیں تو نیچے کے قدم اسے صفر سے بناتے ہیں۔

### 2.1 Capacitor ایپ بنائیں (یا موجودہ استعمال کریں) {#21-create-or-reuse-a-capacitor-host-app}

```bash
# Option A — use the existing demo app
cd /path/to/strata-storage/example-apps/demo-app
yarn install

# Option B — create a minimal host from scratch
mkdir strata-verify && cd strata-verify
yarn init -y
yarn add @capacitor/core @capacitor/cli @capacitor/ios @capacitor/android
npx cap init StrataVerify com.example.strataverify --web-dir dist
```

### 2.2 strata-storage کے اپنے مقامی بلڈ سے جوڑیں {#22-point-to-your-local-build-of-strata-storage}

پہلے پیکیج بلڈ کریں، پھر `file:` والا حوالہ دیں تاکہ ایپ کو عین آپ کا نیٹو سورس ملے۔

```bash
# From the strata-storage root
yarn build

# In your host app's package.json, add:
# "strata-storage": "file:../../"   (adjust the relative path)
yarn install
```

### 2.3 نیٹو پلیٹ فارمز شامل کریں (پہلے سے ہوں تو چھوڑ دیں) {#23-add-native-platforms-skip-if-they-already-exist}

```bash
npx cap add ios
npx cap add android
```

### 2.4 Sync {#24-sync}

جب بھی `strata-storage` دوبارہ بلڈ کریں یا کوئی نیٹو فائل چھیڑیں، sync چلانا ضروری ہے۔

```bash
npx cap sync ios
npx cap sync android
```

`cap sync` بنا ہوا JS بنڈل اور نیٹو پلگ اِن Xcode اور Gradle پراجیکٹس میں کاپی کرتا ہے۔ یہ CocoaPods انسٹال نہیں کرتا۔

### 2.5 iOS: ‏CocoaPods / SPM {#25-ios--cocoapods--spm}

```bash
cd ios/App
pod install
cd ../..
```

پراجیکٹ CocoaPods کے بجائے Swift Package Manager استعمال کرتا ہے تو `ios/App/App.xcodeproj` کو Xcode میں کھولیں، **File > Packages > Resolve Package Versions** پر جائیں، اور کام مکمل ہونے کا انتظار کریں۔

CocoaPods کے ساتھ workspace کھولیں، `.xcodeproj` کبھی نہیں:

```bash
npx cap open ios
# or, with CocoaPods: open ios/App/App.xcworkspace
```

Xcode کی ٹول بار میں سمولیٹر یا جڑی ہوئی ڈیوائس چنیں، پھر **Run** (⌘R) دبائیں۔

### 2.6 Android: ‏Gradle sync {#26-android--gradle-sync}

```bash
npx cap open android
```

Android Studio کھلتا ہے۔ **Gradle sync** مکمل ہونے کا انتظار کریں (پروگریس بار نیچے ہے)۔ sync ناکام ہو تو **Build > Sync Project with Gradle Files** آزمائیں اور ایررز کے لیے **Build** کا آؤٹ پٹ پینل دیکھیں۔

ڈیوائسز کی فہرست میں ایمولیٹر یا جڑی ہوئی ڈیوائس چنیں، پھر **Run** (سبز مثلث) دبائیں۔

### 2.7 ٹیسٹ اسکرپٹ کو ایپ سے جوڑنا {#27-plumbing-the-test-script-into-the-app}

سب سے آسان طریقہ یہ ہے کہ ایپ میں ایک بٹن رکھیں جو `runStorageTests()` فنکشن کال کرے اور نتائج نظر آنے والے `<pre>` ایلیمنٹ یا نیٹو لاگ میں لکھے۔ §3 کے کوڈ کے ٹکڑے اپنے آپ میں مکمل اے سنکرونس فنکشنز ہیں، جنہیں آپ اس بٹن سے کال کر سکتے ہیں۔ جدول پر کام کرتے ہوئے pass/fail دیکھنے کے لیے `console.log` استعمال کریں (یہ Xcode کے ڈیوائس کنسول اور `adb logcat` میں نظر آتا ہے)۔

---

## 3. ٹیسٹوں کا جدول {#3-test-matrix}

کوڈ کے تمام ٹکڑے `strata-storage` کا `defineStorage()` استعمال کرتے ہیں۔ اسے ٹیسٹ فائل کے شروع میں امپورٹ کریں:

```typescript
import { defineStorage } from 'strata-storage';
import { PreferencesAdapter } from 'strata-storage/capacitor';
import { SecureAdapter } from 'strata-storage/capacitor';
import { SqliteAdapter } from 'strata-storage/capacitor';
import { FilesystemAdapter } from 'strata-storage/capacitor';
```

ہر حصہ الگ ہے۔ انہیں کسی بھی ترتیب میں اور اکیلے اکیلے چلا سکتے ہیں۔

---

### 3.1 Preferences (UserDefaults / SharedPreferences) {#31-preferences-userdefaults--sharedpreferences}

**نیٹو اسٹوریج:** iOS پر `NSUserDefaults`، Android پر `SharedPreferences`۔ ڈیٹا ایپ دوبارہ شروع ہونے پر بھی رہتا ہے مگر انکرپٹڈ نہیں ہوتا۔ ٹوکن یا لاگ اِن معلومات یہاں نہ رکھیں۔

```typescript
async function testPreferences() {
  const storage = defineStorage({
    defaultStorages: ['preferences'],
  });
  storage.registerAdapter(new PreferencesAdapter());
  await storage.refreshAdapters();

  // --- set / get round-trip ---
  await storage.set('pref_test_key', 'hello-native', { storage: 'preferences' });
  const got = await storage.get<string>('pref_test_key', { storage: 'preferences' });
  console.assert(got === 'hello-native', 'FAIL preferences: get after set');

  // --- keys ---
  await storage.set('pref_key_a', 1, { storage: 'preferences' });
  await storage.set('pref_key_b', 2, { storage: 'preferences' });
  const keys = await storage.keys(undefined, { storage: 'preferences' });
  console.assert(keys.includes('pref_test_key'), 'FAIL preferences: keys missing pref_test_key');
  console.assert(keys.includes('pref_key_a'), 'FAIL preferences: keys missing pref_key_a');

  // --- remove ---
  await storage.remove('pref_key_a', { storage: 'preferences' });
  const afterRemove = await storage.keys(undefined, { storage: 'preferences' });
  console.assert(!afterRemove.includes('pref_key_a'), 'FAIL preferences: key still present after remove');

  // --- clear ---
  await storage.clear({ storage: 'preferences' });
  const afterClear = await storage.keys(undefined, { storage: 'preferences' });
  console.assert(afterClear.length === 0, 'FAIL preferences: keys not empty after clear');

  console.log('PASS preferences');
}
```

**متوقع نتائج:**

| قدم | متوقع |
|------|----------|
| `set` کے بعد `get` | `'hello-native'` لوٹاتا ہے (سٹرنگ، null نہیں) |
| `keys` | فہرست میں دونوں لکھی ہوئی کیز ہیں |
| `remove` کے بعد `keys` | `pref_key_a` نہیں ہے؛ باقی کیز موجود ہیں |
| `clear` کے بعد `keys` | خالی فہرست `[]` |

**برقرار رہنے کی جانچ:** ایپ پوری طرح بند کریں (iOS پر سوائپ کر کے ہٹائیں، Android پر زبردستی بند کریں)، دوبارہ کھولیں، اور `clear` کال کرنے سے پہلے `storage.get('pref_test_key', { storage: 'preferences' })` کال کریں۔ اب بھی `'hello-native'` ہی لوٹنا چاہیے۔

---

### 3.2 Secure (Keychain / Android Keystore) {#32-secure-keychain--android-keystore}

**نیٹو اسٹوریج:** iOS Keychain (`SecItemAdd`/`SecItemCopyMatching`)؛ Android پر AES-256-GCM، ایسی کلیدوں کے ساتھ جو Android Keystore میں بنتی ہیں۔ آپ کی ایپ کوئی کلید نہیں دیتی۔

**Android کے لیے نوٹ:** Strata Storage 5.x،‏ API 37 پر کمپائل ہوتا ہے۔ Gradle sync ناکام ہو تو Android Studio میں **File > Sync Project with Gradle Files** دوبارہ آزمانے سے پہلے اپنی ایپ کے Capacitor 9 کے ٹولز اور compile SDK دیکھیں۔

```typescript
async function testSecure() {
  const storage = defineStorage({
    defaultStorages: ['secure'],
  });
  storage.registerAdapter(new SecureAdapter());
  await storage.refreshAdapters();

  const secret = 'super-secret-token-abc123';
  await storage.set('secure_token', secret, { storage: 'secure' });

  // --- basic round-trip ---
  const got = await storage.get<string>('secure_token', { storage: 'secure' });
  console.assert(got === secret, 'FAIL secure: get after set');

  // --- keys and remove ---
  const keys = await storage.keys(undefined, { storage: 'secure' });
  console.assert(keys.includes('secure_token'), 'FAIL secure: key missing from keys()');

  await storage.remove('secure_token', { storage: 'secure' });
  const gone = await storage.get<string>('secure_token', { storage: 'secure' });
  console.assert(gone === null, 'FAIL secure: key still readable after remove');

  console.log('PASS secure');
}
```

**ایپ دوبارہ شروع ہونے پر برقرار رہنا:** Secure اڈاپٹر کی سب سے اہم بات یہی ہے۔ `set` کال کرنے کے بعد ایپ کو زبردستی بند کریں اور دوبارہ کھولیں۔ پھر:

```typescript
// Run this in isolation AFTER relaunching the app — do NOT call clear() before restarting
const storage = defineStorage({
  defaultStorages: ['secure'],
});
storage.registerAdapter(new SecureAdapter());
await storage.refreshAdapters();
const token = await storage.get<string>('secure_token', { storage: 'secure' });
console.assert(token === 'super-secret-token-abc123', 'FAIL secure: not persisted across restart');
console.log('PASS secure persistence');
```

**متوقع نتائج:**

| قدم | متوقع |
|------|----------|
| `set` کے بعد `get` | راز کی عین وہی سٹرنگ لوٹاتا ہے |
| `keys` | اس میں `'secure_token'` ہے |
| `remove` کے بعد `get` | `null` لوٹاتا ہے |
| ایپ دوبارہ شروع ہونے کے بعد `get` | راز کی عین وہی سٹرنگ لوٹاتا ہے (Keychain / Android Keystore دوبارہ شروع ہونے پر برقرار رہا) |

#### 3.2b Android: ‏4.x سے اپ گریڈ {#32b-android-upgrading-from-4x}

ورژن 4.x محفوظ ویلیوز Jetpack کے `EncryptedSharedPreferences` میں رکھتا تھا۔ 5.x انہیں اپنی فائل میں، Android Keystore کی کلیدوں سے انکرپٹ کر کے رکھتا ہے، اور ہر پرانی ویلیو کو پہلی بار پڑھے جانے پر منتقل کر دیتا ہے۔

1. ایپ کا وہ بلڈ انسٹال کریں جو `strata-storage@4.0.1` استعمال کرتا ہے، اور اوپر کے کوڈ سے `secure_token` لکھیں۔
2. اسی کے اوپر 5.x والا بلڈ انسٹال کریں۔ بیچ میں ایپ اَن انسٹال نہ کریں، کیونکہ اس سے ڈیٹا مٹ جاتا ہے۔
3. `secure_token` پڑھیں۔ وہی راز لوٹنا چاہیے۔
4. ایپ زبردستی بند کریں، دوبارہ کھولیں اور ایک بار پھر پڑھیں۔ اب ویلیو نئی فائل سے آتی ہے۔

#### 3.2c Android: بیک اپ سے بحالی کے بعد {#32c-android-after-a-restore}

بیک اپ انکرپٹڈ فائل واپس لا سکتا ہے، مگر اس کی کلید کبھی نہیں۔ بحال کی ہوئی ایپ پر کوئی محفوظ ویلیو پڑھیں: `get()` کو `StorageReadError` سے ریجیکٹ ہونا چاہیے (`code: 'STORAGE_READ_FAILED'`)۔ یہاں `null` کا مطلب ہوتا “کچھ محفوظ نہیں ہے”، جو سچ نہیں۔

---

### 3.3 SQLite {#33-sqlite}

چار چیزیں جانچنی ہیں: (a) پورا `StorageValue` ریپر لکھ کر واپس پڑھنے پر برقرار رہتا ہے، (b) TTL کا وقت گزرنے کے بعد null لوٹتا ہے، (c) مختلف `database`/`table` والے دو اڈاپٹر انسٹنس کا ڈیٹا ایک دوسرے میں نہیں آتا، اور (d) `size(true)`، `detailed` والی تفصیل لوٹاتا ہے۔

#### 3.3a ٹیگز، TTL اور میٹا ڈیٹا کے ساتھ ویلیو لکھ کر واپس پڑھنا {#33a-value-round-trip-with-tags-ttl-and-metadata}

```typescript
async function testSqliteRoundTrip() {
  const sqlite = new SqliteAdapter({ database: 'strata', table: 'storage' });
  const storage = defineStorage({
    defaultStorages: ['sqlite'],
  });
  storage.registerAdapter(sqlite);
  await storage.refreshAdapters();

  const payload = {
    userId: 'u_001',
    profile: { name: 'Alice', role: 'admin' },
    scores: [10, 20, 30],
  };

  await storage.set('rt_test', payload, {
    storage: 'sqlite',
    tags: ['user', 'profile'],
    expireAt: Date.now() + 60_000,          // 60 s from now
    metadata: { source: 'verify-run' },
  });

  const wrapper = await sqlite.get<typeof payload>('rt_test');

  // Shape assertions — these all fail if native returns a bare value instead of the wrapper
  console.assert(wrapper !== null, 'FAIL sqlite round-trip: get returned null');
  console.assert(typeof wrapper?.created === 'number', 'FAIL sqlite round-trip: created missing');
  console.assert(typeof wrapper?.updated === 'number', 'FAIL sqlite round-trip: updated missing');
  console.assert(typeof wrapper?.expires === 'number', 'FAIL sqlite round-trip: expires missing');
  console.assert(Array.isArray(wrapper?.tags), 'FAIL sqlite round-trip: tags not an array');
  console.assert(wrapper?.tags?.includes('profile'), 'FAIL sqlite round-trip: tag "profile" missing');
  console.assert(wrapper?.metadata?.source === 'verify-run', 'FAIL sqlite round-trip: metadata wrong');

  // Value shape
  console.assert(wrapper?.value?.userId === 'u_001', 'FAIL sqlite round-trip: value.userId wrong');
  console.assert(wrapper?.value?.scores?.length === 3, 'FAIL sqlite round-trip: value.scores length wrong');

  console.log('PASS sqlite round-trip');
}
```

**کیا جانچا جا رہا ہے:** نیٹو `get` ہینڈلر پورا `StorageValue<T>` آبجیکٹ لوٹاتا ہے، کالم کے سیدھے بائٹس نہیں۔ JS اڈاپٹر `result.value as StorageValue<T>` کرتا ہے؛ نیٹو صرف اندر کی ویلیو بھیجے تو اوپر شکل کی تمام جانچیں ناکام ہو جاتی ہیں۔

#### 3.3b TTL کی میعاد {#33b-ttl-expiry}

```typescript
async function testSqliteTtl() {
  const sqlite = new SqliteAdapter({ database: 'strata', table: 'storage' });
  const storage = defineStorage({
    defaultStorages: ['sqlite'],
  });
  storage.registerAdapter(sqlite);
  await storage.refreshAdapters();

  // Write with a 1-second TTL
  await storage.set('ttl_test', 'ephemeral', {
    storage: 'sqlite',
    expireAt: Date.now() + 1_000,
  });

  // Immediately readable
  const before = await storage.get<string>('ttl_test', { storage: 'sqlite' });
  console.assert(before === 'ephemeral', 'FAIL sqlite TTL: not readable before expiry');

  // Wait for expiry
  await new Promise(resolve => setTimeout(resolve, 1_500));

  const after = await storage.get<string>('ttl_test', { storage: 'sqlite' });
  console.assert(after === null, 'FAIL sqlite TTL: key still readable after expiry');

  console.log('PASS sqlite TTL');
}
```

#### 3.3c الگ اسٹورز کی علیحدگی {#33c-multi-store-isolation}

کئی اسٹورز کی بنیادی شرط یہی ہے: مختلف `database` یا `table` والے دو `SqliteAdapter` انسٹنس واقعی الگ ٹیبلز پر جائیں اور ایک کا ڈیٹا دوسرے میں کبھی نہ آئے۔

```typescript
async function testSqliteMultiStore() {
  // Adapter A — database 'alpha', table 'main'
  const adapterA = new SqliteAdapter({ database: 'alpha', table: 'main' });
  const storageA = defineStorage({
    defaultStorages: ['sqlite'],
  });
  storageA.registerAdapter(adapterA);
  await storageA.refreshAdapters();

  // Adapter B — database 'beta', table 'main'
  const adapterB = new SqliteAdapter({ database: 'beta', table: 'main' });
  const storageB = defineStorage({
    defaultStorages: ['sqlite'],
  });
  storageB.registerAdapter(adapterB);
  await storageB.refreshAdapters();

  // Write the SAME key with different values to each store
  await storageA.set('collision_key', 'value-from-alpha', { storage: 'sqlite' });
  await storageB.set('collision_key', 'value-from-beta', { storage: 'sqlite' });

  const fromA = await storageA.get<string>('collision_key', { storage: 'sqlite' });
  const fromB = await storageB.get<string>('collision_key', { storage: 'sqlite' });

  console.assert(fromA === 'value-from-alpha', 'FAIL sqlite multi-store: alpha value wrong');
  console.assert(fromB === 'value-from-beta', 'FAIL sqlite multi-store: beta value wrong');
  console.assert(fromA !== fromB, 'FAIL sqlite multi-store: stores are not isolated');

  // Clearing one store must not affect the other
  await storageA.clear({ storage: 'sqlite' });
  const afterClearA = await storageA.get<string>('collision_key', { storage: 'sqlite' });
  const stillInB = await storageB.get<string>('collision_key', { storage: 'sqlite' });

  console.assert(afterClearA === null, 'FAIL sqlite multi-store: clear did not remove from alpha');
  console.assert(stillInB === 'value-from-beta', 'FAIL sqlite multi-store: clear leaked into beta');

  console.log('PASS sqlite multi-store');
}
```

**کیا جانچا جا رہا ہے:** نیٹو ہینڈلر وہی `database` اور `table` استعمال کرتا ہے جو اسے دیے گئے، اس لیے `alpha.db` اور `beta.db` ڈسک پر الگ فائلیں ہیں۔ وہ انہیں نظرانداز کرتا تو دونوں اسٹورز آخر میں لکھی گئی ویلیو لوٹاتے۔

#### 3.3d `size(true)` کی شکل {#33d-sizetrue-shape}

```typescript
async function testSqliteDetailedSize() {
  const sqlite = new SqliteAdapter({ database: 'strata', table: 'storage' });
  const storage = defineStorage({
    defaultStorages: ['sqlite'],
  });
  storage.registerAdapter(sqlite);
  await storage.refreshAdapters();

  // Seed a couple of entries so size is non-zero
  await storage.set('sz_a', { x: 1 }, { storage: 'sqlite', tags: ['t1'] });
  await storage.set('sz_b', 'plain string', { storage: 'sqlite' });

  const info = await sqlite.size(true);

  console.assert(typeof info.total === 'number', 'FAIL sqlite size: total not a number');
  console.assert(typeof info.count === 'number', 'FAIL sqlite size: count not a number');
  console.assert(info.count >= 2, 'FAIL sqlite size: count below 2 after seeding');

  // These must be populated when detailed=true
  console.assert(info.detailed !== undefined, 'FAIL sqlite size: detailed undefined');
  console.assert(typeof info.detailed?.keys === 'number', 'FAIL sqlite size: detailed.keys not a number');
  console.assert(typeof info.detailed?.values === 'number', 'FAIL sqlite size: detailed.values not a number');
  console.assert(typeof info.detailed?.metadata === 'number', 'FAIL sqlite size: detailed.metadata not a number');

  // Sanity: the sum of the three columns should be close to total
  const colSum = (info.detailed?.keys ?? 0) + (info.detailed?.values ?? 0) + (info.detailed?.metadata ?? 0);
  // Allow for padding / overhead — just check it's within an order of magnitude
  console.assert(colSum > 0 && colSum <= info.total * 5, 'FAIL sqlite size: column sum implausible');

  console.log('PASS sqlite size detailed', info);
}
```

**`info` کی متوقع شکل:**

```json
{
  "total": 312,
  "count": 2,
  "detailed": {
    "keys": 10,
    "values": 280,
    "metadata": 22
  }
}
```

بائٹس کی عین تعداد ڈیوائس اور سطر کے مواد کے حساب سے بدلے گی؛ اہم یہ ہے کہ `detailed` کے تینوں فیلڈز موجود ہوں اور منفی نہ ہوں۔

---

### 3.4 Filesystem {#34-filesystem}

**نیٹو اسٹوریج:** ہر کی کے لیے ایک JSON فائل، ایپ کی سینڈ باکس اسٹوریج کے ایک الگ سب فولڈر میں:

- iOS: ‏`<NSDocumentsDirectory>/strata_storage/<sanitised-key>.json`
- Android: ‏`<Context.getFilesDir()>/strata_storage/<sanitised-key>.json`

پورا `StorageValue` ریپر JSON میں سیریلائز ہو کر فائل میں لکھا جاتا ہے۔ `keys()` فولڈر کی فہرست دیتا ہے۔ `size()` فائلوں کے سائز جمع کرتا ہے۔

```typescript
async function testFilesystem() {
  const fsAdapter = new FilesystemAdapter();

  // Confirm the adapter reports itself as available on-device
  const available = await fsAdapter.isAvailable();
  console.assert(available === true, 'FAIL filesystem: isAvailable() returned false — plugin not wired?');

  const storage = defineStorage({
    defaultStorages: ['filesystem'],
  });
  storage.registerAdapter(fsAdapter);
  await storage.refreshAdapters();

  // --- set / get ---
  const testValue = { report: 'q1-2026', lines: 42 };
  await storage.set('fs_doc', testValue, { storage: 'filesystem' });

  const got = await storage.get<typeof testValue>('fs_doc', { storage: 'filesystem' });
  console.assert(got?.report === 'q1-2026', 'FAIL filesystem: get after set — report field wrong');
  console.assert(got?.lines === 42, 'FAIL filesystem: get after set — lines field wrong');

  // --- keys ---
  await storage.set('fs_doc_b', 'extra', { storage: 'filesystem' });
  const keys = await storage.keys(undefined, { storage: 'filesystem' });
  console.assert(keys.includes('fs_doc'), 'FAIL filesystem: keys missing fs_doc');
  console.assert(keys.includes('fs_doc_b'), 'FAIL filesystem: keys missing fs_doc_b');

  // --- remove ---
  await storage.remove('fs_doc_b', { storage: 'filesystem' });
  const afterRemove = await storage.keys(undefined, { storage: 'filesystem' });
  console.assert(!afterRemove.includes('fs_doc_b'), 'FAIL filesystem: key present after remove');

  // --- size ---
  const sizeInfo = await fsAdapter.size();
  console.assert(typeof sizeInfo.total === 'number' && sizeInfo.total > 0, 'FAIL filesystem: size().total not positive');
  console.assert(sizeInfo.count >= 1, 'FAIL filesystem: size().count is 0 after writing');

  // --- clear ---
  await storage.clear({ storage: 'filesystem' });
  const afterClear = await storage.keys(undefined, { storage: 'filesystem' });
  console.assert(afterClear.length === 0, 'FAIL filesystem: keys not empty after clear');

  console.log('PASS filesystem');
}
```

**اصل فائل دیکھنا (اختیاری، مگر بہتر):**

iOS سمولیٹر پر آپ Xcode کی Device & Simulators ونڈو سے دیکھ سکتے ہیں کہ فائل واقعی موجود ہے: **Window > Devices and Simulators** کھولیں، اپنا سمولیٹر چنیں، ایپ کے ساتھ سیٹنگز کے آئیکن پر کلک کریں، اور **Download Container** چنیں۔ `.xcappdata` کو کھولیں (unzip) اور `AppData/Documents/strata_storage/fs_doc.json` ڈھونڈیں۔

Android ایمولیٹر پر Android Studio کا **Device File Explorer** (نیچے دائیں پینل) استعمال کریں: `data/data/<your.app.id>/files/strata_storage/` پر جائیں۔ کامیاب `set` کے بعد وہاں `fs_doc.json` نظر آنی چاہیے۔

---

### 3.5 اسٹوریج کی ہر قسم پر `isAvailable` {#35-isavailable-per-storage-type}

پورے ٹیسٹ چلانے سے پہلے ہر اڈاپٹر پر `isAvailable()` کال کریں، تاکہ یقین ہو جائے کہ پلگ اِن کا برج جڑا ہوا ہے۔ ان میں سے کوئی توقع کے خلاف `false` لوٹائے تو §5 مسائل حل کرنا دیکھیں۔

```typescript
async function testIsAvailable() {
  const prefs = new PreferencesAdapter();
  const secure = new SecureAdapter();
  const sqlite = new SqliteAdapter();
  const fs = new FilesystemAdapter();

  const results = {
    preferences: await prefs.isAvailable(),
    secure: await secure.isAvailable(),
    sqlite: await sqlite.isAvailable(),
    filesystem: await fs.isAvailable(),
  };

  console.log('isAvailable results:', results);

  // All four must be true on both platforms
  Object.entries(results).forEach(([name, val]) => {
    console.assert(val === true, `FAIL isAvailable: ${name} returned false`);
  });

  console.log('PASS isAvailable');
}
```

**پلیٹ فارمز پر متوقع نتائج:**

| اسٹوریج کی قسم | iOS سمولیٹر | iOS اصلی ڈیوائس | Android ایمولیٹر | Android اصلی ڈیوائس |
|---|:---:|:---:|:---:|:---:|
| `preferences` | `true` | `true` | `true` | `true` |
| `secure` | `true` | `true` | `true` | `true` |
| `sqlite` | `true` | `true` | `true` | `true` |
| `filesystem` | `true` | `true` | `true` | `true` |

ویب (Capacitor کے بغیر) پر `isAvailable()` جان بوجھ کر `false` لوٹاتا ہے؛ یہ جانچ `isCapacitor()` کے پیچھے ہے۔ یہ ٹیسٹ براؤزر ٹیب میں چلائیں تو ہمیشہ `false` آئے گا۔

---

## 4. متوقع اور اصل نتائج کی چیک لسٹ {#4-expected-vs-actual-checklist}

یہ جدول پرنٹ یا کاپی کر لیں۔ ہر پلیٹ فارم پر ٹیسٹ کرتے ہوئے ہر خانے پر نشان لگائیں۔ خانہ تب سبز ہے جب `console.assert` کی تمام کالز پاس ہوں اور لاگ میں `PASS <section>` لکھا آئے۔

| ٹیسٹ | iOS سمولیٹر | iOS اصلی ڈیوائس | Android ایمولیٹر | Android اصلی ڈیوائس |
|---|:---:|:---:|:---:|:---:|
| **isAvailable: ‏preferences** | ☐ | ☐ | ☐ | ☐ |
| **isAvailable: ‏secure** | ☐ | ☐ | ☐ | ☐ |
| **isAvailable: ‏sqlite** | ☐ | ☐ | ☐ | ☐ |
| **isAvailable: ‏filesystem** | ☐ | ☐ | ☐ | ☐ |
| **Preferences: ‏set / get** | ☐ | ☐ | ☐ | ☐ |
| **Preferences: ‏keys** | ☐ | ☐ | ☐ | ☐ |
| **Preferences: ‏remove** | ☐ | ☐ | ☐ | ☐ |
| **Preferences: ‏clear** | ☐ | ☐ | ☐ | ☐ |
| **Preferences: دوبارہ شروع ہونے پر برقرار رہنا** | ☐ | ☐ | ☐ | ☐ |
| **Secure: ‏set / get** | ☐ | ☐ | ☐ | ☐ |
| **Secure: ‏remove** | ☐ | ☐ | ☐ | ☐ |
| **Secure: دوبارہ شروع ہونے پر برقرار رہنا** | ☐ | ☐ | ☐ | ☐ |
| **Secure: ‏4.x کی لکھی ہوئی ویلیو اپ گریڈ کے بعد پڑھی جاتی ہے** | — | — | ☐ | ☐ |
| **Secure: بیک اپ سے بحالی کے بعد `get` ایرر دیتا ہے، null نہیں لوٹاتا** | — | — | ☐ | ☐ |
| **SQLite: ویلیو لکھ کر واپس پڑھنا (ریپر کی شکل)** | ☐ | ☐ | ☐ | ☐ |
| **SQLite: ‏TTL ختم ہونے پر null** | ☐ | ☐ | ☐ | ☐ |
| **SQLite: الگ اسٹورز کی علیحدگی** | ☐ | ☐ | ☐ | ☐ |
| **SQLite: ‏size(true) کی شکل** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem: ‏isAvailable** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem: ‏set / get** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem: ‏keys / remove** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem: ‏size** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem: ‏clear** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem: فائل Documents فولڈر میں نظر آتی ہے** | ☐ | ☐ | ☐ | ☐ |

---

## 5. مسائل حل کرنا {#5-troubleshooting}

### پلگ اِن رجسٹر نہیں ہوا: ہر کال `undefined` لوٹاتی ہے {#plugin-not-registered--every-call-returns-undefined}

JavaScript کی پرت کو تمام نیٹو کالز سے `undefined` تب ملتا ہے جب `StrataStoragePlugin.m` کے `CAP_PLUGIN` میکرو میں کوئی میتھڈ رہ گیا ہو یا فائل نیٹو ٹارگٹ میں کمپائل نہ ہوئی ہو۔ یہ دیکھیں:

1. `ios/Plugin/StrataStoragePlugin.m` کھولیں اور تصدیق کریں کہ آپ جو میتھڈ کال کر رہے ہیں وہ `CAP_PLUGIN(StrataStoragePlugin, "StrataStorage", ...)` بلاک میں ہے۔ پوری فہرست یہ ہونی چاہیے:
   ```
   isAvailable, get, set, remove, clear, keys, size, query, cleanupExpired,
   getUserDefaults, setUserDefaults, getKeychain, setKeychain
   ```
   فائل سسٹم کے کام عام `get/set/remove/clear/keys/size` میتھڈز سے `storage: 'filesystem'` کے ساتھ ہوتے ہیں؛ ان کے لیے CAP_PLUGIN میں الگ اندراج نہیں چاہیے۔
2. بدلی ہوئی `.m` فائل Xcode پراجیکٹ میں دوبارہ کاپی کرنے کے لیے `npx cap sync ios` پھر چلائیں، اس کے بعد بلڈ صاف کریں (**Product > Clean Build Folder**، ⇧⌘K) اور دوبارہ بلڈ کریں۔

### iOS: ‏`pod install` ناکام ہو یا پلگ اِن نہ ملے {#ios-pod-install-fails-or-plugin-not-found}

- تصدیق کریں کہ `cap sync` کے بعد `strata-storage`، `ios/App/Podfile` میں ہے (CocoaPods والے پراجیکٹس)۔ نہ ہو تو دیکھیں کہ `node_modules/strata-storage/StrataStorage.podspec` موجود اور درست ہے۔
- repo کی کیش پرانی ہو تو `pod repo update` اور پھر `pod install` دوبارہ چلائیں۔
- SPM کے لیے: دیکھیں کہ Xcode کی پیکیج فہرست میں مقامی فائل کا حوالہ درست `strata-storage` فولڈر پر ہے۔ `yarn build` دوبارہ چلانے کے بعد SPM کی کیش **File > Packages > Reset Package Caches** سے صاف کرنی پڑ سکتی ہے۔

### Android: ‏`secure` کے لیے `isAvailable()`، `false` لوٹاتا ہے {#android-isavailable-returns-false-for-secure}

Strata Storage 5.x کو API 26 یا نیا چاہیے۔ اپنی ایپ کا ملا ہوا (merged) minimum SDK دیکھیں اور API 26+ والا ایمولیٹر امیج استعمال کریں۔

ایپ اب بھی API 37 سے کم پر کمپائل ہوتی ہے تو اس کی Android کنفیگریشن اپ ڈیٹ کریں اور دوبارہ sync کریں:

```groovy
// android/app/build.gradle
android {
    compileSdkVersion 37
    defaultConfig {
        minSdkVersion 26
    }
}
```

### Android: ایسی کی پر `StorageReadError` جو “اس ڈیوائس پر نہیں ہے” {#android-storagereaderror-for-a-key-that-is-not-on-this-device}

ایپ کا ڈیٹا بیک اپ سے واپس آیا ہے، اور Android وہ کلید کبھی بیک اپ نہیں کرتا جس سے ڈیٹا انکرپٹ ہوا تھا۔ وہ ویلیوز دوبارہ نہیں پڑھی جا سکتیں۔ محفوظ اسٹور صاف کریں اور صارف سے ایک بار پھر سائن اِن کروائیں:

```typescript
await storage.clear({ storage: 'secure' });
```

### SQLite کے کئی اسٹورز: دونوں سے ایک ہی ویلیو آتی ہے {#sqlite-multi-store-both-stores-return-the-same-value}

نیٹو `get`/`set`/`clear`/`keys` ہینڈلرز کو `database` اور `table`، JS کے آپشنز آبجیکٹ سے ملتے ہیں۔ دونوں اسٹورز پھر بھی ٹکرائیں تو نیٹو ہینڈلر میں Capacitor کال کے اصل آپشنز لاگ کر کے دیکھیں کہ پیرامیٹرز پہنچ رہے ہیں۔ Android پر یہ Java ہینڈلر میں `call.getString("database")` ہے؛ iOS پر Swift ہینڈلر میں `call.getString("database")`۔ `nil` آئے تو اس کا مطلب ہے کہ JS اڈاپٹر پیرامیٹر نہیں بھیج رہا۔

### Filesystem: ‏`isAvailable()`، `false` لوٹاتا ہے {#filesystem-isavailable-returns-false}

`FilesystemAdapter.isAvailable()` پلگ اِن کے ذریعے `StrataStorage.isAvailable({ storage: 'filesystem' })` کال کرتا ہے۔ نیٹو ہینڈلر کو `'filesystem'` والی صورت الگ سے سنبھالنی اور `{ available: true }` لوٹانا چاہیے۔ ہینڈلر میں `filesystem` کی شاخ نہ ہو تو بات ایرر تک پہنچے گی یا `false` لوٹے گا۔ تصدیق کریں کہ نیٹو ہینڈلر اسٹوریج کی چاروں قسمیں سنبھالتا ہے۔

### Xcode: رن ٹائم پر `StrataStoragePlugin` کلاس نہیں ملی {#xcode-stratastorageplugin-class-not-found-at-runtime}

derived data صاف کریں: Xcode میں **Product > Clean Build Folder** (⇧⌘K) چلائیں، `~/Library/Developer/Xcode/DerivedData` مٹائیں، پھر دوبارہ بلڈ کریں۔ کلاس پھر بھی نہ ملے تو تصدیق کریں کہ `StrataStoragePlugin.swift` ٹارگٹ کے **Compile Sources** مرحلے میں شامل ہے۔

