---
sidebar_position: 8
description: "Strata Storage कॉन्फ़िगर करें: प्लैटफ़ॉर्म, स्टोरेज का क्रम, IndexedDB, वेब स्टोरेज, cookies और SQLite के विकल्प, साथ में एन्क्रिप्शन, कम्प्रेशन और TTL।"
---

# कॉन्फ़िगरेशन

Strata Storage में कॉन्फ़िगरेशन के बहुत-से विकल्प हैं, ताकि आप इसका व्यवहार अपनी ज़रूरत के हिसाब से बदल सकें।

## कॉन्फ़िगरेशन: एक नज़र में {#configuration-overview}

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

## कॉन्फ़िगरेशन के विकल्प {#configuration-options}

### Platform {#platform}

Strata प्लैटफ़ॉर्म अपने आप पहचानता है, पर आप उसे ख़ुद भी तय कर सकते हैं:

```typescript
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  platform: 'ios' // Force iOS behavior
});
await registerCapacitorAdapters(storage);
```

सिर्फ़ `platform` देने से नेटिव अडैप्टर रजिस्टर नहीं होते। इसे डिवाइस पर Capacitor ऐप में चलाएँ।

**विकल्प:**
- `'web'` - ब्राउज़र
- `'ios'` - iOS नेटिव (Capacitor)
- `'android'` - Android नेटिव (Capacitor)
- `'node'` - Node.js

### डिफ़ॉल्ट स्टोरेज {#default-storages}

स्टोरेज अपनी पसंद के क्रम में लिखें। Strata पहला उपलब्ध स्टोरेज इस्तेमाल करेगा:

```typescript
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: ['sqlite', 'preferences', 'memory']
});
await registerCapacitorAdapters(storage);
```

डिवाइस पर `sqlite` या `preferences` में पढ़ने-लिखने से पहले नेटिव अडैप्टर रजिस्टर करें।

**वेब के विकल्प:**
- `'memory'` - मेमोरी में स्टोरेज
- `'localStorage'` - ब्राउज़र का localStorage
- `'sessionStorage'` - ब्राउज़र का sessionStorage
- `'indexedDB'` - IndexedDB डेटाबेस
- `'cookies'` - HTTP cookies
- `'cache'` - Cache API

**मोबाइल के विकल्प:**
- `'preferences'` - नेटिव प्राथमिकताएँ (UserDefaults/SharedPreferences)
- `'sqlite'` - SQLite डेटाबेस
- `'secure'` - Keychain (iOS) / Android Keystore एन्क्रिप्शन
- `'filesystem'` - फ़ाइल सिस्टम में स्टोरेज

### अडैप्टर का कॉन्फ़िगरेशन {#adapter-configuration}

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

#### SQLite (मोबाइल) {#sqlite-mobile}

```typescript
adapters: {
  sqlite: {
    filename: 'app.db'       // Database file name
  }
}
```

> नेटिव SQLite हर कॉल पर `database` / `table` विकल्प भी लेता है (`get`/`set` वगैरह को दिए जाते हैं), ताकि कई अलग असली स्टोर इस्तेमाल हो सकें; SQLite अडैप्टर का रेफ़रेंस देखें।

### एन्क्रिप्शन का कॉन्फ़िगरेशन {#encryption-configuration}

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

### कम्प्रेशन का कॉन्फ़िगरेशन {#compression-configuration}

```typescript
compression: {
  enabled: true,            // Enable/disable compression
  algorithm: 'lz',          // only the bundled zero-dependency LZ codec is supported
  threshold: 1024           // Min size to compress (bytes)
}
```

### सिंक का कॉन्फ़िगरेशन {#sync-configuration}

```typescript
sync: {
  enabled: true,                // Enable cross-tab sync
  storages: ['localStorage'],   // Storages to sync (cross-tab fallback is localStorage-only)
  conflictResolution: 'latest'  // 'latest' | 'merge' | custom function
}
```

> टैब के बीच सिंक `BroadcastChannel` उपलब्ध हो तो उसी से चलता है, नहीं तो `storage` इवेंट पर आ जाता है। ब्राउज़र टैब के बीच `storage` इवेंट सिर्फ़ `localStorage` के लिए भेजते हैं; `sessionStorage` एक टैब तक सीमित है और दूसरे टैब तक कभी नहीं पहुँचता।

### TTL का कॉन्फ़िगरेशन {#ttl-configuration}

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

## माहौल के हिसाब से कॉन्फ़िगरेशन {#environment-specific-configuration}

