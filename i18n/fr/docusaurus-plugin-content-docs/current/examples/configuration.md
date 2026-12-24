---
description: "Des exemples de configuration Strata Storage : un defineStorage() simple puis complet, des réglages par environnement et par plateforme, plusieurs instances."
---

# Exemples de configuration

Utilisez `defineStorage()` pour une instance prête pour le web. Elle enregistre les adaptateurs web standards et s’initialise à la première opération.

## Configuration de base {#basic-configuration}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  namespace: 'my-app',
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
  debug: { enabled: true, verbosity: 'normal' },
});

await storage.set('theme', 'dark');
```

## Configuration complète {#full-configuration}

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

`debug` prend un objet. `StrataConfig` n’a pas de fonction de rappel `onLog`. La compression prend en charge pour l’instant l’algorithme `'lz'` fourni.

## Configuration selon l’environnement {#environment-based-configuration}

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

Gardez les mots de passe de chiffrement hors du code source et des fichiers de configuration. Quand le chiffrement est nécessaire, passez à l’opération un mot de passe fourni par l’utilisateur :

```typescript
const encryptedStorage = defineStorage({ encryption: { enabled: true } });
await encryptedStorage.set('private-draft', draft, {
  encrypt: true,
  encryptionPassword: password,
});
```

## Configuration selon la plateforme {#platform-specific-configuration}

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

Les adaptateurs natifs s’enregistrent à part. `adapters.sqlite` accepte `filename` ; son constructeur de bas niveau `SqliteAdapter` accepte `database` et `table` pour des stockages séparés. `adapters.secure` et `adapters.preferences` acceptent des booléens, pas des options de biométrie, d’iCloud ou d’App Group.

## Configuration des options activables {#feature-flags-configuration}

```typescript
const storage = defineStorage({
  compression: enableCompression ? { enabled: true, threshold: 1024 } : undefined,
  ttl: enableExpiry ? { defaultTTL: 3_600_000 } : undefined,
});
```

## Configuration à plusieurs instances {#multi-instance-configuration}

```typescript
const userStorage = defineStorage({ namespace: 'user-data' });
const cacheStorage = defineStorage({
  namespace: 'cache',
  defaultStorages: ['memory', 'localStorage'],
  ttl: { defaultTTL: 300_000 },
});
```

Les espaces de noms isolent des clés logiques. Ils ne créent pas d’object stores IndexedDB ni de tables SQLite séparés.

## Voir aussi {#see-also}

- [Guide de configuration](../configuration.md)
- [Référence de l’API](../api/core/strata.md)
- [Guide de la plateforme web](../guides/platforms/web.md)
