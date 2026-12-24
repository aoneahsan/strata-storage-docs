---
description: "La référence de l’API Strata Storage : la classe Strata, les types et les classes d’erreur, chaque adaptateur web et Capacitor et les modules facultatifs."
---

# Référence de l’API

La documentation complète de l’API Strata Storage.

## API de base {#core-api}

### [Classe Strata](./core/strata.md) {#strata-class}
La classe principale pour travailler avec le stockage. Elle fournit les méthodes de toutes les opérations.

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage(config);
```

### [Définitions de types](./core/types.md) {#type-definitions}
Les interfaces et les types TypeScript utilisés dans toute la bibliothèque.

### [Classes d’erreur](./core/errors.md) {#error-classes}
Des classes d’erreur dédiées, pour mieux traiter les erreurs et déboguer.

## Adaptateurs de stockage {#storage-adapters}

### [Vue d’ensemble des adaptateurs](./adapters/README.md) {#adapter-overview}
Les adaptateurs de stockage disponibles et ce que chacun sait faire.

### Adaptateurs web {#web-adapters}
- [Adaptateur Memory](./adapters/web/memory.md) - Stockage en mémoire
- [Adaptateur LocalStorage](./adapters/web/localstorage.md) - Stockage persistant du navigateur
- [Adaptateur SessionStorage](./adapters/web/sessionstorage.md) - Stockage le temps d’une session
- [Adaptateur IndexedDB](./adapters/web/indexeddb.md) - Stockage en base de données pour les gros volumes
- [Adaptateur Cookie](./adapters/web/cookies.md) - Stockage dans les cookies HTTP
- [Adaptateur Cache](./adapters/web/cache.md) - Stockage dans le cache des service workers

### Adaptateurs Capacitor {#capacitor-adapters}
- [Adaptateur Preferences](./adapters/capacitor/preferences.md) - Préférences natives
- [Adaptateur SQLite](./adapters/capacitor/sqlite.md) - Stockage en base de données SQL
- [Adaptateur Secure](./adapters/capacitor/secure.md) - Stockage sécurisé et chiffré
- [Adaptateur Filesystem](./adapters/capacitor/filesystem.md) - Stockage dans des fichiers

## Fonctionnalités {#features}

### [Chiffrement](./features/encryption.md) {#encryption}
Chiffrement AES-GCM pour stocker les données en sécurité.

```typescript
const encrypted = await encryptionManager.encrypt(data, password);
const decrypted = await encryptionManager.decrypt(encrypted, password);
```

### [Compression](./features/compression.md) {#compression}
Compression de type LZ pour prendre moins de place.

```typescript
const compressed = await compressionManager.compress(data);
const decompressed = await compressionManager.decompress(compressed);
```

### [Synchronisation](./features/sync.md) {#synchronization}
Synchronisation entre onglets et entre fenêtres.

```typescript
storage.subscribe((change) => {
  console.log('Storage changed:', change);
});
```

### [Gestion du TTL](./features/ttl.md) {#ttl-management}
Durée de vie des valeurs, avec expiration automatique.

```typescript
await storage.set('temp', data, { ttl: 60000 }); // Expires in 1 minute
```

### [Moteur de requêtes](./features/query.md) {#query-engine}
Des requêtes avancées sur les données stockées.

```typescript
const results = await storage.query({
  tags: { $in: ['important'] },
  created: { $gt: new Date('2024-01-01') }
});
```

### [Utilitaires de migration](./features/migration.md) {#migration-utilities}
Des outils pour faire migrer les données d’une version de schéma à l’autre.

> **Expérimental :** `MigrationManager` est exporté par `strata-storage`, mais c’est un utilitaire autonome, au niveau de l’adaptateur : il ne se configure **pas** par `StrataConfig` (il n’y a pas d’option `migrations` sur `new Strata(...)`). Il agit directement sur un adaptateur de stockage initialisé.

```typescript
import { MigrationManager, LocalStorageAdapter } from 'strata-storage';

const adapter = new LocalStorageAdapter();
await adapter.initialize();

const migrator = new MigrationManager();
migrator.register({
  version: 1,
  up: async (a) => { /* transform stored data via a.get/a.set/... */ },
});
await migrator.migrate(adapter, 1);
```

## Référence rapide {#quick-reference}

### Opérations de base {#basic-operations}

```typescript
// Register standard web adapters; operations initialize lazily.
const storage = defineStorage();

// Set data
await storage.set(key, value, options?);

// Get data
const value = await storage.get(key, options?);

// Remove data
await storage.remove(key, options?);

// Check existence
const exists = await storage.has(key, options?);

// Clear storage
await storage.clear(options?);

// Get all keys
const keys = await storage.keys(pattern?, options?);

// Get size info
const size = await storage.size(detailed?);
```

### Opérations avancées {#advanced-operations}

```typescript
// Query data
const results = await storage.query(condition, options?);

// Subscribe to changes
const unsubscribe = storage.subscribe(callback, options?);

// Export data
const exported = await storage.export(options?);

// Import data
await storage.import(data, options?);

// Get TTL
const ttl = await storage.getTTL(key, options?);

// Extend TTL
await storage.extendTTL(key, extension, options?);

// Make persistent
await storage.persist(key, options?);
```

### Fonctions utilitaires {#utility-functions}

```typescript
// Generate secure password
const password = storage.generatePassword(length?);

// Hash data
const hash = await storage.hash(data);

// Get available storage types
const types = storage.getAvailableStorageTypes();

// Get adapter capabilities
const capabilities = storage.getCapabilities(storage?);
```

## Intégration aux frameworks {#framework-integration}

- [Hooks React](../examples/frameworks/react.md)
- [Composables Vue](../examples/frameworks/vue.md)
- [Services Angular](../examples/frameworks/angular.md)

## Étapes suivantes {#next-steps}

- Lisez la documentation de l’[API de la classe Strata](./core/strata.md)
- Parcourez les [adaptateurs de stockage](./adapters/README.md)
- Découvrez les [fonctionnalités avancées](./features/encryption.md)
