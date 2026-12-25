---
description: "Un guide des migrations de données Strata Storage : démarrage, API, écrire une migration avec retour arrière, et stratégies pour schémas et formats."
---

# Guide des migrations

Comment mettre en place des migrations de données et des mises à jour de schéma avec Strata Storage.

> **Note :** les migrations sont un **utilitaire EXPÉRIMENTAL, au niveau de l’adaptateur** (`MigrationManager`). Elles ne se configurent **pas** par `StrataConfig` : il n’y a pas d’option `migrations` sur `new Strata(...)`. Vous les lancez explicitement sur un **adaptateur** de stockage de bas niveau (par exemple `LocalStorageAdapter`, `IndexedDBAdapter`).

## Vue d’ensemble {#overview}

`MigrationManager` est un petit outil autonome pour les changements de schéma, les mises à jour de format et les montées de version. Vous enregistrez des migrations, puis appelez `migrate(adapter, targetVersion)` pour amener les données de l’adaptateur vers une version de schéma, en avant ou en arrière. La version actuelle est suivie en interne sous la clé `__strata_version__`.

## Démarrage rapide {#quick-start}

```typescript
import { MigrationManager, LocalStorageAdapter } from 'strata-storage';
import type { Migration } from 'strata-storage';

// 1. Create and initialize a storage adapter
const adapter = new LocalStorageAdapter();
await adapter.initialize();

// 2. Define migrations
const migrations: Migration[] = [
  {
    version: 1,
    up: async (a) => {
      // Add a default role to every user record
      const keys = await a.keys();
      for (const key of keys) {
        if (!key.startsWith('user:')) continue;
        const record = await a.get<Record<string, unknown>>(key);
        if (record) {
          await a.set(key, {
            value: { ...record.value, roles: ['user'] },
            created: record.created,
            updated: Date.now(),
          });
        }
      }
    },
  },
];

// 3. Register and run
const manager = new MigrationManager();
migrations.forEach((m) => manager.register(m));
await manager.migrate(adapter, 1);
```

## L’API {#the-api}

```typescript
interface Migration {
  version: number;
  up: (adapter: StorageAdapter) => Promise<void>;
  down?: (adapter: StorageAdapter) => Promise<void>;
}

class MigrationManager {
  register(migration: Migration): void;
  migrate(adapter: StorageAdapter, targetVersion: number): Promise<void>;
}
```

`MigrationManager` a exactement deux méthodes publiques :

- `register(migration)` : ajoute une migration ; le gestionnaire les garde triées par `version`.
- `migrate(adapter, targetVersion)` : lance les migrations nécessaires pour atteindre `targetVersion`, en avant ou en arrière.

Dans `up`/`down`, vous travaillez avec les primitives de l’adaptateur : `get`, `set`, `remove`, `keys`, `has`, `clear`. N’oubliez pas que `get(key)` renvoie une enveloppe `StorageValue` (`{ value, created, updated, ... }` ou `null`), et que `set(key, value)` attend la même forme.

## Écrire des migrations {#writing-migrations}

### Migration simple {#basic-migration}

```typescript
const migration: Migration = {
  version: 2,
  up: async (a) => {
    const keys = await a.keys();
    const now = Date.now();

    for (const key of keys) {
      const record = await a.get<Record<string, unknown>>(key);
      if (record && typeof record.value === 'object') {
        await a.set(key, {
          value: { ...record.value, createdAt: now, updatedAt: now },
          created: record.created,
          updated: now,
        });
      }
    }
  },
};
```

### Migration avec retour arrière {#migration-with-rollback}

```typescript
const migration: Migration = {
  version: 3,
  up: async (a) => {
    const keys = await a.keys(/^user:/);

    for (const key of keys) {
      const record = await a.get<{ name: string; email: string; phone: string }>(key);
      if (!record) continue;

      // Old: { name, email, phone } → New: { profile, contact }
      await a.set(key, {
        value: {
          profile: { name: record.value.name },
          contact: { email: record.value.email, phone: record.value.phone },
        },
        created: record.created,
        updated: Date.now(),
      });
    }
  },
  down: async (a) => {
    const keys = await a.keys(/^user:/);

    for (const key of keys) {
      const record = await a.get<{
        profile?: { name?: string };
        contact?: { email?: string; phone?: string };
      }>(key);
      if (!record) continue;

      // Revert to old structure
      await a.set(key, {
        value: {
          name: record.value.profile?.name,
          email: record.value.contact?.email,
          phone: record.value.contact?.phone,
        },
        created: record.created,
        updated: Date.now(),
      });
    }
  },
};
```

> `a.keys(pattern)` accepte une chaîne ou une `RegExp` pour filtrer les clés, ce qui est pratique pour viser une partie des enregistrements.

## Stratégies de migration {#migration-strategies}

### 1. Mises à jour de schéma {#1-schema-updates}

```typescript
const schemaMigrations: Migration[] = [
  {
    version: 1,
    up: async (a) => {
      // Record an initial schema marker
      await a.set('_schema', { value: { version: 1 }, created: Date.now(), updated: Date.now() });
    },
  },
  {
    version: 2,
    up: async (a) => {
      const keys = await a.keys(/^user:/);
      for (const key of keys) {
        const record = await a.get<Record<string, unknown>>(key);
        if (!record) continue;
        await a.set(key, {
          value: {
            ...record.value,
            preferences: { theme: 'light', notifications: true, language: 'en' },
          },
          created: record.created,
          updated: Date.now(),
        });
      }
    },
  },
];
```