### डेवलपमेंट {#development}

```typescript
const devConfig = {
  encryption: { enabled: false }, // Disable for debugging
  compression: { enabled: false },
  sync: {
    enabled: true
  }
};
```

### प्रोडक्शन {#production}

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

## स्टोरेज चुनना {#storage-selection}

Strata में नाम वाली "रणनीतियाँ" (strategies) नहीं हैं। इसके बजाय जो स्टोरेज चाहिए, उन्हें `defaultStorages` में अपनी पसंद के क्रम से लिखें; Strata मौजूदा प्लैटफ़ॉर्म पर उपलब्ध पहला स्टोरेज इस्तेमाल करता है:

```typescript
const storage = defineStorage({
  // Try persistent stores first, fall back to memory as a last resort
  defaultStorages: ['indexedDB', 'localStorage', 'memory']
});
```

### `allowInsecureFallback` {#allowinsecurefallback}

`boolean | 'web'`, डिफ़ॉल्ट `false`। यह तय करता है कि सूची में `secure` वाला इंस्टेंस, एन्क्रिप्टेड स्टोर न मिलने पर बिना एन्क्रिप्शन वाला स्टोर इस्तेमाल कर सकता है या नहीं। डिफ़ॉल्ट में एरर आता है। `'web'` सिर्फ़ ब्राउज़र में फ़ॉलबैक की इजाज़त देता है।

```typescript
defineStorage({
  defaultStorages: ['secure', 'localStorage'],
  allowInsecureFallback: 'web',
});
```

:::danger `defaultStorages` रजिस्टर करने की सूची नहीं है
यह **डिफ़ॉल्ट** अडैप्टर चुनने की पसंद का क्रम है, और किसी के काम न आने पर फ़ॉलबैक का क्रम। `storage` दिए बिना `keys()`, `clear()` और `size()` हर रजिस्टर अडैप्टर पर चलते हैं; `subscribe()` उन रजिस्टर अडैप्टर को सुनता है जिनमें बदलाव के इवेंट का सपोर्ट है। यहाँ एक ही स्टोरेज लिखने से बाक़ी का रजिस्टर होना या उन पर सफ़ाई चलना नहीं रुकता।

किसी अडैप्टर को पूरी तरह बाहर रखना हो, तो साफ़ लिखें:

```typescript
const storage = defineStorage({
  defaultStorages: ['localStorage'],
  adapters: { sessionStorage: false, indexedDB: false, cookies: false, cache: false },
});
```

2.9.0 से `adapters: { <name>: false }` सिर्फ़ शुरुआत नहीं, **रजिस्टर होना** भी छोड़ देता है। (2.9.0 से पहले यह सिर्फ़ शुरुआत छोड़ता था, इसलिए अडैप्टर तब भी रजिस्टर होता था और उस पर सफ़ाई भी चलती थी। इसी वजह से `defaultStorages` ऐसी रजिस्टर करने वाली सूची लगती थी जिसे अनदेखा किया जा रहा हो।)
:::

## की का प्रीफ़िक्स और 3.0.0 का माइग्रेशन {#key-prefix}

**3.0.0** से `localStorage` और `sessionStorage` की कीज़ **`strata:`** के नीचे लिखी जाती हैं (`DEFAULT_WEB_KEY_PREFIX`, एक्सपोर्ट होता है)। मौजूदा डेटा पढ़े जाने पर ख़ुद माइग्रेट हो जाता है।

```typescript
const storage = defineStorage();                              // keys at `strata:<key>`
const legacy  = defineStorage({ keyPrefix: false });          // pre-3.0, bare keys
const custom  = defineStorage({ keyPrefix: 'myapp:' });       // your own
const noMove  = defineStorage({ migrateLegacyKeys: false });  // don't adopt 2.x entries
```

:::danger इस लाइब्रेरी के बाहर कुछ असली की पढ़ता हो, तो `keyPrefix: false` रखें
पेज दिखने से पहले, किसी भी मॉड्यूल के लोड होने से भी पहले चलने वाली थीम स्क्रिप्ट, या अपना स्तर ख़ुद पढ़ने वाला लॉगर, की का ठीक-ठीक नाम जानता है, और प्रीफ़िक्स उसे बताए बिना वह नाम बदल देता है। माइग्रेशन *डेटा* को इस लाइब्रेरी से पहुँच में रखता है; कोड में लिखे नाम से पढ़ने वाले को वह ठीक नहीं कर सकता।
:::

