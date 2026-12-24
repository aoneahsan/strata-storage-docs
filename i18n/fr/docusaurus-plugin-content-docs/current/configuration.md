---
sidebar_position: 8
description: "Configurez Strata Storage : la plateforme, l’ordre des stockages, les options de chaque adaptateur, le chiffrement, la compression et le TTL."
---

# Configuration

Strata Storage offre de nombreuses options pour adapter son comportement à vos besoins.

## Vue d’ensemble de la configuration {#configuration-overview}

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

## Options de configuration {#configuration-options}

### Platform {#platform}

Strata détecte la plateforme tout seul, mais vous pouvez l’imposer :

```typescript
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  platform: 'ios' // Force iOS behavior
});
await registerCapacitorAdapters(storage);
```

`platform` seul n’enregistre pas les adaptateurs natifs. Lancez ce code dans une application Capacitor, sur un appareil.

**Options :**
- `'web'` - Navigateur
- `'ios'` - iOS natif (Capacitor)
- `'android'` - Android natif (Capacitor)
- `'node'` - Environnement Node.js

### Stockages par défaut {#default-storages}

Indiquez l’ordre de préférence des stockages. Strata utilise le premier disponible :

```typescript
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: ['sqlite', 'preferences', 'memory']
});
await registerCapacitorAdapters(storage);
```

Enregistrez les adaptateurs natifs avant de lire ou d’écrire dans `sqlite` ou `preferences` sur un appareil.

**Options web :**
- `'memory'` - Stockage en mémoire
- `'localStorage'` - localStorage du navigateur
- `'sessionStorage'` - sessionStorage du navigateur
- `'indexedDB'` - Base IndexedDB
- `'cookies'` - Cookies HTTP
- `'cache'` - API Cache

**Options mobiles :**
- `'preferences'` - Préférences natives (UserDefaults/SharedPreferences)
- `'sqlite'` - Base de données SQLite
- `'secure'` - Keychain (iOS) / chiffrement d’Android Keystore
- `'filesystem'` - Stockage dans des fichiers

### Configuration des adaptateurs {#adapter-configuration}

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

#### SQLite (mobile) {#sqlite-mobile}

```typescript
adapters: {
  sqlite: {
    filename: 'app.db'       // Database file name
  }
}
```

> L’implémentation native de SQLite accepte aussi les options `database` / `table` à chaque appel (passées à `get`/`set`/etc.) pour viser plusieurs stockages physiques ; voir la référence de l’adaptateur SQLite.

### Configuration du chiffrement {#encryption-configuration}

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

### Configuration de la compression {#compression-configuration}

```typescript
compression: {
  enabled: true,            // Enable/disable compression
  algorithm: 'lz',          // only the bundled zero-dependency LZ codec is supported
  threshold: 1024           // Min size to compress (bytes)
}
```

### Configuration de la synchronisation {#sync-configuration}

```typescript
sync: {
  enabled: true,                // Enable cross-tab sync
  storages: ['localStorage'],   // Storages to sync (cross-tab fallback is localStorage-only)
  conflictResolution: 'latest'  // 'latest' | 'merge' | custom function
}
```

> La synchronisation entre onglets utilise `BroadcastChannel` quand il est disponible et se replie sur les événements `storage`. Les navigateurs n’émettent d’événements `storage` entre onglets que pour `localStorage` ; `sessionStorage` est propre à l’onglet et ne se propage jamais aux autres.

### Configuration du TTL {#ttl-configuration}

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

## Configuration par environnement {#environment-specific-configuration}

### Développement {#development}

```typescript
const devConfig = {
  encryption: { enabled: false }, // Disable for debugging
  compression: { enabled: false },
  sync: {
    enabled: true
  }
};
```

### Production {#production}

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

## Choix du stockage {#storage-selection}

Strata n’utilise pas de « stratégies » nommées. Listez plutôt les stockages voulus dans `defaultStorages`, par ordre de préférence : Strata utilise le premier disponible sur la plateforme actuelle :

```typescript
const storage = defineStorage({
  // Try persistent stores first, fall back to memory as a last resort
  defaultStorages: ['indexedDB', 'localStorage', 'memory']
});
```

### `allowInsecureFallback` {#allowinsecurefallback}

`boolean | 'web'`, par défaut `false`. Indique si une instance qui liste `secure` peut utiliser un stockage non chiffré quand le stockage chiffré manque. Par défaut, elle lève une erreur. `'web'` autorise ce repli dans les navigateurs seulement.

```typescript
defineStorage({
  defaultStorages: ['secure', 'localStorage'],
  allowInsecureFallback: 'web',
});
```

:::danger `defaultStorages` n’est pas une liste d’enregistrement
C’est l’ordre de préférence pour choisir l’adaptateur **par défaut**, et l’ordre de repli quand l’un d’eux est inutilisable. `keys()`, `clear()` et `size()` sans `storage` explicite couvrent tous les adaptateurs enregistrés ; `subscribe()` écoute les adaptateurs enregistrés qui savent émettre des changements. Ne lister qu’un stockage ici n’empêche pas les autres d’être enregistrés ou balayés.

