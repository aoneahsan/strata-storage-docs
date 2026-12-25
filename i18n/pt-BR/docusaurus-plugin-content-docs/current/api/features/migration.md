---
description: "A API de migração do Strata Storage: a interface Migration e a classe MigrationManager para mudanças de dados com versão, reversão e exemplos reais."
---

# API de migração

Ferramentas de migração e versionamento de dados para o seu esquema evoluir.

> **Nota:** as migrações são um **utilitário EXPERIMENTAL, no nível do adaptador** (`MigrationManager`). Elas **não** se configuram por `StrataConfig`; não existe opção `migrations` em `new Strata(...)`. Você as executa explicitamente sobre um **adaptador** de baixo nível (por exemplo, `LocalStorageAdapter`, `IndexedDBAdapter`).

## Visão geral {#overview}

Conforme o seu app evolui, a estrutura dos dados armazenados pode precisar mudar. A API de migração oferece uma ferramenta pequena e independente, `MigrationManager`, para passar os dados de formatos antigos para novos com segurança. Ela acompanha a versão atual do esquema internamente (sob a chave `__strata_version__`) e executa as migrações registradas necessárias para **subir** ou **descer** até uma versão de destino.

## Importar {#importing}

Tudo vem do ponto de entrada principal do pacote:

```typescript
import { MigrationManager, LocalStorageAdapter } from 'strata-storage';
import type { Migration } from 'strata-storage';
```

## A interface `Migration` {#the-migration-interface}

```typescript
interface Migration {
  version: number;
  up: (adapter: StorageAdapter) => Promise<void>;
  down?: (adapter: StorageAdapter) => Promise<void>;
}
```

- `version`: a versão do esquema que esta migração produz. As migrações rodam em ordem crescente ao subir e em ordem decrescente ao descer.
- `up`: aplica a migração. Recebe o `StorageAdapter` de baixo nível.
- `down`: migração inversa opcional, usada ao migrar para uma versão de destino menor.

Os callbacks `up`/`down` recebem um `StorageAdapter`; portanto, leem e gravam pelas primitivas do adaptador: `adapter.get(key)`, `adapter.set(key, value)`, `adapter.remove(key)`, `adapter.keys()`, `adapter.has(key)` e `adapter.clear()`. Note que `adapter.get(key)` retorna um envelope `StorageValue` (`{ value, created, updated, ... }` ou `null`), e que `adapter.set(key, value)` espera esse mesmo formato.

## A classe `MigrationManager` {#the-migrationmanager-class}

`MigrationManager` tem exatamente dois métodos públicos:

| Método | Descrição |
|--------|-------------|
| `register(migration: Migration): void` | Registra uma migração. As migrações ficam ordenadas por `version`. |
| `migrate(adapter: StorageAdapter, targetVersion: number): Promise<void>` | Migra os dados do adaptador, para cima ou para baixo, até `targetVersion`. |

```typescript
const manager = new MigrationManager();
manager.register(migration);
await manager.migrate(adapter, targetVersion);
```

`migrate()` lê a versão atual no adaptador, compara com `targetVersion` e:

- executa o `up()` de cada migração pendente em ordem crescente ao **subir**, ou
- executa o `down()` de cada migração em ordem decrescente ao **descer**.

Depois de cada etapa, grava a nova versão em `__strata_version__`. Se a versão atual já é igual a `targetVersion`, `migrate()` não faz nada.

## Preparar um adaptador {#setting-up-an-adapter}

`migrate()` trabalha sobre um adaptador inicializado, **não** sobre uma instância `Strata`:

```typescript
import { LocalStorageAdapter } from 'strata-storage';

const adapter = new LocalStorageAdapter();
await adapter.initialize();
```

Qualquer adaptador que implemente `StorageAdapter` serve: por exemplo, `IndexedDBAdapter`, `MemoryAdapter` ou um adaptador Capacitor.

## Definir e executar migrações {#defining-and-running-migrations}

