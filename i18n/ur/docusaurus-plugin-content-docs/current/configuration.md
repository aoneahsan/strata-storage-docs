---
sidebar_position: 8
description: "Strata Storage کی کنفیگریشن: پلیٹ فارم، اسٹوریج کی ترتیب، IndexedDB، ویب اسٹوریج، cookies اور SQLite کے الگ الگ آپشنز، ساتھ میں انکرپشن، کمپریشن اور TTL۔"
---

# کنفیگریشن

اپنی ضرورت کے مطابق رویہ بدلنے کے لیے Strata Storage میں کنفیگریشن کے بہت سے آپشنز ہیں۔

## کنفیگریشن کا جائزہ {#configuration-overview}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  // Platform detection (auto-detected by default)
  platform: 'web', // 'web' | 'ios' | 'android' | 'node'
  
  // Default storage types in order of preference
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
  
  // Storage adapter specific configurations
  adapters: {
    indexedDB: {
      dbName: 'MyAppDB',
      version: 1
    },
    localStorage: {
      prefix: 'myapp_'
    },
    cookies: {
      secure: true,
      sameSite: 'strict'
    }
  },
  
  // Encryption settings
  encryption: {
    enabled: false,
    password: 'your-secure-password',
    algorithm: 'AES-GCM',
    keyLength: 256,
    keyDerivation: 'PBKDF2'
  },
  
  // Compression settings
  compression: {
    enabled: false,
    algorithm: 'lz', // the only supported algorithm
    threshold: 1024  // bytes
  },
  
  // Synchronization settings
  sync: {
    enabled: false,
    storages: ['localStorage'],
    conflictResolution: 'latest'
  },
  
  // Time-to-live settings
  ttl: {
    defaultTTL: 3600000, // 1 hour (ms)
    cleanupInterval: 60000, // 1 minute
    autoCleanup: true
  }
});
```

## کنفیگریشن کے آپشنز {#configuration-options}

### Platform {#platform}

Strata پلیٹ فارم خود پہچان لیتا ہے، مگر آپ اسے خود بھی طے کر سکتے ہیں:

```typescript
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  platform: 'ios' // Force iOS behavior
});
await registerCapacitorAdapters(storage);
```

صرف `platform` دینے سے نیٹو اڈاپٹرز رجسٹر نہیں ہوتے۔ یہ کوڈ ڈیوائس پر Capacitor ایپ میں چلائیں۔

**آپشنز:**
- `'web'` - براؤزر کا ماحول
- `'ios'` - iOS نیٹو (Capacitor)
- `'android'` - Android نیٹو (Capacitor)
- `'node'` - Node.js کا ماحول

### ڈیفالٹ اسٹوریجز {#default-storages}

اسٹوریج کی ترجیح کی ترتیب دیں۔ Strata پہلی دستیاب اسٹوریج استعمال کرے گا:

```typescript
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: ['sqlite', 'preferences', 'memory']
});
await registerCapacitorAdapters(storage);
```

ڈیوائس پر `sqlite` یا `preferences` سے پڑھنے یا ان میں لکھنے سے پہلے نیٹو اڈاپٹرز رجسٹر کریں۔

**ویب کے آپشنز:**
- `'memory'` - میموری میں اسٹوریج
- `'localStorage'` - براؤزر کا localStorage
- `'sessionStorage'` - براؤزر کا sessionStorage
- `'indexedDB'` - IndexedDB ڈیٹابیس
- `'cookies'` - ‏HTTP cookies
- `'cache'` - ‏Cache API

**موبائل کے آپشنز:**
- `'preferences'` - نیٹو preferences (UserDefaults/SharedPreferences)
- `'sqlite'` - SQLite ڈیٹابیس
- `'secure'` - Keychain (iOS) / Android Keystore کی انکرپشن
- `'filesystem'` - فائل سسٹم میں اسٹوریج

### اڈاپٹرز کی کنفیگریشن {#adapter-configuration}

#### IndexedDB {#indexeddb}

```typescript
adapters: {
  indexedDB: {
    dbName: 'MyDatabase',    // Database name
    version: 1               // Database version
  }
}
```

#### LocalStorage/SessionStorage {#localstoragesessionstorage}

```typescript
adapters: {
  localStorage: {
    prefix: 'app_'           // Key prefix
  }
}
```

#### Cookies {#cookies}

```typescript
adapters: {
  cookies: {
    secure: true,            // HTTPS only
    sameSite: 'lax'          // 'strict' | 'lax' | 'none'
  }
}
```

#### SQLite (موبائل) {#sqlite-mobile}

```typescript
adapters: {
  sqlite: {
    filename: 'app.db'       // Database file name
  }
}
```

> نیٹو SQLite ہر کال پر `database` / `table` کے آپشنز بھی لیتا ہے (`get`/`set` وغیرہ کو دیے جاتے ہیں)، تاکہ ایک سے زیادہ اصل اسٹورز تک پہنچا جا سکے۔ SQLite اڈاپٹر کا حوالہ دیکھیں۔

### انکرپشن کی کنفیگریشن {#encryption-configuration}

```typescript
encryption: {
  enabled: true,             // Enable/disable encryption
  password: 'secret',        // Encryption password
  algorithm: 'AES-GCM',      // 'AES-GCM' | 'AES-CBC'
  keyLength: 256,            // 128 | 192 | 256
  keyDerivation: 'PBKDF2',   // PBKDF2
  iterations: 600000,        // PBKDF2 iterations (default: 600000, OWASP)
  saltLength: 16             // Salt length in bytes
}
```

### کمپریشن کی کنفیگریشن {#compression-configuration}

```typescript
compression: {
  enabled: true,            // Enable/disable compression
  algorithm: 'lz',          // only the bundled zero-dependency LZ codec is supported
  threshold: 1024           // Min size to compress (bytes)
}
```

### سنک کی کنفیگریشن {#sync-configuration}

```typescript
sync: {
  enabled: true,                // Enable cross-tab sync
  storages: ['localStorage'],   // Storages to sync (cross-tab fallback is localStorage-only)
  conflictResolution: 'latest'  // 'latest' | 'merge' | custom function
}
```

> ٹیبز کے درمیان سنک `BroadcastChannel` دستیاب ہو تو وہی استعمال کرتا ہے، ورنہ `storage` ایونٹس پر آ جاتا ہے۔ براؤزر دوسرے ٹیبز کو `storage` ایونٹ صرف `localStorage` کے لیے بھیجتے ہیں؛ `sessionStorage` ایک ہی ٹیب تک رہتا ہے اور کبھی دوسرے ٹیبز تک نہیں پہنچتا۔

### TTL کی کنفیگریشن {#ttl-configuration}

```typescript
ttl: {
  defaultTTL: 3600000,      // Default TTL in ms (1 hour)
  cleanupInterval: 60000,   // Cleanup sweep interval (ms)
  autoCleanup: true,        // Auto-remove expired items
  batchSize: 100,           // Max items removed per cleanup cycle
  slidingTTL: false,        // Reset TTL on access (instance default)
  onExpire: (keys) => {}    // Callback invoked with expired keys
}
```

## ماحول کے حساب سے کنفیگریشن {#environment-specific-configuration}

### ڈویلپمنٹ {#development}

```typescript
const devConfig = {
  encryption: { enabled: false }, // Disable for debugging
  compression: { enabled: false },
  sync: {
    enabled: true
  }
};
```

### پروڈکشن {#production}

```typescript
const prodConfig = {
  encryption: { 
    enabled: true,
    password: process.env.STORAGE_KEY 
  },
  compression: { 
    enabled: true,
    threshold: 512 // Aggressive compression
  },
  ttl: {
    autoCleanup: true,
    cleanupInterval: 300000 // 5 minutes
  }
};
```

## اسٹوریج کا انتخاب {#storage-selection}

Strata میں نام والی “حکمتِ عملیاں” نہیں ہوتیں۔ اس کے بجائے اپنی مطلوبہ اسٹوریجز `defaultStorages` میں ترجیح کی ترتیب سے لکھیں؛ Strata موجودہ پلیٹ فارم پر دستیاب پہلی اسٹوریج استعمال کرتا ہے:

```typescript
const storage = defineStorage({
  // Try persistent stores first, fall back to memory as a last resort
  defaultStorages: ['indexedDB', 'localStorage', 'memory']
});
```

### `allowInsecureFallback` {#allowinsecurefallback}

`boolean | 'web'`، ڈیفالٹ `false`۔ یہ طے کرتا ہے کہ جس انسٹنس کی فہرست میں `secure` ہو، وہ انکرپٹڈ اسٹور نہ ملنے پر بغیر انکرپشن والا اسٹور استعمال کر سکتا ہے یا نہیں۔ ڈیفالٹ پر ایرر آتا ہے۔ `'web'` متبادل کی اجازت صرف براؤزرز میں دیتا ہے۔

```typescript
defineStorage({
  defaultStorages: ['secure', 'localStorage'],
  allowInsecureFallback: 'web',
});
```

:::danger `defaultStorages` رجسٹر کرنے کی فہرست نہیں ہے
یہ **ڈیفالٹ** اڈاپٹر چننے کی ترجیح ہے، اور کوئی اڈاپٹر قابلِ استعمال نہ ہو تو متبادل کی ترتیب۔ `storage` دیے بغیر `keys()`، `clear()` اور `size()` ہر رجسٹر شدہ اڈاپٹر پر چلتے ہیں؛ `subscribe()` ان رجسٹر شدہ اڈاپٹرز کو سنتا ہے جو تبدیلی کے ایونٹس بھیج سکتے ہیں۔ یہاں صرف ایک اسٹوریج لکھنے سے باقی کا رجسٹر ہونا یا ان کی صفائی ہونا نہیں رکتا۔

کسی اڈاپٹر کو بالکل باہر رکھنا ہو تو یہ صاف لکھیں:

```typescript
const storage = defineStorage({
  defaultStorages: ['localStorage'],
  adapters: { sessionStorage: false, indexedDB: false, cookies: false, cache: false },
});
```

2.9.0 سے `adapters: { <name>: false }` صرف شروع ہونا نہیں، **رجسٹر ہونا** بھی روکتا ہے۔ (2.9.0 سے پہلے یہ صرف شروع ہونا روکتا تھا، یعنی اڈاپٹر پھر بھی رجسٹر ہوتا اور اس کی صفائی بھی ہوتی تھی۔ اسی لیے `defaultStorages` رجسٹر کرنے کی ایسی فہرست لگتا تھا جس پر عمل نہیں ہو رہا۔)
:::

## کی کا سابقہ اور 3.0.0 کی مائیگریشن {#key-prefix}

**3.0.0** سے `localStorage` اور `sessionStorage` کی کیز **`strata:`** کے سابقے کے ساتھ لکھی جاتی ہیں (`DEFAULT_WEB_KEY_PREFIX`، ایکسپورٹ ہوتا ہے)۔ موجودہ ڈیٹا پڑھے جانے پر خود منتقل ہو جاتا ہے۔

```typescript
const storage = defineStorage();                              // keys at `strata:<key>`
const legacy  = defineStorage({ keyPrefix: false });          // pre-3.0, bare keys
const custom  = defineStorage({ keyPrefix: 'myapp:' });       // your own
const noMove  = defineStorage({ migrateLegacyKeys: false });  // don't adopt 2.x entries
```

:::danger اس لائبریری کے باہر کوئی چیز اصل کی پڑھتی ہو تو `keyPrefix: false` رکھیں
صفحہ بننے سے پہلے چلنے والا تھیم کا اسکرپٹ، جو کسی بھی ماڈیول سے پہلے لوڈ ہوتا ہے، یا اپنی سطح خود پڑھنے والا لاگر، کی کو اس کے عین نام سے ڈھونڈتا ہے، اور سابقہ لگنے سے وہ نام بدل جاتا ہے۔ مائیگریشن *ڈیٹا* کو اس لائبریری کے ذریعے قابلِ رسائی رکھتی ہے؛ جس کوڈ میں کی کا نام پکا لکھا ہو، اسے ٹھیک نہیں کر سکتی۔
:::

**مائیگریشن کیسے چلتی ہے۔** `strata:<key>` پر کچھ نہ ملے تو سادہ `<key>` دیکھی جاتی ہے؛ وہاں کی ویلیو ہماری ہو تو وہ سابقے کے نیچے منتقل ہو کر لوٹائی جاتی ہے۔ یہ **ایک ایک کی پر، پڑھتے وقت** ہوتا ہے، سب کیز پر اکٹھا کبھی نہیں، کیونکہ اس سے اوریجن کا ہر بغیر سابقے والا ریپر اپنا لیا جاتا، ان کیز سمیت جو کسی ایسے انسٹنس کی ہوں جس نے سابقہ بند رکھا ہو یا 2.x پر چلنے والی ساتھ کی کسی ایپ کی۔ یہ **ریپر کے بغیر والی چیز کبھی نہیں اپناتا**، اور سابقے والی کی پر پہلے سے موجود ویلیو کو **کبھی نہیں مٹاتا**۔ `keys()` ابھی منتقل نہ ہونے والے اندراج بھی دکھاتا ہے تاکہ فہرست مکمل رہے، مگر فہرست بنانے سے کچھ منتقل نہیں ہوتا۔

ان میں کچھ نہیں بدلا: `cookies` (پہلے سے `strata_`)، `indexedDB` اور `cache` (نام والے اسٹورز)، `memory` (اپنا Map)، `url` (اپنے پیرامیٹرز پر پہلے سے سابقہ لگاتا ہے)۔ `namespace` ایک الگ چیز ہے؛ اصل کی `<keyPrefix><namespace>:<key>` ہوتی ہے۔

## مشترکہ اسٹوریج اور کیز کس کی ہیں {#key-ownership}

`localStorage`، `sessionStorage` اور cookies اوریجن کے ہر دوسرے اسکرپٹ کے ساتھ مشترک ہیں، اور `localStorage` اور `sessionStorage` میں 3.0.0 سے ڈیفالٹ طور پر `strata:` کا سابقہ لگتا ہے۔ **2.9.0 سے اڈاپٹر اپنا ڈیٹا شکل سے پہچانتا ہے**، یعنی کی اس کی اپنی تبھی ہے جب محفوظ ویلیو `StorageValue` ریپر ہو۔ اس لیے `keys()`، TTL کی صفائی اور `clear()` ایسے ڈیٹا کو کبھی نہیں چھوتے جو اس لائبریری نے نہ لکھا ہو۔

اس سے جو نکلتا ہے، وہ جان لینا اچھا ہے:

- اسی جگہ کسی اور کی لکھی ہوئی کی `keys()` کو نظر نہیں آتی، اور یہ **جان بوجھ کر** ہے۔
- جو ویلیو ہم پڑھ نہ سکیں وہ چھوڑ دی جاتی ہے اور ایرر کے بجائے `debug` میں لکھی جاتی ہے: اس کا مطلب ہے کہ کی کسی اور کی ہے، جو مشترکہ جگہ میں عام بات ہے۔
- `setLogLevel('debug')` (ایکسپورٹ ہوتا ہے) چھوڑی گئی ہر کی کا نام اور وجہ بتاتا ہے۔

کیز کو صاف ستھرا رکھنے کے لیے `namespace` یا اڈاپٹر کا اپنا `prefix` رکھنا اب بھی فائدے کا ہے۔ بس اب یہ وہ چیز نہیں رہی جو اس لائبریری کو دوسری ایپس کی کیز سے دور رکھتی ہے۔


## کنفیگریشن کے اپنے طریقے {#custom-configuration-patterns}

### ایک سے زیادہ انسٹنس کی کنفیگریشن {#multi-instance-configuration}

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

// User data storage
const userStorage = defineStorage({
  defaultStorages: ['secure', 'preferences']
});

// Cache storage
const cacheStorage = defineStorage({
  defaultStorages: ['cache', 'indexedDB'],
  ttl: { defaultTTL: 300000 } // 5 minutes
});

// Temporary storage
const tempStorage = defineStorage({
  defaultStorages: ['memory', 'sessionStorage'],
  ttl: { defaultTTL: 60000 } // 1 minute
});

// In a Capacitor app, before using userStorage on a device:
await registerCapacitorAdapters(userStorage);
```

