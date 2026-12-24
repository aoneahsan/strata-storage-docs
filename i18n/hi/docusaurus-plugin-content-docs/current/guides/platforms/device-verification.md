---
title: "नेटिव स्टोरेज की डिवाइस पर जाँच"
topics: [capacitor, ios, android, testing]
description: "iOS या Android पर इंस्टॉल किए ऐप में Strata Storage के नेटिव अडैप्टर जाँचें: Capacitor 9 पर ऐप का सेटअप, सिंक, और लिखने, पढ़ने व दोबारा शुरू करने की जाँच।"
---

# डिवाइस पर नेटिव स्टोरेज जाँचें

> **किसके लिए:** पैकेज का लेखक (या योगदान देने वाला कोई भी, जिसके पास Xcode और Android Studio हो)।
>
> **मक़सद:** क्वालिटी की जाँचें (typecheck + build + lint) JS/TS वाले हिस्से को देखती हैं, पर नेटिव ब्रिज तक नहीं पहुँचतीं। iOS के Swift या Android के Java कोड में हुआ हर बदलाव सिम्युलेटर या असली डिवाइस पर हाथ से जाँचना होगा। इस गाइड में ठीक-ठीक चरण और अपेक्षित नतीजे हैं, ताकि कुछ न छूटे।
>
> **5.x के लिए:** Capacitor 9 वाला ऐप, जिसमें Android API 26 या नया और compile SDK 37 हो, या iOS 16 या नया।

---

## इस पेज पर {#contents}