Pour écarter complètement un adaptateur, dites-le :

```typescript
const storage = defineStorage({
  defaultStorages: ['localStorage'],
  adapters: { sessionStorage: false, indexedDB: false, cookies: false, cache: false },
});
```

Depuis 2.9.0, `adapters: { <name>: false }` saute l’**enregistrement**, pas seulement l’initialisation. (Avant 2.9.0, seule l’initialisation était sautée : l’adaptateur restait enregistré et balayé, ce qui donnait l’impression que `defaultStorages` était une liste d’enregistrement ignorée.)
:::

## Préfixe des clés et migration de 3.0.0 {#key-prefix}

Depuis **3.0.0**, les clés de `localStorage` et `sessionStorage` sont écrites sous **`strata:`** (`DEFAULT_WEB_KEY_PREFIX`, exporté). Les données existantes migrent d’elles-mêmes à la lecture.

```typescript
const storage = defineStorage();                              // keys at `strata:<key>`
const legacy  = defineStorage({ keyPrefix: false });          // pre-3.0, bare keys
const custom  = defineStorage({ keyPrefix: 'myapp:' });       // your own
const noMove  = defineStorage({ migrateLegacyKeys: false });  // don't adopt 2.x entries
```

:::danger Mettez `keyPrefix: false` si quelque chose hors de cette bibliothèque lit une clé physique
Un script de thème exécuté avant le premier affichage et avant tout module, ou un journal qui lit son propre niveau, connaît le nom exact de la clé, et un préfixe le change sous ses pieds. La migration garde les *données* accessibles par cette bibliothèque ; elle ne peut pas corriger un lecteur au nom codé en dur.
:::

**Comment marche la migration.** Une absence sous `strata:<key>` se replie sur la clé nue `<key>` ; si la valeur est l’une des nôtres, elle est déplacée sous le préfixe et renvoyée. Cela se fait **clé par clé, à la lecture**, jamais par un balayage global, qui reprendrait toutes les enveloppes sans préfixe de l’origine, y compris les clés d’une instance qui a refusé le préfixe ou d’une application voisine encore en 2.x. La migration **ne reprend jamais ce qui n’est pas une enveloppe** et **n’écrase jamais** une valeur déjà présente sous la clé préfixée. `keys()` liste les entrées pas encore migrées pour que l’énumération reste complète, mais lister ne déplace jamais rien.

Inchangés : `cookies` (déjà `strata_`), `indexedDB` et `cache` (stockages nommés), `memory` (son propre Map), `url` (préfixe déjà ses paramètres). `namespace` est un mécanisme distinct : la clé physique est `<keyPrefix><namespace>:<key>`.

## Zones de stockage partagées : à qui appartiennent les clés {#key-ownership}

`localStorage`, `sessionStorage` et les cookies sont partagés avec tous les autres scripts de l’origine ; `localStorage` et `sessionStorage` utilisent le préfixe `strata:` par défaut depuis 3.0.0. **Depuis 2.9.0, un adaptateur reconnaît ses propres données à leur forme** : une clé n’est à lui que si la valeur stockée est une enveloppe `StorageValue`. `keys()`, le balayage du TTL et `clear()` ne touchent donc jamais des données que cette bibliothèque n’a pas écrites.

Ce qu’il faut en retenir :

- Une clé écrite dans la même zone par autre chose est invisible pour `keys()`, **et c’est voulu**.
- Une valeur que nous ne pouvons pas lire est ignorée et signalée au niveau `debug`, pas comme une erreur : elle montre que la clé appartient à quelqu’un d’autre, ce qui est le cas normal dans une zone partagée.
- `setLogLevel('debug')` (exporté) nomme chaque clé ignorée et dit pourquoi.

Définir un `namespace` ou un `prefix` par adaptateur reste utile pour garder des clés propres. Ce n’est plus ce qui tient cette bibliothèque à l’écart des clés des autres applications.


## Modèles de configuration personnalisée {#custom-configuration-patterns}

### Configuration à plusieurs instances {#multi-instance-configuration}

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

Si vous activez aussi le chiffrement, fournissez un mot de passe venu d’une source sûre à l’exécution.

### Fonctionnalités facultatives {#optional-features}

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

Le chiffrement demande un mot de passe venu d’une source sûre à l’exécution quand vous l’activez ; voir le [guide du chiffrement](./guides/features/encryption.md).

## Validation {#validation}

L’initialisation choisit le premier adaptateur enregistré et disponible de `defaultStorages`. Le chiffrement peut être activé sans mot de passe d’instance si chaque opération chiffrée fournit `encryptionPassword` :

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

## Étapes suivantes {#next-steps}

- Parcourez les [adaptateurs de stockage](./api/adapters/README.md)
- Découvrez le [chiffrement](./guides/features/encryption.md)
- Lisez les [modèles de mise en cache](./guides/patterns/caching.md)
