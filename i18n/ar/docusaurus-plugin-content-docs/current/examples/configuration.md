---
description: "أمثلة على إعدادات Strata Storage: استدعاء أساسي وآخر كامل لـ defineStorage()‎، وإعدادات لكل بيئة ومنصة، وأعلام الميزات، وعدة مثيلات."
---

# أمثلة الإعدادات

تُستخدم `defineStorage()` للحصول على مثيل جاهز للويب. وهي تسجل محوّلات الويب القياسية ويتهيأ المثيل عند أول عملية.

## إعدادات أساسية {#basic-configuration}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  namespace: 'my-app',
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
  debug: { enabled: true, verbosity: 'normal' },
});

await storage.set('theme', 'dark');
```

## إعدادات كاملة {#full-configuration}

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

يأخذ `debug` كائنًا. ولا توجد في `StrataConfig` دالة `onLog`. ويدعم الضغط حاليًا خوارزمية `'lz'` المرفقة.

## إعدادات حسب البيئة {#environment-based-configuration}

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

ينبغي إبقاء كلمات مرور التشفير خارج الشيفرة المصدرية وملفات الإعدادات. وعند الحاجة إلى التشفير، تُمرر إلى العملية كلمة مرور يدخلها المستخدم:

```typescript
const encryptedStorage = defineStorage({ encryption: { enabled: true } });
await encryptedStorage.set('private-draft', draft, {
  encrypt: true,
  encryptionPassword: password,
});
```

## إعدادات حسب المنصة {#platform-specific-configuration}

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

تُسجَّل المحوّلات الأصلية على حدة. يقبل `adapters.sqlite` الخيار `filename`؛ ويقبل مُنشئ `SqliteAdapter` منخفض المستوى `database` و`table` لمخازن منفصلة. ويقبل `adapters.secure` و`adapters.preferences` قيمًا منطقية، لا خيارات للقياسات الحيوية أو iCloud أو App Group.

## إعدادات أعلام الميزات {#feature-flags-configuration}

```typescript
const storage = defineStorage({
  compression: enableCompression ? { enabled: true, threshold: 1024 } : undefined,
  ttl: enableExpiry ? { defaultTTL: 3_600_000 } : undefined,
});
```

## إعدادات متعددة المثيلات {#multi-instance-configuration}

```typescript
const userStorage = defineStorage({ namespace: 'user-data' });
const cacheStorage = defineStorage({
  namespace: 'cache',
  defaultStorages: ['memory', 'localStorage'],
  ttl: { defaultTTL: 300_000 },
});
```

تفصل namespace بين المفاتيح منطقيًا. ولا تنشئ مخازن كائنات منفصلة في IndexedDB ولا جداول منفصلة في SQLite.

## انظر أيضًا {#see-also}

- [دليل الإعدادات](../configuration.md)
- [مرجع API](../api/core/strata.md)
- [دليل منصة الويب](../guides/platforms/web.md)