1. [नेटिव जाँच अपने आप क्यों नहीं हो सकती](#1-why-native-verification-cannot-be-automated)
2. [ऐप का सेटअप](#2-host-app-setup)
3. [जाँच सूची](#3-test-matrix)
   - [3.1 Preferences (UserDefaults / SharedPreferences)](#31-preferences-userdefaults--sharedpreferences)
   - [3.2 Secure (Keychain / Android Keystore)](#32-secure-keychain--android-keystore)
   - [3.3 SQLite](#33-sqlite)
   - [3.4 Filesystem](#34-filesystem)
   - [3.5 हर स्टोरेज टाइप के लिए `isAvailable`](#35-isavailable-per-storage-type)
4. [अपेक्षित और असली नतीजों की सूची](#4-expected-vs-actual-checklist)
5. [समस्या सुलझाना](#5-troubleshooting)

---

## 1. नेटिव जाँच अपने आप क्यों नहीं हो सकती {#1-why-native-verification-cannot-be-automated}

Capacitor का ब्रिज JavaScript की हर कॉल को सीरियलाइज़ करके `StrataStoragePlugin.m` में रजिस्टर नेटिव मेथड तक भेजता है। किसी भी वेब/Node माहौल में `isCapacitor()` `false` लौटाता है और `StrataStorage.*` की हर कॉल वेब फ़ॉलबैक पर जाती है; असली डिवाइस या सिम्युलेटर के बाहर iOS या Android का रनटाइम चलाने का कोई तरीक़ा नहीं है।

यानी चार चीज़ें असली डिवाइस के बाहर नहीं जाँची जा सकतीं:

- **SQLite के कई स्टोर**: अलग `database`/`table` वाले दो `SqliteAdapter` इंस्टेंस डिस्क पर सच में अलग टेबल बनाते हैं या नहीं।
- **वापस मिली वैल्यू का रूप**: नेटिव `get` पूरा `StorageValue` रैपर (`created`, `updated`, `expires`, `tags`, `metadata` समेत) लौटाता है या सिर्फ़ अंदर की वैल्यू।
- **`size(true)`**: नेटिव कोड `detailed.keys / values / metadata` में बाइट का ब्योरा भरता है या नहीं।
- **Filesystem**: दोनों प्लैटफ़ॉर्म पर पढ़ना और लिखना सच में ऐप के documents फ़ोल्डर में होता है या नहीं।

`StrataStoragePlugin.m` का CAP_PLUGIN मैक्रो वह जगह है जहाँ मेथड रजिस्टर होते हैं: उस सूची में कोई मेथड न हो, तो JS से उसकी हर कॉल बिना कोई एरर दिए `undefined` लौटाती है। जब भी कोई मेथड उपलब्ध न लगे, सबसे पहले वही सूची देखें।

---

## 2. ऐप का सेटअप {#2-host-app-setup}

ऐसा Capacitor ऐप चाहिए जिसमें `strata-storage` लोकल डिपेंडेंसी के रूप में हो। इसके लिए `example-apps/demo-app/` वाला डेमो ऐप ही तय है। एकदम नया ऐप चाहिए, तो नीचे के चरण उसे शुरू से बनाते हैं।

### 2.1 Capacitor ऐप बनाएँ (या मौजूदा इस्तेमाल करें) {#21-create-or-reuse-a-capacitor-host-app}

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

### 2.2 strata-storage के अपने लोकल बिल्ड से जोड़ें {#22-point-to-your-local-build-of-strata-storage}

पहले पैकेज बिल्ड करें, फिर `file:` रेफ़रेंस दें, ताकि ऐप को ठीक आपका ही नेटिव सोर्स मिले।

```bash
# From the strata-storage root
yarn build

# In your host app's package.json, add:
# "strata-storage": "file:../../"   (adjust the relative path)
yarn install
```

### 2.3 नेटिव प्लैटफ़ॉर्म जोड़ें (पहले से हों तो छोड़ दें) {#23-add-native-platforms-skip-if-they-already-exist}

```bash
npx cap add ios
npx cap add android
```

### 2.4 सिंक {#24-sync}

जब भी `strata-storage` फिर से बिल्ड हो या कोई नेटिव फ़ाइल बदले, सिंक चलाना ज़रूरी है।

```bash
npx cap sync ios
npx cap sync android
```

`cap sync` बना हुआ JS बंडल और नेटिव प्लगइन, Xcode और Gradle प्रोजेक्ट में कॉपी करता है। यह CocoaPods इंस्टॉल नहीं करता।

### 2.5 iOS: CocoaPods / SPM {#25-ios--cocoapods--spm}

```bash
cd ios/App
pod install
cd ../..
```

प्रोजेक्ट CocoaPods की जगह Swift Package Manager इस्तेमाल करता हो, तो Xcode में `ios/App/App.xcodeproj` खोलें, **File > Packages > Resolve Package Versions** पर जाएँ और पैकेज मिल जाने तक रुकें।

CocoaPods के साथ workspace खोलें, `.xcodeproj` कभी नहीं:

```bash
npx cap open ios
# or, with CocoaPods: open ios/App/App.xcworkspace
```

Xcode के टूलबार में सिम्युलेटर या जुड़ा हुआ डिवाइस चुनें, फिर **Run** (⌘R) दबाएँ।

### 2.6 Android: Gradle सिंक {#26-android--gradle-sync}

```bash
npx cap open android
```

Android Studio खुलता है। **Gradle sync** पूरा होने तक रुकें (प्रोग्रेस बार नीचे है)। सिंक विफल हो, तो **Build > Sync Project with Gradle Files** आज़माएँ और एरर के लिए **Build** आउटपुट देखें।

डिवाइस की सूची से एम्युलेटर या जुड़ा हुआ डिवाइस चुनें, फिर **Run** (हरा तिकोना) दबाएँ।

### 2.7 जाँच का कोड ऐप में जोड़ना {#27-plumbing-the-test-script-into-the-app}

सबसे आसान तरीक़ा है ऐप में एक बटन जोड़ना, जो `runStorageTests()` फ़ंक्शन कॉल करे और नतीजे दिखने वाले `<pre>` में या नेटिव लॉग में लिखे। §3 के कोड अपने आप में पूरे एसिंक्रोनस फ़ंक्शन हैं, जिन्हें उसी बटन से कॉल किया जा सकता है। सूची पर आगे बढ़ते हुए पास/फ़ेल दर्ज करने के लिए `console.log` इस्तेमाल करें (यह Xcode के डिवाइस कंसोल और `adb logcat` में दिखता है)।

---

## 3. जाँच सूची {#3-test-matrix}

सारे कोड `strata-storage` का `defineStorage()` इस्तेमाल करते हैं। इसे अपनी टेस्ट फ़ाइल में सबसे ऊपर इंपोर्ट करें:

```typescript
import { defineStorage } from 'strata-storage';
import { PreferencesAdapter } from 'strata-storage/capacitor';
import { SecureAdapter } from 'strata-storage/capacitor';
import { SqliteAdapter } from 'strata-storage/capacitor';
import { FilesystemAdapter } from 'strata-storage/capacitor';
```

हर हिस्सा अपने आप में अलग है। इन्हें किसी भी क्रम में और अकेले भी चलाया जा सकता है।

---

### 3.1 Preferences (UserDefaults / SharedPreferences) {#31-preferences-userdefaults--sharedpreferences}

**नेटिव स्टोरेज:** iOS पर `NSUserDefaults`, Android पर `SharedPreferences`। डेटा ऐप दोबारा शुरू होने पर भी रहता है, पर एन्क्रिप्ट नहीं होता। यहाँ टोकन या लॉगिन जानकारी न रखें।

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

**अपेक्षित नतीजे:**

| चरण | अपेक्षित |
|------|----------|
| `set` के बाद `get` | `'hello-native'` लौटाता है (स्ट्रिंग, null नहीं) |
| `keys` | सूची में लिखी हुई दोनों कीज़ हैं |
| `remove` के बाद `keys` | `pref_key_a` नहीं है; बाक़ी कीज़ मौजूद हैं |
| `clear` के बाद `keys` | ख़ाली सूची `[]` |

**टिके रहने की जाँच:** ऐप पूरी तरह बंद करें (iOS पर स्वाइप करके, Android पर force-stop से), फिर से खोलें, और `clear` कॉल करने से पहले `storage.get('pref_test_key', { storage: 'preferences' })` कॉल करें। उसे अब भी `'hello-native'` लौटाना चाहिए।

---

### 3.2 Secure (Keychain / Android Keystore) {#32-secure-keychain--android-keystore}

**नेटिव स्टोरेज:** iOS Keychain (`SecItemAdd`/`SecItemCopyMatching`); Android पर AES-256-GCM, जिसकी कुंजियाँ Android Keystore में बनती हैं। आपके ऐप को कोई कुंजी नहीं देनी होती।

**Android के लिए:** Strata Storage 5.x, API 37 पर कंपाइल होता है। Gradle सिंक विफल हो, तो Android Studio में **File > Sync Project with Gradle Files** दोबारा चलाने से पहले अपने ऐप का Capacitor 9 टूलचेन और compile SDK देखें।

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

**ऐप दोबारा शुरू करने पर टिके रहना:** Secure अडैप्टर की सबसे ज़रूरी ख़ूबी यही है। `set` कॉल करने के बाद ऐप को ज़बरदस्ती बंद करें और फिर खोलें। उसके बाद:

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

**अपेक्षित नतीजे:**

| चरण | अपेक्षित |
|------|----------|
| `set` के बाद `get` | ठीक वही गुप्त स्ट्रिंग लौटाता है |
| `keys` | इसमें `'secure_token'` है |
| `remove` के बाद `get` | `null` लौटाता है |
| ऐप दोबारा शुरू करने के बाद `get` | ठीक वही गुप्त स्ट्रिंग लौटाता है (Keychain / Android Keystore का डेटा बना रहा) |

#### 3.2b Android: 4.x से अपग्रेड {#32b-android-upgrading-from-4x}

4.x वर्शन सुरक्षित वैल्यू Jetpack के `EncryptedSharedPreferences` में रखता था। 5.x उन्हें अपनी फ़ाइल में रखता है, जो Android Keystore की कुंजियों से एन्क्रिप्ट होती है, और हर पुरानी वैल्यू को पहली बार पढ़े जाने पर वहाँ ले जाता है।

1. ऐप का वह बिल्ड इंस्टॉल करें जो `strata-storage@4.0.1` इस्तेमाल करता है, और ऊपर के कोड से `secure_token` लिखें।
2. उसी के ऊपर 5.x वाला बिल्ड इंस्टॉल करें। बीच में अनइंस्टॉल न करें, क्योंकि उससे डेटा मिट जाता है।
3. `secure_token` पढ़ें। वही गुप्त वैल्यू वापस आनी चाहिए।
4. ऐप को force-stop करें, फिर खोलें और एक बार और पढ़ें। अब वैल्यू नई फ़ाइल से आती है।

#### 3.2c Android: बैकअप से लौटने के बाद {#32c-android-after-a-restore}

बैकअप एन्क्रिप्ट की हुई फ़ाइल वापस ला सकता है, पर उसकी कुंजी कभी नहीं। बैकअप से लौटे ऐप में कोई सुरक्षित वैल्यू पढ़ें: `get()` को `StorageReadError` (`code: 'STORAGE_READ_FAILED'`) से रिजेक्ट होना चाहिए। यहाँ `null` का मतलब होता "कुछ स्टोर नहीं है", जो सच नहीं है।

---

### 3.3 SQLite {#33-sqlite}

चार चीज़ें जाँचनी हैं: (a) लिखकर वापस पढ़ने पर पूरा `StorageValue` रैपर बना रहता है, (b) समय पूरा होने के बाद TTL पर null आता है, (c) अलग `database`/`table` वाले दो अडैप्टर इंस्टेंस डेटा साझा नहीं करते, और (d) `size(true)`, `detailed` ब्योरा लौटाता है।

#### 3.3a टैग, TTL और मेटाडेटा के साथ वैल्यू लिखकर वापस पढ़ना {#33a-value-round-trip-with-tags-ttl-and-metadata}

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

**क्या जाँचा जा रहा है:** नेटिव `get` पूरा `StorageValue<T>` ऑब्जेक्ट लौटाता है, कॉलम के सीधे बाइट नहीं। JS अडैप्टर `result.value as StorageValue<T>` करता है; नेटिव सिर्फ़ अंदर की वैल्यू भेजे, तो ऊपर की रूप वाली सारी जाँचें विफल होती हैं।

#### 3.3b TTL की समय-सीमा {#33b-ttl-expiry}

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

#### 3.3c कई स्टोर का अलगाव {#33c-multi-store-isolation}

कई स्टोर वाले नियम की जड़ यही है: अलग `database` या `table` वाले दो `SqliteAdapter` इंस्टेंस की टेबल सच में अलग होनी चाहिए और एक का डेटा दूसरे में कभी नहीं आना चाहिए।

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

**क्या जाँचा जा रहा है:** नेटिव कोड दिए गए `database` और `table` इस्तेमाल करता है, इसलिए `alpha.db` और `beta.db` डिस्क पर अलग फ़ाइलें हैं। वह इन्हें अनदेखा करता, तो दोनों स्टोर वही वैल्यू लौटाते जो सबसे बाद में लिखी गई।

#### 3.3d `size(true)` का रूप {#33d-sizetrue-shape}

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

**`info` का अपेक्षित रूप:**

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

बाइट की ठीक-ठीक संख्या डिवाइस और रिकॉर्ड के हिसाब से बदलेगी; ज़रूरी यह है कि `detailed` के तीनों फ़ील्ड मौजूद हों और शून्य से कम न हों।

---

### 3.4 Filesystem {#34-filesystem}

**नेटिव स्टोरेज:** हर की के लिए एक JSON फ़ाइल, जो ऐप के सैंडबॉक्स वाले स्टोरेज के एक अलग सबफ़ोल्डर में लिखी जाती है:

- iOS: `<NSDocumentsDirectory>/strata_storage/<sanitised-key>.json`
- Android: `<Context.getFilesDir()>/strata_storage/<sanitised-key>.json`

पूरा `StorageValue` रैपर JSON बनकर फ़ाइल में लिखा जाता है। `keys()` फ़ोल्डर की सूची देता है। `size()` फ़ाइलों का आकार जोड़ता है।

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

**असली फ़ाइल देखना (वैकल्पिक, पर सुझाया जाता है):**

iOS सिम्युलेटर में फ़ाइल सच में है या नहीं, यह Xcode की डिवाइस और सिम्युलेटर वाली विंडो से देखें: **Window > Devices and Simulators** खोलें, अपना सिम्युलेटर चुनें, ऐप के बगल के सेटिंग आइकन पर क्लिक करें और **Download Container** चुनें। `.xcappdata` को अनज़िप करें और `AppData/Documents/strata_storage/fs_doc.json` ढूँढें।

Android एम्युलेटर में Android Studio का **Device File Explorer** (नीचे दाईं ओर) खोलें और `data/data/<your.app.id>/files/strata_storage/` पर जाएँ। `set` सफल होने के बाद `fs_doc.json` वहाँ दिखनी चाहिए।

---

### 3.5 हर स्टोरेज टाइप के लिए `isAvailable` {#35-isavailable-per-storage-type}

पूरी जाँच सूची चलाने से पहले हर अडैप्टर पर `isAvailable()` कॉल करें, ताकि पक्का हो कि प्लगइन का ब्रिज जुड़ा है। इनमें से कोई बिना वजह `false` लौटाए, तो §5 समस्या सुलझाना देखें।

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

**हर प्लैटफ़ॉर्म पर अपेक्षित नतीजे:**

| स्टोरेज टाइप | iOS सिम्युलेटर | असली iOS डिवाइस | Android एम्युलेटर | असली Android डिवाइस |
|---|:---:|:---:|:---:|:---:|
| `preferences` | `true` | `true` | `true` | `true` |
| `secure` | `true` | `true` | `true` | `true` |
| `sqlite` | `true` | `true` | `true` | `true` |
| `filesystem` | `true` | `true` | `true` | `true` |

वेब (बिना Capacitor) पर `isAvailable()` जान-बूझकर `false` लौटाता है; यह जाँच `isCapacitor()` से होकर जाती है। ब्राउज़र के टैब में ये टेस्ट चलाने पर हमेशा `false` आएगा।

---

## 4. अपेक्षित और असली नतीजों की सूची {#4-expected-vs-actual-checklist}

इस टेबल को छाप लें या कॉपी करें। हर प्लैटफ़ॉर्म पर जाँच सूची चलाते हुए एक-एक ख़ाने पर निशान लगाएँ। ख़ाना तब हरा है जब सारी `console.assert` कॉल पास हों और लॉग में `PASS <section>` लिखा आए।

| टेस्ट | iOS सिम्युलेटर | असली iOS डिवाइस | Android एम्युलेटर | असली Android डिवाइस |
|---|:---:|:---:|:---:|:---:|
| **isAvailable: preferences** | ☐ | ☐ | ☐ | ☐ |
| **isAvailable: secure** | ☐ | ☐ | ☐ | ☐ |
| **isAvailable: sqlite** | ☐ | ☐ | ☐ | ☐ |
| **isAvailable: filesystem** | ☐ | ☐ | ☐ | ☐ |
| **Preferences: set / get** | ☐ | ☐ | ☐ | ☐ |
| **Preferences: keys** | ☐ | ☐ | ☐ | ☐ |
| **Preferences: remove** | ☐ | ☐ | ☐ | ☐ |
| **Preferences: clear** | ☐ | ☐ | ☐ | ☐ |
| **Preferences: दोबारा शुरू करने पर टिके रहना** | ☐ | ☐ | ☐ | ☐ |
| **Secure: set / get** | ☐ | ☐ | ☐ | ☐ |
| **Secure: remove** | ☐ | ☐ | ☐ | ☐ |
| **Secure: दोबारा शुरू करने पर टिके रहना** | ☐ | ☐ | ☐ | ☐ |
| **Secure: 4.x की लिखी वैल्यू अपग्रेड के बाद पढ़ी जाती है** | — | — | ☐ | ☐ |
| **Secure: बैकअप से लौटने के बाद `get` एरर देता है, null नहीं लौटाता** | — | — | ☐ | ☐ |
| **SQLite: वैल्यू लिखकर वापस पढ़ना (रैपर का रूप)** | ☐ | ☐ | ☐ | ☐ |
| **SQLite: TTL पूरा होने पर null आता है** | ☐ | ☐ | ☐ | ☐ |
| **SQLite: कई स्टोर का अलगाव** | ☐ | ☐ | ☐ | ☐ |
| **SQLite: size(true) का रूप** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem: isAvailable** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem: set / get** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem: keys / remove** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem: size** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem: clear** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem: फ़ाइल Documents फ़ोल्डर में दिखती है** | ☐ | ☐ | ☐ | ☐ |

---

## 5. समस्या सुलझाना {#5-troubleshooting}

### प्लगइन रजिस्टर नहीं है: हर कॉल `undefined` लौटाती है {#plugin-not-registered--every-call-returns-undefined}

`StrataStoragePlugin.m` के `CAP_PLUGIN` मैक्रो में कोई मेथड न हो, या फ़ाइल नेटिव टारगेट में कंपाइल न हुई हो, तो JavaScript को नेटिव कॉल से `undefined` मिलता है। यह देखें:

1. `ios/Plugin/StrataStoragePlugin.m` खोलें और पक्का करें कि जो मेथड कॉल हो रहा है, वह `CAP_PLUGIN(StrataStoragePlugin, "StrataStorage", ...)` ब्लॉक में है। पूरी सूची यह होनी चाहिए:
   ```
   isAvailable, get, set, remove, clear, keys, size, query, cleanupExpired,
   getUserDefaults, setUserDefaults, getKeychain, setKeychain
   ```
   Filesystem के काम `storage: 'filesystem'` के साथ आम `get/set/remove/clear/keys/size` मेथड से होते हैं; उनके लिए अलग CAP_PLUGIN एंट्री नहीं चाहिए।
2. `npx cap sync ios` फिर चलाएँ, ताकि बदली हुई `.m` फ़ाइल Xcode प्रोजेक्ट में कॉपी हो जाए, फिर बिल्ड साफ़ करें (**Product > Clean Build Folder**, ⇧⌘K) और दोबारा बिल्ड करें।

### iOS: `pod install` विफल होता है या प्लगइन नहीं मिलता {#ios-pod-install-fails-or-plugin-not-found}

- `cap sync` के बाद देखें कि `ios/App/Podfile` में `strata-storage` है (CocoaPods वाले प्रोजेक्ट में)। न हो, तो जाँचें कि `node_modules/strata-storage/StrataStorage.podspec` मौजूद और सही है।
- repo का कैश पुराना हो, तो `pod repo update` चलाएँ, फिर `pod install` दोबारा।
- SPM के लिए: पक्का करें कि Xcode की पैकेज सूची का लोकल फ़ाइल रेफ़रेंस सही `strata-storage` फ़ोल्डर की ओर है। `yarn build` दोबारा चलने के बाद SPM का कैश **File > Packages > Reset Package Caches** से रीसेट करना पड़ सकता है।

### Android: `secure` के लिए `isAvailable()` `false` लौटाता है {#android-isavailable-returns-false-for-secure}

Strata Storage 5.x को API 26 या नया चाहिए। अपने ऐप का मिला हुआ (merged) minimum SDK देखें और API 26+ वाली एम्युलेटर इमेज इस्तेमाल करें।

आपका ऐप अब भी API 37 से नीचे कंपाइल होता हो, तो उसका Android कॉन्फ़िगरेशन अपडेट करें और फिर सिंक करें:

```groovy
// android/app/build.gradle
android {
    compileSdkVersion 37
    defaultConfig {
        minSdkVersion 26
    }
}
```

### Android: "इस डिवाइस पर नहीं है" वाली की पर `StorageReadError` {#android-storagereaderror-for-a-key-that-is-not-on-this-device}

ऐप का डेटा बैकअप से लौटा है, और जिस कुंजी से वह एन्क्रिप्ट हुआ था, Android उसका बैकअप कभी नहीं लेता। वे वैल्यू फिर नहीं पढ़ी जा सकतीं। secure स्टोर साफ़ करें और यूज़र से एक बार फिर साइन इन कराएँ:

```typescript
await storage.clear({ storage: 'secure' });
```

### SQLite के कई स्टोर: दोनों एक ही वैल्यू लौटाते हैं {#sqlite-multi-store-both-stores-return-the-same-value}

नेटिव `get`/`set`/`clear`/`keys` को `database` और `table` JS के options ऑब्जेक्ट से मिलते हैं। दोनों स्टोर अब भी टकराते हों, तो नेटिव कोड में Capacitor कॉल के सीधे options लॉग करके देखें कि पैरामीटर पहुँच रहे हैं। Android पर Java में यह `call.getString("database")` है; iOS पर Swift में `call.getString("database")`। `nil` आने का मतलब है कि JS अडैप्टर पैरामीटर नहीं भेज रहा।

### Filesystem: `isAvailable()` `false` लौटाता है {#filesystem-isavailable-returns-false}

`FilesystemAdapter.isAvailable()` प्लगइन के ज़रिए `StrataStorage.isAvailable({ storage: 'filesystem' })` कॉल करता है। नेटिव कोड में `'filesystem'` का मामला अलग से होना चाहिए और उसे `{ available: true }` लौटाना चाहिए। `filesystem` की शाखा न हो, तो कॉल एरर पर पहुँचती है या `false` लौटाती है। पक्का करें कि नेटिव कोड की चुनाव वाली सूची में चारों स्टोरेज टाइप हैं।

### Xcode: रनटाइम पर `StrataStoragePlugin` क्लास नहीं मिलती {#xcode-stratastorageplugin-class-not-found-at-runtime}

derived data साफ़ करें: Xcode में **Product > Clean Build Folder** (⇧⌘K) पर जाएँ, `~/Library/Developer/Xcode/DerivedData` मिटाएँ, फिर दोबारा बिल्ड करें। क्लास फिर भी न मिले, तो देखें कि `StrataStoragePlugin.swift` टारगेट के **Compile Sources** चरण में शामिल है।