**माइग्रेशन कैसे चलता है।** `strata:<key>` पर वैल्यू न मिले, तो सीधे `<key>` पर देखा जाता है; वैल्यू हमारी हो, तो उसे प्रीफ़िक्स के नीचे ले जाकर लौटाया जाता है। यह **हर की पर अलग से, पढ़ते समय** होता है। सब कुछ एक साथ कभी नहीं हिलाया जाता, क्योंकि उससे ऑरिजिन का हर बिना प्रीफ़िक्स वाला रैपर खिंच आता, उन इंस्टेंस की कीज़ भी जिन्होंने प्रीफ़िक्स बंद रखा है और 2.x पर चल रहे साथी ऐप की भी। यह **ऐसी चीज़ कभी नहीं लेता जो रैपर न हो**, और प्रीफ़िक्स वाली की पर पहले से मौजूद वैल्यू को **कभी नहीं बदलता**। `keys()` अब तक माइग्रेट न हुई एंट्री भी दिखाता है ताकि सूची पूरी रहे, पर सूची बनाने से कुछ नहीं हिलता।

जो नहीं बदला: `cookies` (पहले से `strata_`), `indexedDB` और `cache` (नाम वाले स्टोर), `memory` (उसका अपना Map), `url` (अपने पैरामीटर पर पहले से प्रीफ़िक्स लगाता है)। `namespace` अलग चीज़ है; असली की `<keyPrefix><namespace>:<key>` होती है।

## साझा स्टोरेज, और कीज़ किसकी हैं {#key-ownership}

`localStorage`, `sessionStorage` और cookies ऑरिजिन की बाक़ी हर स्क्रिप्ट के साथ साझा होते हैं, और 3.0.0 से `localStorage` और `sessionStorage` डिफ़ॉल्ट रूप से `strata:` प्रीफ़िक्स इस्तेमाल करते हैं। **2.9.0 से अडैप्टर अपना डेटा उसकी बनावट से पहचानता है**: की तभी उसकी है जब स्टोर की हुई वैल्यू `StorageValue` रैपर हो। इसलिए `keys()`, TTL की सफ़ाई और `clear()` ऐसे डेटा को कभी नहीं छूते जो इस लाइब्रेरी ने न लिखा हो।

इससे निकलने वाली काम की बातें:

- उसी जगह किसी और की लिखी की `keys()` को नहीं दिखती, और यह **जान-बूझकर** है।
- जो वैल्यू हम पढ़ नहीं सकते, वह छोड़ दी जाती है और एरर के बजाय `debug` पर बताई जाती है: यह इस बात का सबूत है कि की किसी और की है, और साझा जगह में ऐसा होना आम है।
- `setLogLevel('debug')` (एक्सपोर्ट होता है) छोड़ी गई हर की का नाम और वजह बताता है।

कीज़ साफ़-सुथरी रखने के लिए `namespace` या हर अडैप्टर का अपना `prefix` रखना अब भी अच्छा है। पर दूसरे ऐप की कीज़ से इस लाइब्रेरी को दूर रखना अब उस पर निर्भर नहीं है।


## कॉन्फ़िगरेशन के और तरीक़े {#custom-configuration-patterns}

### कई इंस्टेंस का कॉन्फ़िगरेशन {#multi-instance-configuration}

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

एन्क्रिप्शन भी चालू करें, तो पासवर्ड रनटाइम के किसी सुरक्षित स्रोत से दें।

### वैकल्पिक फ़ीचर {#optional-features}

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

एन्क्रिप्शन चालू करने पर उसे रनटाइम के किसी सुरक्षित स्रोत से पासवर्ड चाहिए; [एन्क्रिप्शन गाइड](./guides/features/encryption.md) देखें।

## जाँच {#validation}

शुरुआत में `defaultStorages` का पहला उपलब्ध और रजिस्टर किया हुआ अडैप्टर चुना जाता है। इंस्टेंस में पासवर्ड दिए बिना भी एन्क्रिप्शन चालू हो सकता है, बशर्ते एन्क्रिप्शन वाले हर काम में `encryptionPassword` दिया जाए:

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

## आगे क्या {#next-steps}

- [स्टोरेज अडैप्टर](./api/adapters/README.md) देखें
- [एन्क्रिप्शन](./guides/features/encryption.md) के बारे में जानें
- [कैशिंग के पैटर्न](./guides/patterns/caching.md) के बारे में पढ़ें