انکرپشن بھی آن کریں تو پاس ورڈ رن ٹائم پر کسی محفوظ ذریعے سے دیں۔

### اختیاری خصوصیات {#optional-features}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 1024
  },
  sync: {
    enabled: typeof BroadcastChannel !== 'undefined'
  }
});
```

انکرپشن آن کرنے پر رن ٹائم میں کسی محفوظ ذریعے سے پاس ورڈ چاہیے؛ [انکرپشن گائیڈ](./guides/features/encryption.md) دیکھیں۔

## جانچ {#validation}

شروع ہوتے وقت `defaultStorages` میں سے پہلا دستیاب، رجسٹر شدہ اڈاپٹر چنا جاتا ہے۔ انسٹنس پر پاس ورڈ دیے بغیر بھی انکرپشن آن ہو سکتی ہے، بشرطیکہ ہر انکرپٹڈ کام `encryptionPassword` خود دے:

```typescript
try {
  const storage = defineStorage({ encryption: { enabled: true } });
  await storage.initialize();
  await storage.set('private-draft', draft, {
    encryptionPassword: password,
  });
} catch (error) {
  // Show a setup or write failure in the application UI.
}
```

## آگے کیا {#next-steps}

- [اسٹوریج اڈاپٹرز](./api/adapters/README.md) دیکھیں
- [انکرپشن](./guides/features/encryption.md) کے بارے میں جانیں
- [کیش کے طریقے](./guides/patterns/caching.md) پڑھیں
