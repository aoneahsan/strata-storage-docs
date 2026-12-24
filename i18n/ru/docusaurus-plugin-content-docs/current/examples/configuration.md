---
description: "Примеры конфигурации Strata Storage: простой и полный вызов defineStorage(), настройки для среды и платформы, флаги возможностей и несколько экземпляров."
---

# Примеры конфигурации

Для веба используйте `defineStorage()`. Он регистрирует стандартные веб-адаптеры и инициализируется при первой операции.

## Простая конфигурация {#basic-configuration}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  namespace: 'my-app',
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
  debug: { enabled: true, verbosity: 'normal' },
});

await storage.set('theme', 'dark');
```

## Полная конфигурация {#full-configuration}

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

`debug` принимает объект. Колбэка `onLog` в `StrataConfig` нет. Для сжатия сейчас поддерживается встроенный алгоритм `'lz'`.

## Конфигурация по среде {#environment-based-configuration}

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

Держите пароли шифрования вне исходного кода и файлов конфигурации. Когда шифрование нужно, передайте в операцию пароль, введённый пользователем:

```typescript
const encryptedStorage = defineStorage({ encryption: { enabled: true } });
await encryptedStorage.set('private-draft', draft, {
  encrypt: true,
  encryptionPassword: password,
});
```

## Конфигурация по платформе {#platform-specific-configuration}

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

Нативные адаптеры регистрируются отдельно. `adapters.sqlite` принимает `filename`; низкоуровневый конструктор `SqliteAdapter` принимает `database` и `table` для отдельных хранилищ. `adapters.secure` и `adapters.preferences` принимают булевы значения, а не опции биометрии, iCloud или App Group.

## Флаги возможностей {#feature-flags-configuration}

```typescript
const storage = defineStorage({
  compression: enableCompression ? { enabled: true, threshold: 1024 } : undefined,
  ttl: enableExpiry ? { defaultTTL: 3_600_000 } : undefined,
});
```

## Конфигурация нескольких экземпляров {#multi-instance-configuration}

```typescript
const userStorage = defineStorage({ namespace: 'user-data' });
const cacheStorage = defineStorage({
  namespace: 'cache',
  defaultStorages: ['memory', 'localStorage'],
  ttl: { defaultTTL: 300_000 },
});
```

Пространства имён разделяют логические ключи. Отдельных object store в IndexedDB или таблиц SQLite они не создают.

## См. также {#see-also}

- [Руководство по конфигурации](../configuration.md)
- [Справочник API](../api/core/strata.md)
- [Руководство по веб-платформе](../guides/platforms/web.md)
