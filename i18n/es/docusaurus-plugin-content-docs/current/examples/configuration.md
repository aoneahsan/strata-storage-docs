---
description: "Ejemplos de configuración de Strata Storage: defineStorage() básico y completo, ajustes por entorno y plataforma, funciones opcionales y varias instancias."
---

# Ejemplos de configuración

Usa `defineStorage()` para tener una instancia lista para la web. Registra los adaptadores web estándar y se inicializa en la primera operación.

## Configuración básica {#basic-configuration}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  namespace: 'my-app',
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
  debug: { enabled: true, verbosity: 'normal' },
});

await storage.set('theme', 'dark');
```

## Configuración completa {#full-configuration}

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

`debug` recibe un objeto. `StrataConfig` no tiene un callback `onLog`. Por ahora, la compresión admite el algoritmo incluido `'lz'`.

## Configuración según el entorno {#environment-based-configuration}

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

Mantén las contraseñas de cifrado fuera del código fuente y de los archivos de configuración. Pasa a la operación una contraseña proporcionada por el usuario cuando haga falta cifrar:

```typescript
const encryptedStorage = defineStorage({ encryption: { enabled: true } });
await encryptedStorage.set('private-draft', draft, {
  encrypt: true,
  encryptionPassword: password,
});
```

## Configuración según la plataforma {#platform-specific-configuration}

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

Los adaptadores nativos se registran aparte. `adapters.sqlite` acepta `filename`; su constructor de bajo nivel, `SqliteAdapter`, acepta `database` y `table` para tener almacenes separados. `adapters.secure` y `adapters.preferences` aceptan booleanos, no opciones de biometría, iCloud o App Group.

## Configuración con funciones opcionales {#feature-flags-configuration}

```typescript
const storage = defineStorage({
  compression: enableCompression ? { enabled: true, threshold: 1024 } : undefined,
  ttl: enableExpiry ? { defaultTTL: 3_600_000 } : undefined,
});
```

## Configuración con varias instancias {#multi-instance-configuration}

```typescript
const userStorage = defineStorage({ namespace: 'user-data' });
const cacheStorage = defineStorage({
  namespace: 'cache',
  defaultStorages: ['memory', 'localStorage'],
  ttl: { defaultTTL: 300_000 },
});
```

Los espacios de nombres aíslan las claves lógicas. No crean object stores de IndexedDB ni tablas de SQLite separados.

## Ver también {#see-also}

- [Guía de configuración](../configuration.md)
- [Referencia de la API](../api/core/strata.md)
- [Guía de la plataforma web](../guides/platforms/web.md)