### Migração básica {#basic-migration}

```typescript
import { MigrationManager, LocalStorageAdapter } from 'strata-storage';
import type { Migration } from 'strata-storage';

const adapter = new LocalStorageAdapter();
await adapter.initialize();

const manager = new MigrationManager();

manager.register({
  version: 1,
  up: async (a) => {
    // Add a default theme if none exists
    const theme = await a.get('theme');
    if (!theme) {
      await a.set('theme', { value: 'light', created: Date.now(), updated: Date.now() });
    }
  },
});

manager.register({
  version: 2,
  up: async (a) => {
    // Rename 'username' to a structured 'user' record
    const username = await a.get<string>('username');
    if (username) {
      await a.set('user', {
        value: { name: username.value },
        created: Date.now(),
        updated: Date.now(),
      });
      await a.remove('username');
    }
  },
});

// Migrate up to version 2 (runs v1 then v2 as needed)
await manager.migrate(adapter, 2);
```

### Migração com reversão {#migration-with-rollback}

Forneça uma função `down` para que a migração possa ser desfeita quando você migrar para uma versão menor:

```typescript
const migration: Migration = {
  version: 2,
  up: async (a) => {
    const username = await a.get<string>('username');
    if (username) {
      await a.set('user', {
        value: { name: username.value },
        created: Date.now(),
        updated: Date.now(),
      });
      await a.remove('username');
    }
  },
  down: async (a) => {
    const user = await a.get<{ name: string }>('user');
    if (user?.value?.name) {
      await a.set('username', {
        value: user.value.name,
        created: Date.now(),
        updated: Date.now(),
      });
      await a.remove('user');
    }
  },
};

manager.register(migration);

// Roll back to version 1 (runs v2's `down`)
await manager.migrate(adapter, 1);
```

## Exemplos reais {#real-world-examples}

### Migração de perfis de usuário {#user-profile-migration}

```typescript
import { MigrationManager, IndexedDBAdapter } from 'strata-storage';

const adapter = new IndexedDBAdapter();
await adapter.initialize();

const manager = new MigrationManager();

// Version 2: migrate flat username/email into a single user object
manager.register({
  version: 2,
  up: async (a) => {
    const username = await a.get<string>('username');
    const email = await a.get<string>('email');

    if (username || email) {
      await a.set('user', {
        value: {
          username: username?.value ?? '',
          email: email?.value ?? '',
          createdAt: Date.now(),
        },
        created: Date.now(),
        updated: Date.now(),
      });

      await a.remove('username');
      await a.remove('email');
    }
  },
  down: async (a) => {
    const user = await a.get<{ username: string; email: string }>('user');
    if (user) {
      const now = Date.now();
      await a.set('username', { value: user.value.username, created: now, updated: now });
      await a.set('email', { value: user.value.email, created: now, updated: now });
      await a.remove('user');
    }
  },
});

// Version 3: add user preferences
manager.register({
  version: 3,
  up: async (a) => {
    const user = await a.get<Record<string, unknown>>('user');
    if (user && !user.value.preferences) {
      await a.set('user', {
        value: {
          ...user.value,
          preferences: { theme: 'light', language: 'en', notifications: true },
        },
        created: user.created,
        updated: Date.now(),
      });
    }
  },
  down: async (a) => {
    const user = await a.get<Record<string, unknown>>('user');
    if (user?.value?.preferences) {
      const { preferences, ...rest } = user.value as Record<string, unknown>;
      await a.set('user', { value: rest, created: user.created, updated: Date.now() });
    }
  },
});

await manager.migrate(adapter, 3);
```

### Migração da estrutura de ajustes {#settings-structure-migration}

