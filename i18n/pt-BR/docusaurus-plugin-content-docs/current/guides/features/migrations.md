---
description: "Um guia das migrações de dados do Strata Storage: início rápido, a API, escrever uma migração com reversão e estratégias para esquemas e formatos."
---

# Guia de migrações

Como implementar migrações de dados e atualizações de esquema no Strata Storage.

> **Nota:** as migrações são um **utilitário EXPERIMENTAL, no nível do adaptador** (`MigrationManager`). Elas **não** se configuram por `StrataConfig`; não existe opção `migrations` em `new Strata(...)`. Você as executa explicitamente sobre um **adaptador** de baixo nível (por exemplo, `LocalStorageAdapter`, `IndexedDBAdapter`).

## Visão geral {#overview}

`MigrationManager` é um utilitário pequeno e independente para mudanças de esquema, atualizações de formato e trocas de versão. Você registra as migrações e depois chama `migrate(adapter, targetVersion)` para levar os dados do adaptador, para cima ou para baixo, até uma versão de destino. A versão atual é acompanhada internamente sob a chave `__strata_version__`.

## Início rápido {#quick-start}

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

## A API {#the-api}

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

`MigrationManager` tem exatamente dois métodos públicos:

- `register(migration)`: adiciona uma migração; o gerenciador as mantém ordenadas por `version`.
- `migrate(adapter, targetVersion)`: executa as migrações necessárias para chegar a `targetVersion`, subindo ou descendo.

Dentro de `up`/`down`, você trabalha com as primitivas do adaptador: `get`, `set`, `remove`, `keys`, `has`, `clear`. Lembre que `get(key)` retorna um envelope `StorageValue` (`{ value, created, updated, ... }` ou `null`) e que `set(key, value)` espera esse mesmo formato.

## Escrever migrações {#writing-migrations}

### Migração básica {#basic-migration}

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

### Migração com reversão {#migration-with-rollback}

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

> `a.keys(pattern)` aceita uma string ou uma `RegExp` para filtrar as chaves, útil para tratar só uma parte dos registros.

## Estratégias de migração {#migration-strategies}

### 1. Atualizações de esquema {#1-schema-updates}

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

### 2. Mudanças de formato dos dados {#2-data-format-changes}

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

### 3. Mover dados entre adaptadores {#3-moving-data-between-adapters}

Como cada migração recebe um só adaptador, mover dados entre dois armazenamentos é feito fora do gerenciador: leia do adaptador de origem e grave no de destino:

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

## Tratamento de erros {#error-handling}

`migrate()` executa as migrações em sequência e grava a versão depois de cada etapa bem-sucedida; assim, uma falha para o processo na última versão concluída. Envolva a chamada e reaja você mesmo às falhas:

```typescript
try {
  await manager.migrate(adapter, targetVersion);
} catch (error) {
  console.error('Migration failed:', error);
  // Restore from a snapshot/backup, then investigate before retrying.
}
```

Se uma migração pode ser desfeita, você consegue voltar a uma versão que sabe que funciona:

```typescript
await manager.migrate(adapter, lastKnownGoodVersion);
```

## Testar as migrações {#testing-migrations}

Use um adaptador em memória para exercitar uma migração de ponta a ponta sem tocar no armazenamento real:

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

## Boas práticas {#best-practices}

### 1. Migrações incrementais {#1-incremental-migrations}

```typescript
// Good: small, focused migrations
const migrations: Migration[] = [
  { version: 1, up: async (a) => { /* add created date */ } },
  { version: 2, up: async (a) => { /* add updated date */ } },
  { version: 3, up: async (a) => { /* add user roles */ } },
];

// Avoid: one giant migration that restructures everything at once.
```

### 2. Fazer backup antes de migrar {#2-back-up-before-migrating}

Tire um snapshot dos dados críticos antes de executar migrações, para poder restaurar se algo der errado:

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

> O Strata também inclui recursos opcionais de recuperação de desastres (`snapshot()` / `restore()`) no nível de `Strata`; veja a [referência de recuperação](../../api/features/recovery.md).

### 3. Recriar o envelope dos valores transformados {#3-re-wrap-transformed-values}

`get()` retorna `{ value, created, updated, ... }`. Ao transformar dados, monte um novo envelope para `set()` e mantenha o `created` original onde isso importa:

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

## Veja também {#see-also}

- [Referência da API: migrações](../../api/features/migration.md)
- [Guia de configuração](../../configuration.md)
- [Exemplos de migração](../../examples/migrations.md)
