---
description: "Strata क्लास का रेफ़रेंस: defineStorage(), डिफ़ॉल्ट storage सिंगलटन और new Strata(), फिर हर मेथड के पैरामीटर, लौटाई जाने वाली वैल्यू और सीमाएँ।"
---

# Strata क्लास API

Strata Storage के साथ काम करने की मुख्य क्लास।

## इंस्टेंस बनाना {#creating-an-instance}

काम का स्टोरेज इंस्टेंस तीन तरीक़ों से मिलता है। ज़्यादातर ऐप के लिए `defineStorage()` या `strata-storage/default` में बना-बनाया `storage` ठीक है; दोनों मानक वेब अडैप्टर रजिस्टर करते हैं और पहले इस्तेमाल पर शुरू होते हैं, इसलिए `initialize()` को ख़ुद कॉल करने की ज़रूरत कभी नहीं पड़ती।

### `defineStorage(config?)`: यही सुझाया जाता है {#definestorageconfig--recommended}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage'],
});
```

इस्तेमाल के लिए तैयार `Strata` इंस्टेंस लौटाता है, जिसमें memory, `localStorage`, `sessionStorage`, IndexedDB, cookies और Cache API पहले से रजिस्टर हैं: Zustand जैसी शुरुआत, जो किसी फ़्रेमवर्क से बँधी नहीं है। इसे कहीं भी एक बार बनाएँ और हर जगह इंपोर्ट करें; Provider की ज़रूरत नहीं। यह पहले इस्तेमाल पर शुरू होता है (हर काम अंदर ही तैयार होने का इंतज़ार करता है), इसलिए `get`/`set`/`subscribe` तुरंत कॉल किए जा सकते हैं।

### डिफ़ॉल्ट `storage` सिंगलटन {#default-storage-singleton}

```typescript
import { storage } from 'strata-storage/default';

await storage.set('key', 'value'); // works immediately
```

यह उसी फ़ैक्टरी से बनता है जिससे `defineStorage()`। इसे इंपोर्ट करने पर कोई I/O नहीं होता; शुरुआत पहले इस्तेमाल पर होती है। एक साथ कई कॉल से पहले तैयारी पक्की करनी हो, तो साथ में `ensureInitialized()` एक्सपोर्ट होता है (यह वैकल्पिक है, और बार-बार कॉल करने से कुछ नहीं बदलता)।

### `new Strata(config?)`: ख़ुद बनाना {#new-strataconfig--manual}

```typescript
import { Strata, MemoryAdapter } from 'strata-storage';

const storage = new Strata({ defaultStorages: ['memory'] });
storage.registerAdapter(new MemoryAdapter());
await storage.initialize();
```

कौन-से अडैप्टर रजिस्टर हों, यह पूरी तरह ख़ुद तय करना हो, तो कंस्ट्रक्टर सीधे इस्तेमाल करें। अपने इंस्टेंस पर वही डिफ़ॉल्ट वेब सेट रजिस्टर करने के लिए `registerWebAdapters(strata)` एक्सपोर्ट होता है।

#### पैरामीटर {#parameters}

- `config` (वैकल्पिक): कॉन्फ़िगरेशन ऑब्जेक्ट। [StrataConfig](./types.md#strataconfig) देखें। `2.5.0` में आए रिकवरी के फ़ील्ड (`integrity`, `durableWrites`, `mirror`, `autoBackup`) [रिकवरी और इंटीग्रिटी](../features/recovery.md) में समझाए गए हैं।

## मेथड {#methods}

### initialize() {#initialize}

```typescript
async initialize(): Promise<void>
```

इंस्टेंस को साफ़ तौर पर शुरू करता है। `defineStorage()` और एक्सपोर्ट किया सिंगलटन पहले इस्तेमाल पर शुरू होते हैं; ख़ुद बनाए इंस्टेंस में इस्तेमाल से पहले अडैप्टर रजिस्टर होने चाहिए।

```typescript
import { Strata, registerWebAdapters } from 'strata-storage';

