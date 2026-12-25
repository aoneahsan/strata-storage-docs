---
description: "Руководство по миграции данных в Strata Storage: быстрый старт, API, как написать миграцию с откатом и стратегии для обновления схемы и смены формата."
---

# Руководство по миграциям

Как переносить данные и обновлять схему в Strata Storage.

> **Примечание:** миграции — **ЭКСПЕРИМЕНТАЛЬНАЯ утилита уровня адаптера** (`MigrationManager`). Через `StrataConfig` они **не** настраиваются: опции `migrations` у `new Strata(...)` нет. Вы запускаете их явно на низкоуровневом **адаптере** хранилища (например, `LocalStorageAdapter`, `IndexedDBAdapter`).

## Обзор {#overview}

`MigrationManager` — небольшой самостоятельный помощник для изменений схемы данных, смены формата и перехода между версиями. Вы регистрируете миграции, а затем вызываете `migrate(adapter, targetVersion)`, чтобы перевести данные адаптера вверх или вниз к целевой версии схемы. Текущая версия хранится внутри под ключом `__strata_version__`.

## Быстрый старт {#quick-start}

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

## Описание API {#the-api}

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

У `MigrationManager` ровно два публичных метода:

- `register(migration)` — добавляет миграцию; менеджер держит их отсортированными по `version`.
- `migrate(adapter, targetVersion)` — выполняет миграции, нужные для перехода к `targetVersion`, вверх или вниз.

Внутри `up`/`down` вы работаете с базовыми методами адаптера: `get`, `set`, `remove`, `keys`, `has`, `clear`. Помните, что `get(key)` возвращает обёртку `StorageValue` (`{ value, created, updated, ... }` или `null`), а `set(key, value)` ждёт обёртку той же формы.

## Как писать миграции {#writing-migrations}

### Простая миграция {#basic-migration}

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

### Миграция с откатом {#migration-with-rollback}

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

> `a.keys(pattern)` принимает строку или `RegExp` для отбора ключей: так удобно обработать только часть записей.

## Стратегии миграции {#migration-strategies}

### 1. Обновление схемы {#1-schema-updates}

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

### 2. Смена формата данных {#2-data-format-changes}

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

### 3. Перенос данных между адаптерами {#3-moving-data-between-adapters}

Каждая миграция получает один адаптер, поэтому между двумя хранилищами данные переносят вне менеджера: прочитайте из исходного адаптера и запишите в целевой:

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

## Обработка ошибок {#error-handling}

`migrate()` выполняет миграции по очереди и сохраняет версию после каждого успешного шага, поэтому при сбое процесс останавливается на последней завершённой версии. Оберните вызов и обработайте сбой сами:

```typescript
try {
  await manager.migrate(adapter, targetVersion);
} catch (error) {
  console.error('Migration failed:', error);
  // Restore from a snapshot/backup, then investigate before retrying.
}
```

Если миграцию можно обратить, вернитесь вниз, к версии, которая точно работала:

```typescript
await manager.migrate(adapter, lastKnownGoodVersion);
```

## Проверка миграций {#testing-migrations}

Адаптер в памяти позволяет пройти миграцию от начала до конца, не трогая настоящее хранилище:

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

## Рекомендации {#best-practices}

### 1. Небольшие шаги {#1-incremental-migrations}

```typescript
// Good: small, focused migrations
const migrations: Migration[] = [
  { version: 1, up: async (a) => { /* add created date */ } },
  { version: 2, up: async (a) => { /* add updated date */ } },
  { version: 3, up: async (a) => { /* add user roles */ } },
];

// Avoid: one giant migration that restructures everything at once.
```

### 2. Резервная копия до миграции {#2-back-up-before-migrating}

Перед миграцией снимите важные данные, чтобы их можно было восстановить, если что-то пойдёт не так:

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

> На уровне `Strata` есть и подключаемые средства аварийного восстановления (`snapshot()` / `restore()`), см. [справочник по восстановлению](../../api/features/recovery.md).

### 3. Обёртка для преобразованных значений {#3-re-wrap-transformed-values}

`get()` возвращает `{ value, created, updated, ... }`. Преобразуя данные, соберите для `set()` новую обёртку и там, где это важно, сохраните исходную отметку `created`:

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

## См. также {#see-also}

- [Справочник API: миграции](../../api/features/migration.md)
- [Руководство по конфигурации](../../configuration.md)
- [Примеры миграции](../../examples/migrations.md)
