---
description: "Strata Storage कॉन्फ़िगरेशन के उदाहरण: defineStorage() की सादी और पूरी कॉल, माहौल और प्लैटफ़ॉर्म के हिसाब से सेटिंग, फ़ीचर फ़्लैग और कई इंस्टेंस।"
---

# कॉन्फ़िगरेशन के उदाहरण

वेब के लिए तैयार इंस्टेंस चाहिए, तो `defineStorage()` इस्तेमाल करें। यह मानक वेब अडैप्टर रजिस्टर करता है और पहले काम पर शुरू होता है।

## बुनियादी कॉन्फ़िगरेशन {#basic-configuration}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  namespace: 'my-app',
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
  debug: { enabled: true, verbosity: 'normal' },
});

await storage.set('theme', 'dark');
```

## पूरा कॉन्फ़िगरेशन {#full-configuration}

```typescript
const storage = defineStorage({
  namespace: 'my-app',
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
  adapters: {
    indexedDB: { dbName: 'MyAppDB', version: 1 },
    localStorage: { prefix: 'myapp:' },
  },
  compression: { enabled: true, threshold: 1024, algorithm: 'lz' },
  ttl: { cleanupInterval: 60_000, defaultTTL: 3_600_000 },
  sync: { enabled: true, storages: ['localStorage', 'indexedDB'], conflictResolution: 'latest' },
  debug: { enabled: true, verbosity: 'normal' },
});
```

`debug` एक ऑब्जेक्ट लेता है। `StrataConfig` में `onLog` कॉलबैक नहीं है। कम्प्रेशन में अभी साथ आने वाले `'lz'` एल्गोरिदम का ही सपोर्ट है।

## माहौल के हिसाब से कॉन्फ़िगरेशन {#environment-based-configuration}

```typescript
const isDevelopment = import.meta.env.DEV;
const storage = defineStorage({
  namespace: isDevelopment ? 'app-dev' : 'app',
  defaultStorages: isDevelopment
    ? ['memory', 'localStorage']
    : ['indexedDB', 'localStorage', 'memory'],
  debug: { enabled: isDevelopment },
});
```

एन्क्रिप्शन के पासवर्ड सोर्स कोड और कॉन्फ़िगरेशन फ़ाइलों से बाहर रखें। एन्क्रिप्शन चाहिए हो, तब यूज़र का दिया पासवर्ड उसी काम को दें:

```typescript
const encryptedStorage = defineStorage({ encryption: { enabled: true } });
await encryptedStorage.set('private-draft', draft, {
  encrypt: true,
  encryptionPassword: password,
});
```

## प्लैटफ़ॉर्म के हिसाब से कॉन्फ़िगरेशन {#platform-specific-configuration}

```typescript
import { Capacitor } from '@capacitor/core';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const native = Capacitor.isNativePlatform();
const storage = defineStorage({
  namespace: 'cross-platform-app',
  defaultStorages: native
    ? ['sqlite', 'preferences', 'memory']
    : ['indexedDB', 'localStorage', 'memory'],
});
if (native) await registerCapacitorAdapters(storage);
```

नेटिव अडैप्टर अलग से रजिस्टर होते हैं। `adapters.sqlite` में `filename` चलता है; अलग-अलग स्टोर के लिए निचले स्तर का `SqliteAdapter` कंस्ट्रक्टर `database` और `table` लेता है। `adapters.secure` और `adapters.preferences` बूलियन लेते हैं, बायोमेट्रिक, iCloud या App Group के विकल्प नहीं।

## फ़ीचर फ़्लैग का कॉन्फ़िगरेशन {#feature-flags-configuration}

```typescript
const storage = defineStorage({
  compression: enableCompression ? { enabled: true, threshold: 1024 } : undefined,
  ttl: enableExpiry ? { defaultTTL: 3_600_000 } : undefined,
});
```

## कई इंस्टेंस का कॉन्फ़िगरेशन {#multi-instance-configuration}

```typescript
const userStorage = defineStorage({ namespace: 'user-data' });
const cacheStorage = defineStorage({
  namespace: 'cache',
  defaultStorages: ['memory', 'localStorage'],
  ttl: { defaultTTL: 300_000 },
});
```

namespace कीज़ के समूह अलग रखता है। इससे अलग IndexedDB ऑब्जेक्ट स्टोर या SQLite टेबल नहीं बनते।

## यह भी देखें {#see-also}

- [कॉन्फ़िगरेशन गाइड](../configuration.md)
- [API रेफ़रेंस](../api/core/strata.md)
- [वेब प्लैटफ़ॉर्म गाइड](../guides/platforms/web.md)