const storage = registerWebAdapters(new Strata());
await storage.initialize();
```

### get() {#get}

```typescript
async get<T = unknown>(key: string, options?: StorageOptions): Promise<T | null>
```

स्टोरेज से वैल्यू लाता है।

#### पैरामीटर {#parameters-1}
- `key`: जो की लानी है
- `options` (वैकल्पिक): स्टोरेज के विकल्प

#### क्या लौटता है {#returns}
स्टोर की हुई वैल्यू, या न मिलने पर `null`

#### उदाहरण {#example}
```typescript
// Simple get
const value = await storage.get('username');

// With type
const user = await storage.get<User>('currentUser');

// With options
const data = await storage.get('data', { 
  storage: 'indexedDB',
  skipDecryption: false 
});
```

### set() {#set}

```typescript
async set<T = unknown>(
  key: string, 
  value: T, 
  options?: StorageOptions
): Promise<void>
```

स्टोरेज में वैल्यू रखता है।

#### पैरामीटर {#parameters-2}
- `key`: जिस की पर रखना है
- `value`: जो वैल्यू रखनी है
- `options` (वैकल्पिक): स्टोरेज के विकल्प

#### उदाहरण {#example-1}
```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('username', 'john_doe');

await storage.set('draft', { status: 'editing' }, {
  storage: 'indexedDB',
  ttl: 3_600_000,
});
```

नेटिव `secure` स्टोरेज के लिए Capacitor अडैप्टर रजिस्टर होने चाहिए। एन्क्रिप्शन और कम्प्रेशन के लिए इंस्टेंस में उनका कॉन्फ़िगरेशन चाहिए; [नेटिव सेटअप](../../guides/platforms/capacitor.md), [एन्क्रिप्शन](../features/encryption.md) और [कम्प्रेशन](../features/compression.md) की गाइड देखें।

### remove() {#remove}

```typescript
async remove(key: string, options?: StorageOptions): Promise<void>
```

स्टोरेज से वैल्यू हटाता है।

#### पैरामीटर {#parameters-3}
- `key`: जो की हटानी है
- `options` (वैकल्पिक): स्टोरेज के विकल्प

#### उदाहरण {#example-2}
```typescript
await storage.remove('tempData');
await storage.remove('draft', { storage: 'indexedDB' });
```

### has() {#has}

```typescript
async has(key: string, options?: StorageOptions): Promise<boolean>
```

देखता है कि की स्टोरेज में है या नहीं।

#### पैरामीटर {#parameters-4}
- `key`: जो की देखनी है
- `options` (वैकल्पिक): स्टोरेज के विकल्प

#### क्या लौटता है {#returns-1}
की हो तो `true`, नहीं तो `false`

#### उदाहरण {#example-3}
```typescript
if (await storage.has('authToken')) {
  // User is authenticated
}
```

### clear() {#clear}

```typescript
async clear(options?: ClearOptions & StorageOptions): Promise<void>
```

स्टोरेज का डेटा साफ़ करता है।

#### पैरामीटर {#parameters-5}
- `options` (वैकल्पिक): साफ़ करने और स्टोरेज के विकल्प

#### उदाहरण {#example-4}
```typescript
// Clear all storage
await storage.clear();

// Clear specific storage
await storage.clear({ storage: 'localStorage' });

// Clear with filters (ClearOptions: storage, namespace, prefix, pattern, tags, olderThan, expiredOnly)
await storage.clear({
  prefix: 'temp_',                  // only keys starting with 'temp_'
  olderThan: Date.now() - 86400000  // and created over 24 hours ago
});
```

### keys() {#keys}

```typescript
async keys(
  pattern?: string | RegExp, 
  options?: StorageOptions
): Promise<string[]>
```

सारी कीज़ लाता है; चाहें तो पैटर्न से छाँटकर।

#### पैरामीटर {#parameters-6}
- `pattern` (वैकल्पिक): कीज़ छाँटने के लिए स्ट्रिंग या RegExp पैटर्न
- `options` (वैकल्पिक): स्टोरेज के विकल्प

#### क्या लौटता है {#returns-2}
मेल खाने वाली कीज़ की सूची

#### उदाहरण {#example-5}
```typescript
// Get all keys
const allKeys = await storage.keys();

// Filter by prefix
const userKeys = await storage.keys('user_');

