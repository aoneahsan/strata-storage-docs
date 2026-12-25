---
description: "Una guía de las migraciones de datos en Strata Storage: inicio rápido, la API, cómo escribir una migración con reversión y estrategias para tu esquema."
---

# Guía de migraciones

Cómo migrar datos y actualizar el esquema en Strata Storage.

> **Nota:** las migraciones son una utilidad **EXPERIMENTAL en el nivel del adaptador** (`MigrationManager`). **No** se configuran con `StrataConfig`: no hay una opción `migrations` en `new Strata(...)`. Las ejecutas de forma explícita sobre un **adaptador** de almacenamiento de bajo nivel (por ejemplo, `LocalStorageAdapter`, `IndexedDBAdapter`).

## Resumen {#overview}

`MigrationManager` es una utilidad pequeña e independiente para los cambios de esquema, las actualizaciones de formato y los cambios de versión. Registras migraciones y luego llamas a `migrate(adapter, targetVersion)` para subir o bajar los datos del adaptador hasta una versión de esquema. La versión actual se lleva internamente en la clave `__strata_version__`.

## Inicio rápido {#quick-start}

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

## La API {#the-api}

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

`MigrationManager` tiene exactamente dos métodos públicos:

- `register(migration)`: agrega una migración; el gestor las mantiene ordenadas por `version`.
- `migrate(adapter, targetVersion)`: ejecuta las migraciones necesarias para llegar a `targetVersion`, hacia arriba o hacia abajo.

Dentro de `up`/`down` trabajas con las operaciones básicas del adaptador: `get`, `set`, `remove`, `keys`, `has`, `clear`. Recuerda que `get(key)` devuelve un envoltorio `StorageValue` (`{ value, created, updated, ... }` o `null`), y que `set(key, value)` espera ese mismo envoltorio.

## Escribir migraciones {#writing-migrations}

### Migración básica {#basic-migration}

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

### Migración con reversión {#migration-with-rollback}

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

> `a.keys(pattern)` acepta una cadena o una `RegExp` para filtrar claves, lo que resulta útil para trabajar con una parte de los registros.

## Estrategias de migración {#migration-strategies}

### 1. Actualizaciones del esquema {#1-schema-updates}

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

### 2. Cambios de formato de los datos {#2-data-format-changes}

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

### 3. Mover datos entre adaptadores {#3-moving-data-between-adapters}

Como cada migración recibe un solo adaptador, mover datos entre dos almacenes se hace fuera del gestor: lee del adaptador de origen y escribe en el de destino:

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

## Manejo de errores {#error-handling}

`migrate()` ejecuta las migraciones una tras otra y guarda la versión después de cada paso correcto, así que un fallo detiene el proceso en la última versión completada. Envuelve la llamada y responde tú a los fallos:

```typescript
try {
  await manager.migrate(adapter, targetVersion);
} catch (error) {
  console.error('Migration failed:', error);
  // Restore from a snapshot/backup, then investigate before retrying.
}
```

Si una migración es reversible, puedes volver a una versión anterior que sabes que funciona:

```typescript
await manager.migrate(adapter, lastKnownGoodVersion);
```

## Probar migraciones {#testing-migrations}

Usa un adaptador en memoria para probar una migración de principio a fin sin tocar el almacenamiento real:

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

## Buenas prácticas {#best-practices}

### 1. Migraciones por pasos {#1-incremental-migrations}

```typescript
// Good: small, focused migrations
const migrations: Migration[] = [
  { version: 1, up: async (a) => { /* add created date */ } },
  { version: 2, up: async (a) => { /* add updated date */ } },
  { version: 3, up: async (a) => { /* add user roles */ } },
];

// Avoid: one giant migration that restructures everything at once.
```

### 2. Haz una copia antes de migrar {#2-back-up-before-migrating}

Toma una instantánea de los datos importantes antes de ejecutar migraciones, para poder restaurarlos si algo sale mal:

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

> Strata también incluye funciones opcionales de recuperación (`snapshot()` / `restore()`) en la clase `Strata`; consulta la [referencia de recuperación](../../api/features/recovery.md).

### 3. Vuelve a envolver los valores transformados {#3-re-wrap-transformed-values}

`get()` devuelve `{ value, created, updated, ... }`. Cuando transformes datos, crea un envoltorio nuevo para `set()` y conserva la marca `created` original donde importe:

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

## Ver también {#see-also}

- [Referencia de la API: migraciones](../../api/features/migration.md)
- [Guía de configuración](../../configuration.md)
- [Ejemplos de migraciones](../../examples/migrations.md)
