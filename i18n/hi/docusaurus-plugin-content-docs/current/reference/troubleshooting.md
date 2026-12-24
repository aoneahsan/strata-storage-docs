---
title: "Strata Storage की समस्याएँ सुलझाना"
topics: [troubleshooting, capacitor]
description: "Strata Storage की समस्याएँ ठीक करें: इंस्टॉलेशन और peer की चेतावनियाँ, रनटाइम एरर, ब्राउज़र, iOS और Android, धीमी कॉल, खोया डेटा और TypeScript के एरर।"
---

# समस्या सुलझाना

Strata Storage इस्तेमाल करते समय आने वाली आम समस्याएँ और उनके हल।

## इस पेज पर {#table-of-contents}

- [इंस्टॉलेशन की समस्याएँ](#installation-issues)
- [रनटाइम एरर](#runtime-errors)
- [प्लैटफ़ॉर्म की समस्याएँ](#platform-specific-issues)
- [परफ़ॉर्मेंस की समस्याएँ](#performance-issues)
- [डेटा टिकने की समस्याएँ](#data-persistence-issues)
- [TypeScript की समस्याएँ](#typescript-issues)

## इंस्टॉलेशन की समस्याएँ {#installation-issues}

### पैकेज नहीं मिला {#package-not-found}

**समस्या**: `npm install strata-storage` "पैकेज नहीं मिला" वाले एरर से विफल होता है।

**हल**:
```bash
# Clear npm cache
npm cache clean --force

# Try installing again
npm install strata-storage

# Or use specific version
npm install strata-storage@latest
```

### Peer dependency की चेतावनियाँ {#peer-dependency-warnings}

**समस्या**: peer dependency न होने की चेतावनियाँ आती हैं।

**हल**: peer dependency वैकल्पिक हैं। सिर्फ़ वही इंस्टॉल करें जो चाहिए:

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

### इंस्टॉल करते समय बिल्ड के एरर {#build-errors-during-installation}

**समस्या**: iOS/Android पर नेटिव मॉड्यूल का बिल्ड विफल होता है।

**हल**:
```bash
# iOS: Update CocoaPods
cd ios && pod update && cd ..

# Android: Clean gradle cache
cd android && ./gradlew clean && cd ..

# Sync Capacitor
npx cap sync
```

## रनटाइम एरर {#runtime-errors}

### "Storage not initialized" {#storage-not-initialized}

**समस्या**: ख़ुद बनाए `Strata` इंस्टेंस में कोई अडैप्टर रजिस्टर नहीं है, या माँगा गया अडैप्टर उपलब्ध नहीं है।

**हल**: मानक वेब अडैप्टर के लिए `defineStorage()` इस्तेमाल करें। वह ज़रूरत पड़ने पर ख़ुद शुरू होता है:

```typescript
import { defineStorage } from 'strata-storage';
const storage = defineStorage();

await storage.set('key', 'value');
```

### कंसोल में "Failed to get key … is not valid JSON" {#failed-to-get-key--is-not-valid-json-in-the-console}

**क्या दिखता है।** हर पेज लोड पर इनमें से एक या ज़्यादा:

```
[strata-storage] Failed to get key _cltk from sessionStorage: SyntaxError: Unexpected token 's', "ts3hsf" is not valid JSON
[strata-storage] Failed to get key logger-level from localStorage: SyntaxError: Unexpected token 'w', "warn" is not valid JSON
```

**2.9.0 में ठीक हो चुका है, अपग्रेड करें।** `yarn up strata-storage` (या `npm i strata-storage@latest`)। न कोड बदलना है, न माइग्रेशन करना है: आपकी कीज़ ठीक वहीं रहती हैं जहाँ हैं।

**क्या हो रहा था।** `localStorage` और `sessionStorage` ऑरिजिन की बाक़ी सभी स्क्रिप्ट के साथ साझा होते हैं, और 3.0.0 से पहले वेब अडैप्टर की कीज़ का प्रीफ़िक्स ख़ाली था। इसलिए अडैप्टर की नाम वाली जाँच ऑरिजिन की हर की से मेल खाती थी, बाहरी कीज़ से भी। फिर वह हर एक को JSON की तरह पार्स करता था और विफलता `error` स्तर पर बताता था। `_cltk` Microsoft Clarity की सेशन की है; वजह आम तौर पर एनालिटिक्स का टैग होता है, आपका कोड नहीं। जिन ऐप का लॉगर Sentry तक जाता था, उन्हें हर सफ़ाई पर हर बाहरी की के लिए एक रिपोर्ट मिलती थी।

इसके दो और नतीजे थे, जो उसी सुधार से ख़त्म हुए: `keys()` ऐसी कीज़ लौटाता था जो लाइब्रेरी ने कभी नहीं लिखीं, और TTL की सफ़ाई ऐसी बाहरी की **मिटा** सकती थी जिसके JSON में संयोग से बीता हुआ `expires` हो।

**2.9.0 के बाद** अडैप्टर की को अपनी तभी मानता है जब स्टोर की हुई वैल्यू `StorageValue` रैपर हो। बाहरी कीज़ चुपचाप छोड़ दी जाती हैं: जो वैल्यू हमारी नहीं, वह इस बात का सबूत है कि की किसी और की है, एरर नहीं। क्या छोड़ा जा रहा है, यह देखने के लिए:

```typescript
import { setLogLevel } from 'strata-storage';
setLogLevel('debug');
// [strata-storage] sessionStorage: skipping key "_cltk" — value is not readable as
// sessionStorage data (not written by this adapter).
```

**अभी अपग्रेड नहीं हो सकता**, तो लॉग का स्तर इतना ऊँचा करें कि `error` आउटपुट दब जाए (`setLogLevel('silent')`; ध्यान रहे कि इससे असली एरर भी दबते हैं), या `Strata` सीधे बनाएँ और सिर्फ़ वही अडैप्टर रजिस्टर करें जो काम में आते हैं। 2.9.0 पर इनमें से कुछ नहीं चाहिए।

### "Operation 'subscribe' is not supported by indexedDB adapter" {#operation-subscribe-is-not-supported-by-indexeddb-adapter}

**क्या दिखता है।** बिना विकल्प वाला `storage.subscribe(cb)` एरर देता है, और अक्सर ऐप भी शुरू नहीं हो पाता:

```
NotSupportedError: Operation 'subscribe' is not supported by indexedDB adapter
```

**2.9.0 में ठीक हो चुका है, अपग्रेड करें।** बिना दायरे वाला रूप रजिस्टर किए हर अडैप्टर पर जाता था, और `indexedDB`, `cookies` और `cache` बदलाव के इवेंट नहीं भेज सकते। इसलिए डॉक्स में लिखा "हर अडैप्टर को सुनो" वाला रूप हर डिफ़ॉल्ट इंस्टेंस पर विफल होता था। जिन स्टोर पर नज़र नहीं रखी जा सकती, वे अब छोड़ दिए जाते हैं, और सुनने वाला कोड उनसे जुड़ता है जो इवेंट भेज सकते हैं।

**2.9.0 से पहले का उपाय** (अब भी सही है, और एक ही स्टोर से मतलब हो तो ज़्यादा सटीक भी):

```typescript
storage.subscribe(cb, { storage: 'localStorage' });
```

### QuotaExceededError {#quotaexceedederror}

**समस्या**: ब्राउज़र के स्टोरेज का कोटा भर गया है।

**हल**: `localStorage` और `sessionStorage` में हर ऑरिजिन के लिए क़रीब 5 MB समाता है। बड़ी वैल्यू IndexedDB में रखें, और दोबारा कोशिश करने से पहले समय-सीमा पार कर चुकी चीज़ें हटाएँ:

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

**समस्या**: एन्क्रिप्शन/डिक्रिप्शन विफल होता है।

**हल**:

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

**समस्या**: माँगा गया स्टोरेज अडैप्टर उपलब्ध नहीं है।

**हल**:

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

## प्लैटफ़ॉर्म की समस्याएँ {#platform-specific-issues}

### वेब ब्राउज़र की समस्याएँ {#web-browser-issues}

#### प्राइवेट/इनकॉग्निटो मोड {#privateincognito-mode}

**समस्या**: प्राइवेट ब्राउज़िंग मोड में स्टोरेज नहीं चलता।

**हल**: फ़ॉलबैक के लिए memory अडैप्टर रखें:

```typescript
const storage = defineStorage({
  defaultStorages: ['localStorage', 'indexedDB', 'memory']
});
```

#### Safari में localStorage बंद है {#safari-localstorage-disabled}

**समस्या**: Safari की प्राइवेसी सेटिंग में localStorage बंद है।

**हल**: अपने आप फ़ॉलबैक पहले से मौजूद है, या उसे ख़ुद कॉन्फ़िगर करें:

```typescript
const storage = defineStorage({
  defaultStorages: ['indexedDB', 'memory'] // Skip localStorage
});
```

#### अलग-अलग ऑरिजिन की समस्याएँ {#cross-origin-issues}

**समस्या**: दूसरे ऑरिजिन से स्टोरेज तक पहुँचा नहीं जा सकता।

**हल**: ब्राउज़र हर ऑरिजिन का स्टोरेज अलग रखता है। वैल्यू `postMessage` से भेजें, जिस ऑरिजिन को भेज रहे हैं उसका नाम दें, और जो मिले उसका ऑरिजिन जाँचें:

```typescript
// In the iframe
window.parent.postMessage({ theme: 'dark' }, 'https://app.example.com');

// In the parent
window.addEventListener('message', async (event) => {
  if (event.origin !== 'https://widget.example.com') return;
  await storage.set('theme', event.data.theme);
});
```

### iOS की समस्याएँ {#ios-issues}

#### डिवाइस दोबारा चालू होने के बाद Keychain की रीड विफल {#keychain-read-fails-after-a-restart}

**समस्या**: iOS पर `secure` अडैप्टर `StorageReadError` देता है।

**हल**: डिवाइस दोबारा चालू होने के बाद जब तक एक बार अनलॉक न हो, Keychain की चीज़ें पढ़ी नहीं जा सकतीं। आपका ऐप बैकग्राउंड में चलता हो, तो उसके सामने आने पर दोबारा कोशिश करें। इस एरर को "कुछ स्टोर नहीं है" न मानें। Strata Face ID की अनुमति नहीं माँगता, इसलिए `Info.plist` में उसके लिए कुछ नहीं जोड़ना।

#### ऐप अपडेट के बाद डेटा खो गया {#data-lost-after-app-update}

**समस्या**: ऐप अपडेट करने के बाद डेटा ग़ायब हो जाता है।

**हल**: WebView के अपने स्टोरेज में रखी वैल्यू सिस्टम साफ़ कर सकता है। नेटिव ऐप में जो चीज़ टिकनी ज़रूरी है, उसे नेटिव अडैप्टर में रखें:

```typescript
await storage.set('key', 'value', { storage: 'preferences' });
```

#### SQLite डेटाबेस नहीं खुलता {#sqlite-database-cant-be-opened}

**समस्या**: SQLite डेटाबेस बनाया या खोला नहीं जा सकता।

**हल**: Strata डेटाबेस ऐप के documents फ़ोल्डर में बनाता है, इसलिए कोई पाथ नहीं देना होता। `npx cap sync` चलाएँ, ऐप फिर से बिल्ड करें और एरर में आया नेटिव संदेश पढ़ें।

### Android की समस्याएँ {#android-issues}

#### SharedPreferences का एन्क्रिप्शन विफल {#sharedpreferences-encryption-fails}

**समस्या**: `secure` अडैप्टर एरर देता है।

**हल**: Strata Storage 5.x को Android API 26 या नया चाहिए। जिस डिवाइस पर ऐप इंस्टॉल है उसका Android वर्शन और मिला हुआ (merged) `minSdk` देखें, फिर secure अडैप्टर का नेटिव एरर जाँचें। संवेदनशील डेटा को बिना एन्क्रिप्शन वाले अडैप्टर से दोबारा लिखने की कोशिश न करें।

`StorageReadError` में लिखा हो कि डेटा ऐसी कुंजी से एन्क्रिप्ट हुआ था जो "इस डिवाइस पर नहीं है", तो इसका मतलब है कि ऐप का डेटा बैकअप से लौटा है; Android कुंजी का बैकअप कभी नहीं लेता। `await storage.clear({ storage: 'secure' })` कॉल करें, फिर यूज़र से दोबारा साइन इन कराएँ।

#### SQLite डेटाबेस लॉक है {#sqlite-database-locked}

**समस्या**: डेटाबेस लॉक होने का एरर।

**हल**: एक इंस्टेंस बनाएँ और जहाँ भी ज़रूरत हो, उसे इंपोर्ट करें:

```typescript
// storage.ts
export const storage = defineStorage();
```

## परफ़ॉर्मेंस की समस्याएँ {#performance-issues}

### लिखना धीमा है {#slow-writes}

**समस्या**: डेटा लिखने में समय लगता है।

**हल**: जो लिखाइयाँ एक-दूसरे पर निर्भर नहीं, उन्हें साथ शुरू करें, और छोटी वैल्यू के लिए कम्प्रेशन बंद रखें:

```typescript
await Promise.all([
  storage.set('key1', 'value1'),
  storage.set('key2', 'value2'),
  storage.set('key3', 'value3')
]);

await storage.set('small', 'value', { compress: false });
```

### पढ़ना धीमा है {#slow-reads}

**समस्या**: डेटा पढ़ने में समय लगता है।

**हल**: जो कीज़ एक-दूसरे पर निर्भर नहीं, उन्हें साथ पढ़ें, और बार-बार पढ़ी जाने वाली वैल्यू अपने ऐप की स्थिति में रखें। क्वेरी स्टोर का हर रिकॉर्ड पढ़ती है, इसलिए की पता हो, तो `get()` इस्तेमाल करें:

```typescript
const values = await Promise.all(
  ['key1', 'key2', 'key3'].map((key) => storage.get(key))
);
```

### मेमोरी ज़्यादा लगती है {#high-memory-usage}

**समस्या**: ऐप बहुत ज़्यादा मेमोरी लेता है।

**हल**: memory अडैप्टर को बाइट में सीमा दें, और बड़ी वैल्यू IndexedDB या SQLite में रखें:

```typescript
const storage = defineStorage({
  adapters: { memory: { maxSize: 5 * 1024 * 1024 } }
});

await storage.set('large', bigData, { storage: 'indexedDB' });
```

## डेटा टिकने की समस्याएँ {#data-persistence-issues}

### डेटा टिकता नहीं {#data-not-persisting}

**समस्या**: पेज रीलोड करने पर डेटा ग़ायब हो जाता है।

**हल**:

```typescript
// Don't use sessionStorage or memory for persistent data
await storage.set('key', 'value', {
  storage: 'localStorage' // Persists across sessions
});

// Or use default (picks best persistent storage)
await storage.set('key', 'value');
```

### ब्राउज़र अपडेट के बाद डेटा खो गया {#data-lost-after-browser-update}

**समस्या**: ब्राउज़र के अपडेट से स्टोरेज साफ़ हो जाता है।

**हल**: डेटा एक से ज़्यादा जगह रखें:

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

### TTL पूरा होने पर भी डेटा नहीं हटता {#ttl-not-expiring-data}

**समस्या**: TTL के बाद डेटा अपने आप नहीं हटता।

**हल**: पक्का करें कि TTL की सफ़ाई चालू है:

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

## TypeScript की समस्याएँ {#typescript-issues}

### टाइप के एरर {#type-errors}

**समस्या**: TypeScript में टाइप के एरर आते हैं।

**हल**:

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

### टाइप की परिभाषाएँ नहीं मिलतीं {#missing-type-definitions}

**समस्या**: इंपोर्ट के एरर आते हैं या टाइप नहीं मिलते।

**हल**:

```typescript
// Ensure types are imported correctly
import { defineStorage, type StrataConfig } from 'strata-storage';

// Or use namespace imports
import * as StrataStorage from 'strata-storage';
const storage = StrataStorage.defineStorage();
```

### फ़्रेमवर्क वाले हिस्सों के टाइप {#framework-integration-types}

**समस्या**: React/Vue/Angular में टाइप के एरर आते हैं।

**हल**:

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

## समस्या अब भी है? {#still-having-issues}

ऊपर के उपायों से काम न बने, तो:

1. **आम सवाल देखें**: [अक्सर पूछे जाने वाले सवाल](./faq.md)
2. **डॉक्स देखें**: [डॉक्स](https://stratastorage-docs.aoneahsan.com)
3. **डीबग मोड चालू करें**:
   ```typescript
   const storage = defineStorage({
     debug: { enabled: true, verbosity: 'verbose' }
   });
   ```
4. **हमसे संपर्क करें**: [समस्या बताएँ](https://stratastorage.aoneahsan.com/contact)

समस्या बताते समय कृपया ये बातें लिखें:
- Strata Storage का वर्शन
- प्लैटफ़ॉर्म (वेब/iOS/Android)
- ब्राउज़र/OS का वर्शन
- समस्या दोहराने वाला छोटे से छोटा कोड
- एरर के संदेश और stack trace
- अब तक क्या-क्या आज़माया जा चुका है

## मदद पाएँ {#getting-help}

- **संपर्क / समस्या बताएँ**: [stratastorage.aoneahsan.com/contact](https://stratastorage.aoneahsan.com/contact)
- **डॉक्स**: [stratastorage-docs.aoneahsan.com](https://stratastorage-docs.aoneahsan.com)
- **ईमेल**: aoneahsan@gmail.com