// Filter by regex
const tempKeys = await storage.keys(/^temp_.*$/);
```

## सिंक्रोनस API {#synchronous-api}

जिस UI कोड को `await` के बिना पढ़ना या लिखना हो, उसके लिए Strata मुख्य कामों के सिंक्रोनस रूप देता है। `2.5.0` में जोड़े गए।

```typescript
getSync<T = unknown>(key: string, options?: StorageOptions): T | null
setSync<T = unknown>(key: string, value: T, options?: StorageOptions): void
removeSync(key: string, options?: StorageOptions): void
hasSync(key: string, options?: StorageOptions): boolean
keysSync(pattern?: string | RegExp, options?: StorageOptions): string[]
clearSync(options?: ClearOptions & StorageOptions): void
```

ये सिर्फ़ सिंक्रोनस अडैप्टर पर चलते हैं: **`memory`, `localStorage`, `sessionStorage`, `cookies` और `url`**। `storage` न दिया जाए, तो `keysSync`/`clearSync` सिंक्रोनस काम कर सकने वाले सभी अडैप्टर पर एक साथ चलते हैं। अडैप्टर रजिस्ट्री से भी ढूँढा जाता है, इसलिए एसिंक्रोनस `initialize()` पूरा होने से पहले भी सिंक्रोनस कॉल चलती हैं।

```typescript
storage.setSync('lastTab', 'inbox');
const tab = storage.getSync<string>('lastTab'); // 'inbox'
storage.setSync('filters', { status: 'open' }, { storage: 'localStorage', ttl: 60_000 });
storage.keysSync();      // string[] across memory/localStorage/sessionStorage/cookies/url
storage.clearSync();
```

### शर्तें {#constraints}

- सिर्फ़ एसिंक्रोनस अडैप्टर (`indexedDB`, `cache`, `sqlite`, `filesystem`, `secure`, `preferences`) चुनने पर `StorageError` आता है; उसकी जगह एसिंक्रोनस API इस्तेमाल करें।
- `{ encrypt: true }` या `{ compress: true }` के साथ `setSync` एरर देता है: एन्क्रिप्शन और कम्प्रेशन अपने स्वभाव से एसिंक्रोनस हैं। `await storage.set(...)` इस्तेमाल करें।
- एन्क्रिप्ट या कम्प्रेस करके रखी वैल्यू पर `getSync` एरर देता है। उसे `await storage.get(...)` से पढ़ें।
- सिंक्रोनस API में TTL, टैग और मेटाडेटा चलते हैं।

### importRawSync() {#importrawsync}

किसी और की लिखी एक `localStorage` / `sessionStorage` एंट्री को, जिसे उसकी ठीक असली की से बताया गया हो, Strata की एक की में ले लेता है और मूल एंट्री मिटा देता है। यह उस डेटा को माइग्रेट करने का रास्ता है जो इस लाइब्रेरी ने नहीं लिखा (सीधा `localStorage.setItem`, Strata से पहले का zustand स्टोर); पुरानी कीज़ का अपने आप होने वाला माइग्रेशन ऐसे डेटा को जान-बूझकर नहीं लेता। `3.1.0` में जोड़ा गया।

```typescript
importRawSync(rawKey: string, key: string, options?: StorageOptions): string | null
```

```typescript
// Before: the app wrote localStorage.setItem('app-theme', 'dark') itself.
storage.importRawSync('app-theme', 'app-theme', { storage: 'localStorage' }); // 'dark'
storage.getSync<string>('app-theme', { storage: 'localStorage' });            // 'dark'
```

- असली स्ट्रिंग जैसी है वैसी ही रहती है (पार्स नहीं होती)।
- यह ली गई स्ट्रिंग लौटाता है, या `null`, जब लेने को कुछ न हो या `key` पर पहले से वैल्यू हो। `key` पर मौजूद वैल्यू ही रहती है, और कुछ नहीं हिलता।
- सिर्फ़ `localStorage` और `sessionStorage` से इंपोर्ट हो सकता है। कोई और अडैप्टर `StorageError` देता है।
- मूल एंट्री तभी हटती है जब नई जगह लिखना सफल हो जाए। `3.1.1` से, जब `keyPrefix: false` की वजह से दोनों की असली की एक ही हो, तो नया लिखा रैपर बना रहता है (ISSUE-14)।

### size() {#size}

```typescript
async size(detailed?: boolean): Promise<SizeInfo>
```

स्टोरेज के आकार की जानकारी लाता है।

#### पैरामीटर {#parameters-7}
- `detailed` (वैकल्पिक): पूरा ब्योरा शामिल करें

#### क्या लौटता है {#returns-3}
आकार की जानकारी वाला ऑब्जेक्ट

#### उदाहरण {#example-6}
```typescript
const size = await storage.size();
console.log(`Total: ${size.total} bytes, Items: ${size.count}`);

