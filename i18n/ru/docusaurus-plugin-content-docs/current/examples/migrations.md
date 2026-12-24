---
description: "Примеры миграции в Strata Storage: простая миграция, с откатом, по частям и по условию, перенос данных между адаптерами и смена формата значений."
---

# Примеры миграции

Примеры миграции данных в Strata Storage.

> Миграции — экспериментальная утилита уровня адаптера (`MigrationManager`). Через `StrataConfig` они **не** настраиваются; вы запускаете их явно на инициализированном **адаптере** хранилища. См. [API миграции](../api/features/migration.md) и [руководство по миграциям](../guides/features/migrations.md).

## Простая миграция {#basic-migration}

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

## Миграция с откатом {#migration-with-rollback}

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

## Постепенная миграция (по частям) {#progressive-batched-migration}

Большой набор данных обрабатывайте внутри миграции частями, чтобы расход памяти оставался ограниченным:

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

## Миграция по условию {#conditional-migration}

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

## Перенос данных между адаптерами {#moving-data-between-adapters}

Каждая миграция получает один адаптер, поэтому между двумя хранилищами данные переносят напрямую: прочитайте из исходного адаптера и запишите в целевой:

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

## Смена формата данных {#data-format-migration}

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

## Безопасная миграция {#safe-migration-pattern}

Перед миграцией снимите данные адаптера и восстановите их, если миграция не удалась:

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

## См. также {#see-also}

- [API миграции](../api/features/migration.md)
- [Руководство по миграции](../guides/features/migrations.md)
- [Синхронизация данных](./data-sync.md)
- [Конфигурация](./configuration.md)