```typescript
// Migrate from flat settings to a nested structure
manager.register({
  version: 2,
  up: async (a) => {
    const theme = await a.get<string>('setting_theme');
    const lang = await a.get<string>('setting_language');
    const notifications = await a.get<boolean>('setting_notifications');

    await a.set('settings', {
      value: {
        appearance: { theme: theme?.value ?? 'light' },
        locale: { language: lang?.value ?? 'en' },
        notifications: { enabled: notifications?.value ?? true },
      },
      created: Date.now(),
      updated: Date.now(),
    });

    await a.remove('setting_theme');
    await a.remove('setting_language');
    await a.remove('setting_notifications');
  },
  down: async (a) => {
    const settings = await a.get<{
      appearance?: { theme?: string };
      locale?: { language?: string };
      notifications?: { enabled?: boolean };
    }>('settings');

    if (settings) {
      const now = Date.now();
      await a.set('setting_theme', { value: settings.value.appearance?.theme, created: now, updated: now });
      await a.set('setting_language', { value: settings.value.locale?.language, created: now, updated: now });
      await a.set('setting_notifications', { value: settings.value.notifications?.enabled, created: now, updated: now });
      await a.remove('settings');
    }
  },
});
```

### Migração de tipos de dados {#data-type-migration}

```typescript
// Convert date strings to timestamps across all task records
manager.register({
  version: 2,
  up: async (a) => {
    const keys = await a.keys();

    for (const key of keys) {
      if (!key.startsWith('task:')) continue;

      const record = await a.get<{ dueDate?: unknown; createdAt?: unknown }>(key);
      if (!record) continue;

      const task = { ...record.value };
      let changed = false;

      if (typeof task.dueDate === 'string') {
        task.dueDate = new Date(task.dueDate).getTime();
        changed = true;
      }
      if (typeof task.createdAt === 'string') {
        task.createdAt = new Date(task.createdAt).getTime();
        changed = true;
      }

      if (changed) {
        await a.set(key, { value: task, created: record.created, updated: Date.now() });
      }
    }
  },
});
```

### Migração de namespace {#namespace-migration}

```typescript
// Add namespacing to keys
manager.register({
  version: 2,
  up: async (a) => {
    const keyMapping: Record<string, string> = {
      theme: 'app:theme',
      language: 'app:language',
      token: 'auth:token',
      user: 'auth:user',
    };

    for (const [oldKey, newKey] of Object.entries(keyMapping)) {
      const record = await a.get(oldKey);
      if (record !== null) {
        await a.set(newKey, record);
        await a.remove(oldKey);
      }
    }
  },
  down: async (a) => {
    const keyMapping: Record<string, string> = {
      'app:theme': 'theme',
      'app:language': 'language',
      'auth:token': 'token',
      'auth:user': 'user',
    };

    for (const [newKey, oldKey] of Object.entries(keyMapping)) {
      const record = await a.get(newKey);
      if (record !== null) {
        await a.set(oldKey, record);
        await a.remove(newKey);
      }
    }
  },
});
```

## Boas práticas {#best-practices}

1. **Numere em sequência**: comece em 1 e aumente de 1 em 1.
2. **Inicialize o adaptador primeiro**: chame `await adapter.initialize()` antes de `migrate()`.
3. **Preveja a reversão**: implemente `down` sempre que uma migração puder ser desfeita.
4. **Mantenha o envelope**: lembre que `get()` retorna `{ value, created, updated }` e `set()` espera o mesmo formato; coloque de novo no envelope o valor transformado.
5. **Faça backup dos dados**: tire um snapshot dos dados críticos antes de executar migrações (veja `snapshot()`/`restore()` nos recursos de recuperação).
6. **Mantenha as migrações pequenas**: uma mudança precisa por versão é mais fácil de testar e de desfazer.
7. **As migrações são experimentais**: teste a fundo com dados reais do adaptador antes de contar com elas em produção.

## Veja também {#see-also}

- [API de consultas](./query.md)
- [API de criptografia](./encryption.md)
- [API de TTL](./ttl.md)
- [Guia de migrações](../../guides/features/migrations.md)
- [Exemplos de migração](../../examples/migrations.md)