const detailed = await storage.size(true);
console.log('By storage:', detailed.byStorage);
```

### query() {#query}

```typescript
async query<T = unknown>(
  condition: QueryCondition,
  options?: StorageOptions & QueryOptions
): Promise<Array<{ key: string; value: T }>>
```

उन्नत शर्तों से स्टोरेज में क्वेरी करता है। शर्तें **सिर्फ़ फ़ील्ड के नाम** से **डीकोड की हुई वैल्यू** पर मिलाई जाती हैं (जैसे `{ age: { $gte: 18 } }`); रैपर के फ़ील्ड, जैसे `key`, `tags`, `created` और `expires`, पर क्वेरी **नहीं** हो सकती। पूरा तरीक़ा और ऑपरेटर (`$eq $ne $gt $gte $lt $lte $in $nin $regex $exists $type $and $or $not`) [क्वेरी API](../features/query.md) में हैं।

#### पैरामीटर {#parameters-8}
- `condition`: स्टोर की हुई वैल्यू से मिलाई जाने वाली शर्तें
- `options` (वैकल्पिक): स्टोरेज के विकल्प और क्वेरी के विकल्प (`sort`, `skip`, `limit`, `select`)

#### क्या लौटता है {#returns-4}
मेल खाने वाली की/वैल्यू जोड़ियों की सूची

#### उदाहरण {#example-7}
```typescript
// Query by a value field
const admins = await storage.query({
  role: 'admin'
});

// Range query on a value field
const adults = await storage.query({
  age: { $gte: 18 }
});

// Complex query — bare value fields + logical operators
const results = await storage.query({
  $and: [
    { status: 'active' },
    { score: { $gte: 10 } }
  ]
});
```

### subscribe() {#subscribe}

```typescript
subscribe(
  callback: SubscriptionCallback,
  options?: StorageOptions
): UnsubscribeFunction
```

स्टोरेज में होने वाले बदलाव सब्सक्राइब करता है।

#### पैरामीटर {#parameters-9}
- `callback`: स्टोरेज बदलने पर चलने वाला फ़ंक्शन
- `options` (वैकल्पिक): स्टोरेज के विकल्प

#### क्या लौटता है {#returns-5}
सब्सक्रिप्शन बंद करने का फ़ंक्शन

#### उदाहरण {#example-8}
```typescript
const unsubscribe = storage.subscribe((change) => {
  console.log(`Key ${change.key} changed`);
  console.log('Old value:', change.oldValue);
  console.log('New value:', change.newValue);
});

// Later...
unsubscribe();
```

#### असल में कौन-से स्टोरेज ख़बर देते हैं {#which-backends-actually-deliver}

`options` न देने पर यह उन सभी रजिस्टर अडैप्टर से जुड़ता है **जो बदलाव के इवेंट भेज सकते हैं**: `memory`, `localStorage`, `sessionStorage` और `url`। `indexedDB`, `cookies` और `cache` में बदलाव की कोई अपनी सूचना नहीं होती, इसलिए वे छोड़ दिए जाते हैं; यानी बिना दायरे वाला सब्सक्रिप्शन रजिस्टर हुए स्टोरेज से कम को सुनता है। यही सोचा हुआ नतीजा है: जो बोल सकता है, उस सबको सुनना।

जिस स्टोरेज पर नज़र नहीं रखी जा सकती, उसका नाम देने पर चेतावनी लॉग होती है, क्योंकि कभी न चलने वाला सब्सक्रिप्शन शायद ही आपका इरादा हो:

```typescript
storage.subscribe(cb, { storage: 'indexedDB' });
// [strata-storage] subscribe: storage "indexedDB" does not support change events,
// so this subscription will never fire.
```

:::note 2.9.0 से पहले
बिना दायरे वाला रूप `NotSupportedError: Operation 'subscribe' is not supported by indexedDB adapter` **एरर देता था**, क्योंकि जिन स्टोरेज को सब्सक्राइब नहीं किया जा सकता वे छोड़े नहीं जाते थे, और `indexedDB` हर डिफ़ॉल्ट इंस्टेंस पर रजिस्टर होता है। एरर उस कोड से बाहर निकल जाता था जिसने सब्सक्रिप्शन बनाया था, इसलिए अक्सर ऐप का शुरू होना ही रुक जाता था। तब का उपाय था दायरे को `{ storage: 'localStorage' }` तक रखना; वह अब भी चलता है, और एक ही स्टोरेज से मतलब हो तो ज़्यादा सटीक है।
:::

### export() {#export}

```typescript
async export(options?: ExportOptions): Promise<string>
```

स्टोरेज का डेटा एक्सपोर्ट करता है।

#### पैरामीटर {#parameters-10}
- `options` (वैकल्पिक): एक्सपोर्ट के विकल्प

#### क्या लौटता है {#returns-6}
स्ट्रिंग के रूप में एक्सपोर्ट किया डेटा

#### उदाहरण {#example-9}
```typescript
// Export all data
const backup = await storage.export();