### 2. Changements de format {#2-data-format-changes}

```typescript
const formatMigrations: Migration[] = [
  {
    version: 4,
    up: async (a) => {
      const keys = await a.keys();
      for (const key of keys) {
        const record = await a.get<{ created?: number; updated?: number }>(key);
        if (!record) continue;

        const value = { ...record.value };
        if (typeof value.created === 'number') value.created = new Date(value.created).toISOString() as never;
        if (typeof value.updated === 'number') value.updated = new Date(value.updated).toISOString() as never;

        await a.set(key, { value, created: record.created, updated: Date.now() });
      }
    },
  },
  {
    version: 5,
    up: async (a) => {
      const keys = await a.keys(/^user:/);
      for (const key of keys) {
        const record = await a.get<{ phone?: string }>(key);
        if (!record?.value?.phone) continue;

        const normalized = record.value.phone
          .replace(/[^\d+]/g, '') // Remove non-digits except +
          .replace(/^00/, '+'); // Convert 00 to +

        await a.set(key, {
          value: { ...record.value, phone: normalized },
          created: record.created,
          updated: Date.now(),
        });
      }
    },
  },
];
```

### 3. Déplacer des données entre adaptateurs {#3-moving-data-between-adapters}

Chaque migration reçoit un seul adaptateur : déplacer des données entre deux stockages se fait donc hors du gestionnaire, en lisant dans l’adaptateur source et en écrivant dans la destination :

```typescript
import { LocalStorageAdapter, IndexedDBAdapter } from 'strata-storage';

const source = new LocalStorageAdapter();
const target = new IndexedDBAdapter();
await source.initialize();
await target.initialize();

const keys = await source.keys();
for (const key of keys) {
  const record = await source.get(key);
  if (record !== null) {
    await target.set(key, record);
    await source.remove(key);
  }
}
```

## Traitement des erreurs {#error-handling}

`migrate()` lance les migrations l’une après l’autre et enregistre la version après chaque étape réussie : un échec arrête donc le processus à la dernière version terminée. Entourez l’appel et réagissez vous-même aux échecs :

```typescript
try {
  await manager.migrate(adapter, targetVersion);
} catch (error) {
  console.error('Migration failed:', error);
  // Restore from a snapshot/backup, then investigate before retrying.
}
```

Si une migration est réversible, vous pouvez revenir à une version connue comme bonne :

```typescript
await manager.migrate(adapter, lastKnownGoodVersion);
```

## Tester les migrations {#testing-migrations}

Utilisez un adaptateur en mémoire pour exécuter une migration de bout en bout sans toucher au vrai stockage :

```typescript
import { MigrationManager, MemoryAdapter } from 'strata-storage';

async function testMigration(migration: Migration) {
  const adapter = new MemoryAdapter();
  await adapter.initialize();

  // Seed test data
  await adapter.set('user:1', {
    value: { name: 'Ada', email: 'ada@example.com', phone: '555-0100' },
    created: Date.now(),
    updated: Date.now(),
  });

  const manager = new MigrationManager();
  manager.register(migration);

  // Run up
  await manager.migrate(adapter, migration.version);
  // ...assert the migrated shape via adapter.get(...)

  // Run down (if reversible)
  if (migration.down) {
    await manager.migrate(adapter, migration.version - 1);
    // ...assert the rolled-back shape
  }

  await adapter.clear();
}
```

## Bonnes pratiques {#best-practices}

### 1. Migrations progressives {#1-incremental-migrations}

```typescript
// Good: small, focused migrations
const migrations: Migration[] = [
  { version: 1, up: async (a) => { /* add created date */ } },
  { version: 2, up: async (a) => { /* add updated date */ } },
  { version: 3, up: async (a) => { /* add user roles */ } },
];

// Avoid: one giant migration that restructures everything at once.
```

### 2. Sauvegarder avant de migrer {#2-back-up-before-migrating}

Prenez un instantané des données critiques avant de lancer les migrations, pour pouvoir les restaurer en cas de problème :

```typescript
const keys = await adapter.keys();
const backup: Record<string, unknown> = {};
for (const key of keys) backup[key] = await adapter.get(key);

try {
  await manager.migrate(adapter, targetVersion);
} catch (error) {
  // Restore from `backup`
  for (const [key, record] of Object.entries(backup)) {
    if (record !== null) await adapter.set(key, record as never);
  }
  throw error;
}
```

> Strata fournit aussi, à la demande, des fonctions de reprise après incident (`snapshot()` / `restore()`) au niveau de `Strata` ; voir la [référence de la récupération](../../api/features/recovery.md).

### 3. Remettre les valeurs transformées dans une enveloppe {#3-re-wrap-transformed-values}

`get()` renvoie `{ value, created, updated, ... }`. Quand vous transformez des données, construisez une enveloppe neuve pour `set()` et gardez l’horodatage `created` d’origine là où il compte :

```typescript
const record = await adapter.get(key);
if (record) {
  await adapter.set(key, {
    value: transform(record.value),
    created: record.created,
    updated: Date.now(),
  });
}
```

## Voir aussi {#see-also}

- [Référence de l’API : migrations](../../api/features/migration.md)
- [Guide de configuration](../../configuration.md)
- [Exemples de migration](../../examples/migrations.md)
