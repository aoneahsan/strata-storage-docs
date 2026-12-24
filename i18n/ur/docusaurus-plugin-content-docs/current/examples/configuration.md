---
description: "Strata Storage کی کنفیگریشن کی مثالیں: defineStorage()‎ کی بنیادی اور مکمل کال، ماحول اور پلیٹ فارم کے حساب سے سیٹنگز، فیچر فلیگز اور کئی انسٹنس۔"
---

# کنفیگریشن کی مثالیں

ویب کے لیے تیار انسٹنس کے لیے `defineStorage()` استعمال کریں۔ یہ معیاری ویب اڈاپٹرز رجسٹر کرتا ہے اور پہلے کام پر شروع ہوتا ہے۔

## بنیادی کنفیگریشن {#basic-configuration}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  namespace: 'my-app',
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
  debug: { enabled: true, verbosity: 'normal' },
});

await storage.set('theme', 'dark');
```

## مکمل کنفیگریشن {#full-configuration}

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

`debug` ایک آبجیکٹ لیتا ہے۔ `StrataConfig` میں `onLog` نام کا کال بیک نہیں ہے۔ کمپریشن ابھی صرف ساتھ آنے والے `'lz'` الگورتھم کی سپورٹ کرتا ہے۔

## ماحول کے حساب سے کنفیگریشن {#environment-based-configuration}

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

انکرپشن کے پاس ورڈ سورس کوڈ اور کنفیگریشن فائلوں سے باہر رکھیں۔ انکرپشن چاہیے ہو تو صارف کا دیا ہوا پاس ورڈ اسی کام کو دیں:

```typescript
const encryptedStorage = defineStorage({ encryption: { enabled: true } });
await encryptedStorage.set('private-draft', draft, {
  encrypt: true,
  encryptionPassword: password,
});
```

## پلیٹ فارم کے حساب سے کنفیگریشن {#platform-specific-configuration}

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

نیٹو اڈاپٹرز الگ سے رجسٹر ہوتے ہیں۔ `adapters.sqlite`، `filename` لیتا ہے؛ الگ اسٹورز کے لیے اس کا نچلی سطح کا `SqliteAdapter` کنسٹرکٹر `database` اور `table` لیتا ہے۔ `adapters.secure` اور `adapters.preferences` صرف true/false لیتے ہیں، بایومیٹرک، iCloud یا App Group کے آپشنز نہیں۔

## فیچر فلیگز کی کنفیگریشن {#feature-flags-configuration}

```typescript
const storage = defineStorage({
  compression: enableCompression ? { enabled: true, threshold: 1024 } : undefined,
  ttl: enableExpiry ? { defaultTTL: 3_600_000 } : undefined,
});
```

## ایک سے زیادہ انسٹنس کی کنفیگریشن {#multi-instance-configuration}

```typescript
const userStorage = defineStorage({ namespace: 'user-data' });
const cacheStorage = defineStorage({
  namespace: 'cache',
  defaultStorages: ['memory', 'localStorage'],
  ttl: { defaultTTL: 300_000 },
});
```

namespaces کیز کو نام کی سطح پر الگ رکھتے ہیں۔ ان سے الگ IndexedDB object stores یا SQLite ٹیبلز نہیں بنتیں۔

## یہ بھی دیکھیں {#see-also}

- [کنفیگریشن گائیڈ](../configuration.md)
- [API حوالہ](../api/core/strata.md)
- [ویب پلیٹ فارم گائیڈ](../guides/platforms/web.md)