// Export specific keys
const userData = await storage.export({
  keys: ['user', 'preferences', 'settings'],
  format: 'json',
  pretty: true
});
```

### import() {#import}

```typescript
async import(data: string, options?: ImportOptions): Promise<void>
```

स्टोरेज का डेटा इंपोर्ट करता है।

#### पैरामीटर {#parameters-11}
- `data`: जो डेटा इंपोर्ट करना है
- `options` (वैकल्पिक): इंपोर्ट के विकल्प

#### उदाहरण {#example-10}
```typescript
// Import with overwrite
await storage.import(backupData, {
  format: 'json',
  overwrite: true
});

// Import with merge
await storage.import(partialData, {
  merge: 'shallow'
});
```

### snapshot() {#snapshot}

```typescript
async snapshot(options?: ExportOptions): Promise<string>
```

सारे स्टोर किए डेटा का ऐसा बैकअप बनाता है जिसे कहीं भी ले जाया जा सके और जिसकी इंटीग्रिटी जाँची जा सके। `2.5.0` में जोड़ा गया। लौटी हुई स्ट्रिंग में एक मैनिफ़ेस्ट होता है (वर्शन, टाइमस्टैंप, FNV-1a चेकसम और मेटाडेटा समेत पूरा एक्सपोर्ट), ताकि [`restore()`](#restore) ख़राब बैकअप पकड़ सके। तय समय पर स्नैपशॉट के लिए साथ में `config.autoBackup` रखें।

#### क्या लौटता है {#returns-7}
JSON स्ट्रिंग, जिसमें चेकसम वाला मैनिफ़ेस्ट और डेटा होता है।

#### उदाहरण {#example-11}
```typescript
const backup = await storage.snapshot();
// Persist `backup` to a file, server, or another storage type.
```

### restore() {#restore}

```typescript
async restore(snapshot: string, options?: ImportOptions): Promise<void>
```

[`snapshot()`](#snapshot) की स्ट्रिंग से डेटा वापस लाता है। `2.5.0` में जोड़ा गया। मैनिफ़ेस्ट का चेकसम जाँचता है और बैकअप ख़राब हो तो `IntegrityError` देता है। सादा एक्सपोर्ट (बिना मैनिफ़ेस्ट) भी चलता है और सीधे इंपोर्ट होता है। स्नैपशॉट का डेटा पूरे वैल्यू रैपर के साथ वापस लिखा जाता है, इसलिए TTL, टैग, एन्क्रिप्शन के फ़्लैग और चेकसम बने रहते हैं।

#### पैरामीटर {#parameters-12}
- `snapshot`: `snapshot()` की बनाई स्ट्रिंग (या `export()` की सीधी स्ट्रिंग)
- `options` (वैकल्पिक): इंपोर्ट के विकल्प

#### उदाहरण {#example-12}
```typescript
try {
  await storage.restore(backup);
} catch (error) {
  if (error instanceof IntegrityError) {
    // The backup is corrupted — checksum mismatch.
  }
}
```

रिकवरी के सारे टूल (इंटीग्रिटी, पक्की लिखाई, मिरर, अपने आप बैकअप) [रिकवरी और इंटीग्रिटी](../features/recovery.md) में देखें।

### getTTL() {#getttl}

```typescript
async getTTL(key: string, options?: StorageOptions): Promise<number | null>
```

किसी की की बची हुई समय-सीमा लाता है।

#### पैरामीटर {#parameters-13}
- `key`: जो की देखनी है
- `options` (वैकल्पिक): स्टोरेज के विकल्प

#### क्या लौटता है {#returns-8}
ख़त्म होने तक के मिलीसेकंड, या TTL न हो तो `null`

#### उदाहरण {#example-13}
```typescript
const ttl = await storage.getTTL('sessionToken');
if (ttl && ttl < 60000) {
  // Token expires in less than 1 minute
  await refreshToken();
}
```

### extendTTL() {#extendttl}

```typescript
async extendTTL(
  key: string,
  extension: number,
  options?: StorageOptions
): Promise<void>
```

किसी की का TTL बढ़ाता है।

#### पैरामीटर {#parameters-14}
- `key`: जिस की का समय बढ़ाना है
- `extension`: मौजूदा TTL में जोड़े जाने वाले मिलीसेकंड
- `options` (वैकल्पिक): स्टोरेज के विकल्प

#### उदाहरण {#example-14}
```typescript
// Extend by 1 hour
await storage.extendTTL('session', 3600000);
```

### persist() {#persist}

```typescript
async persist(key: string, options?: StorageOptions): Promise<void>
```

की को स्थायी बनाता है (TTL हटाता है)।

#### पैरामीटर {#parameters-15}
- `key`: जिस की को स्थायी बनाना है
- `options` (वैकल्पिक): स्टोरेज के विकल्प

#### उदाहरण {#example-15}
```typescript
await storage.persist('importantData');
```

### getExpiring() {#getexpiring}

```typescript
async getExpiring(
  timeWindow: number,
  options?: StorageOptions
): Promise<Array<{ key: string; expiresIn: number }>>
```

वे चीज़ें लाता है जिनकी समय-सीमा दिए गए समय के अंदर ख़त्म होगी।

#### पैरामीटर {#parameters-16}
- `timeWindow`: कितने मिलीसेकंड आगे तक देखना है
- `options` (वैकल्पिक): स्टोरेज के विकल्प

#### क्या लौटता है {#returns-9}
जल्द ख़त्म होने वाली चीज़ों की सूची

#### उदाहरण {#example-16}
```typescript
// Get items expiring in next hour
const expiring = await storage.getExpiring(3600000);
for (const item of expiring) {
  console.log(`${item.key} expires in ${item.expiresIn}ms`);
}
```

### cleanupExpired() {#cleanupexpired}

```typescript
async cleanupExpired(options?: StorageOptions): Promise<number>
```

समय-सीमा पार कर चुकी चीज़ों की सफ़ाई ख़ुद चलाता है।

#### पैरामीटर {#parameters-17}
- `options` (वैकल्पिक): स्टोरेज के विकल्प

#### क्या लौटता है {#returns-10}
कितनी चीज़ें हटीं

#### उदाहरण {#example-17}
```typescript
const removed = await storage.cleanupExpired();
console.log(`Cleaned up ${removed} expired items`);
```

### generatePassword() {#generatepassword}

```typescript
generatePassword(length?: number): string
```

सुरक्षित, रैंडम पासवर्ड बनाता है।

#### पैरामीटर {#parameters-18}
- `length` (वैकल्पिक): पासवर्ड की लंबाई (डिफ़ॉल्ट: 32)

#### क्या लौटता है {#returns-11}
बना हुआ पासवर्ड

#### उदाहरण {#example-18}
```typescript
const password = storage.generatePassword(16);
```

### hash() {#hash}

```typescript
async hash(data: string): Promise<string>
```

SHA-256 से डेटा का हैश बनाता है।

#### पैरामीटर {#parameters-19}
- `data`: जिस डेटा का हैश बनाना है

#### क्या लौटता है {#returns-12}
हेक्स में लिखा हैश

#### उदाहरण {#example-19}
```typescript
const hash = await storage.hash('sensitive-data');
```

### getAvailableStorageTypes() {#getavailablestoragetypes}

```typescript
getAvailableStorageTypes(): StorageType[]
```

उपलब्ध स्टोरेज टाइप की सूची लाता है।

#### क्या लौटता है {#returns-13}
उपलब्ध स्टोरेज टाइप के नामों की सूची

#### उदाहरण {#example-20}
```typescript
const types = storage.getAvailableStorageTypes();
// ['indexedDB', 'localStorage', 'sessionStorage', 'memory']
```

### getCapabilities() {#getcapabilities}

```typescript
getCapabilities(storage?: StorageType): StorageCapabilities | Record<string, StorageCapabilities>
```

स्टोरेज अडैप्टर की क्षमताएँ लाता है।

#### पैरामीटर {#parameters-20}
- `storage` (वैकल्पिक): कोई ख़ास स्टोरेज टाइप

#### क्या लौटता है {#returns-14}
क्षमताओं का ऑब्जेक्ट, या सभी क्षमताओं का मैप

#### उदाहरण {#example-21}
```typescript
// Get specific adapter capabilities
const indexedDBCaps = storage.getCapabilities('indexedDB');

