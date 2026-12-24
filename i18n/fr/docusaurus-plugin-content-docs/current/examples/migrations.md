---
description: "Des exemples de migration Strata Storage : simple, avec retour arrière, par lots, sous condition, d’un adaptateur à l’autre, et de format de données."
---

# Exemples de migration

Des exemples de migration de données avec Strata Storage.

> Les migrations sont un outil expérimental au niveau de l’adaptateur (`MigrationManager`). Elles ne se configurent **pas** par `StrataConfig` ; vous les lancez explicitement sur un **adaptateur** de stockage initialisé. Voir l’[API de migration](../api/features/migration.md) et le [guide des migrations](../guides/features/migrations.md).

## Migration simple {#basic-migration}

```typescript
import { MigrationManager, LocalStorageAdapter } from 'strata-storage';
import type { Migration } from 'strata-storage';

const adapter = new LocalStorageAdapter();
await adapter.initialize();

const migrations: Migration[] = [
  {
    version: 1,
    up: async (a) => {
      const keys = await a.keys();
      const now = Date.now();

      for (const key of keys) {
        const record = await a.get<Record<string, unknown>>(key);
        if (record && record.value && !('created' in record.value)) {
          await a.set(key, {
            value: { ...record.value, created: now },
            created: record.created,
            updated: now,
          });
        }
      }
    },
  },
];

const manager = new MigrationManager();
migrations.forEach((m) => manager.register(m));

await manager.migrate(adapter, 1);
```

## Migration avec retour arrière {#migration-with-rollback}

```typescript
const migration: Migration = {
  version: 2,
  up: async (a) => {
    const keys = await a.keys(/^user:/);

    for (const key of keys) {
      const record = await a.get<{
        name: string;
        avatar?: string;
        email: string;
        phone?: string;
        settings?: unknown;
      }>(key);
      if (!record) continue;

      const old = record.value;
      await a.set(key, {
        value: {
          profile: { name: old.name, avatar: old.avatar },
          contact: { email: old.email, phone: old.phone },
          settings: old.settings ?? {},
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
        profile?: { name?: string; avatar?: string };
        contact?: { email?: string; phone?: string };
        settings?: unknown;
      }>(key);
      if (!record) continue;

      const updated = record.value;
      await a.set(key, {
        value: {
          name: updated.profile?.name,
          avatar: updated.profile?.avatar,
          email: updated.contact?.email,
          phone: updated.contact?.phone,
          settings: updated.settings,
        },
        created: record.created,
        updated: Date.now(),
      });
    }
  },
};
```

## Migration progressive (par lots) {#progressive-batched-migration}

Pour de grands volumes, traitez les clés par lots dans la migration afin de limiter la mémoire utilisée :

```typescript
const migrations: Migration[] = [
  {
    version: 1,
    up: async (a) => {
      const allKeys = (await a.keys()).filter((k) => k.startsWith('user:'));
      const batchSize = 100;

      for (let offset = 0; offset < allKeys.length; offset += batchSize) {
        const batch = allKeys.slice(offset, offset + batchSize);

        for (const key of batch) {
          const record = await a.get<Record<string, unknown>>(key);
          if (!record) continue;
          await a.set(key, {
            value: { ...record.value, roles: ['user'] },
            created: record.created,
            updated: Date.now(),
          });
        }

        console.log(`Migrated ${Math.min(offset + batchSize, allKeys.length)} items`);
      }
    },
  },
];
```

## Migration conditionnelle {#conditional-migration}

```typescript
function isCorrupted(data: unknown): boolean {
  return !data || typeof data !== 'object' || !('id' in (data as object));
}

function fixData(data: Record<string, unknown>): Record<string, unknown> {
  return {
    ...data,
    id: data.id ?? generateId(),
    repaired: true,
    repairedAt: Date.now(),
  };
}

const migrations: Migration[] = [
  {
    version: 3,
    up: async (a) => {
      const keys = await a.keys();

      for (const key of keys) {
        const record = await a.get<Record<string, unknown>>(key);
        if (record && isCorrupted(record.value)) {
          await a.set(key, {
            value: fixData(record.value),
            created: record.created,
            updated: Date.now(),
          });
          console.log(`Fixed corrupted data: ${key}`);
        }
      }
    },
  },
];
```

## Déplacer des données entre adaptateurs {#moving-data-between-adapters}

Chaque migration reçoit un seul adaptateur : déplacer des données entre deux stockages se fait donc directement, en lisant dans l’adaptateur source et en écrivant dans la destination :

```typescript
import { LocalStorageAdapter, IndexedDBAdapter } from 'strata-storage';

const source = new LocalStorageAdapter();
const target = new IndexedDBAdapter();
await source.initialize();
await target.initialize();

const keys = await source.keys();
console.log(`Migrating ${keys.length} items to IndexedDB`);

for (const key of keys) {
  const record = await source.get(key);
  if (record !== null) {
    await target.set(key, record);
    await source.remove(key);
  }
}
```

## Migration de format de données {#data-format-migration}

```typescript
const formatMigrations: Migration[] = [
  {
    version: 5,
    up: async (a) => {
      const keys = await a.keys();

      for (const key of keys) {
        const record = await a.get<{ created?: unknown; updated?: unknown }>(key);
        if (!record) continue;

        const value = { ...record.value };
        let changed = false;

        if (typeof value.created === 'number') {
          value.created = new Date(value.created).toISOString();
          changed = true;
        }
        if (typeof value.updated === 'number') {
          value.updated = new Date(value.updated).toISOString();
          changed = true;
        }

        if (changed) {
          await a.set(key, { value, created: record.created, updated: Date.now() });
        }
      }
    },
  },
];
```

## Un modèle de migration sûr {#safe-migration-pattern}

Prenez un instantané des données de l’adaptateur avant de migrer, et restaurez-le si la migration échoue :

```typescript
import { MigrationManager, StorageAdapter } from 'strata-storage';

async function runSafely(
  manager: MigrationManager,
  adapter: StorageAdapter,
  targetVersion: number,
) {
  // 1. Back up current data
  const keys = await adapter.keys();
  const backup: Array<[string, unknown]> = [];
  for (const key of keys) backup.push([key, await adapter.get(key)]);

  try {
    // 2. Run the migration
    await manager.migrate(adapter, targetVersion);
  } catch (error) {
    console.error('Migration failed, restoring backup:', error);

    // 3. Restore from backup
    for (const [key, record] of backup) {
      if (record !== null) await adapter.set(key, record as never);
    }
    throw error;
  }
}
```

## Voir aussi {#see-also}

- [API de migration](../api/features/migration.md)
- [Guide des migrations](../guides/features/migrations.md)
- [Synchronisation des données](./data-sync.md)
- [Configuration](./configuration.md)