// Get all capabilities
const allCaps = storage.getCapabilities();
```

### close() {#close}

```typescript
async close(): Promise<void>
```

स्टोरेज के सारे कनेक्शन बंद करता है और संसाधन छोड़ देता है।

#### उदाहरण {#example-22}
```typescript
// Clean shutdown
await storage.close();
```

## फ़ैक्टरी फ़ंक्शन {#factory-functions}

ये मॉड्यूल के स्तर के एक्सपोर्ट हैं (क्लास के स्टैटिक मेथड नहीं)।

### defineStorage() {#definestorage}

```typescript
function defineStorage(config?: StrataConfig): Strata
```

ऐसा `Strata` इंस्टेंस बनाता है जिसमें मानक वेब अडैप्टर पहले से रजिस्टर हों। शुरुआत के लिए यही सुझाया जाता है; [इंस्टेंस बनाना](#creating-an-instance) देखें।

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ encryption: { enabled: true, password: '…' } });
```

### registerWebAdapters() {#registerwebadapters}

```typescript
function registerWebAdapters(strata: Strata): Strata
```

memory, `localStorage`, `sessionStorage`, IndexedDB, cookies और Cache API के अडैप्टर मौजूदा इंस्टेंस पर रजिस्टर करता है और वही इंस्टेंस लौटाता है, ताकि आगे की कॉल जोड़ी जा सके। `defineStorage()` अंदर से इसी को इस्तेमाल करता है; ख़ुद कॉन्फ़िगर किए `new Strata(...)` में डिफ़ॉल्ट वेब सेट जोड़ना हो, तो इसे सीधे कॉल करें।

### ensureInitialized() {#ensureinitialized}

```typescript
function ensureInitialized(): Promise<void>
```

`strata-storage/default` से एक्सपोर्ट होता है। डिफ़ॉल्ट `storage` सिंगलटन को शुरू करवाता है और तैयार होने तक रुकता है। यह वैकल्पिक है (हर काम ख़ुद तैयारी का इंतज़ार करता है), और बार-बार कॉल करने से कुछ नहीं बदलता।

## इवेंट {#events}

Strata क्लास सब्सक्रिप्शन के ज़रिए इवेंट भेजती है:

- `set` - वैल्यू सेट होने पर
- `remove` - वैल्यू हटने पर  
- `clear` - स्टोरेज साफ़ होने पर
- `expire` - किसी चीज़ की समय-सीमा ख़त्म होने पर

## एरर संभालना {#error-handling}

सभी एसिंक्रोनस मेथड एरर दे सकते हैं। ब्योरा [एरर क्लास](./errors.md) में देखें।

```typescript
import { StorageError, QuotaExceededError } from 'strata-storage';

try {
  await storage.set('data', largeData);
} catch (error) {
  if (error instanceof QuotaExceededError) {
    // Handle quota exceeded
  } else if (error instanceof StorageError) {
    // Handle other storage errors
  }
}
```

## आगे क्या {#next-steps}

- [स्टोरेज के विकल्प](./types.md#storageoptions) जानें
- [स्टोरेज अडैप्टर](../adapters/README.md) देखें
- [एरर संभालने](./errors.md) के बारे में पढ़ें
