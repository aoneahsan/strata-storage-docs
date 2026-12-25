---
description: "La API de migración de Strata Storage: la interfaz Migration y la clase MigrationManager para cambios de datos por versión, con reversión y ejemplos reales."
---

# API de migración

Utilidades de migración y versionado de datos para que tu esquema de almacenamiento evolucione.

> **Nota:** las migraciones son una utilidad **EXPERIMENTAL en el nivel del adaptador** (`MigrationManager`). **No** se configuran con `StrataConfig`: no hay una opción `migrations` en `new Strata(...)`. Las ejecutas de forma explícita sobre un **adaptador** de almacenamiento de bajo nivel (por ejemplo, `LocalStorageAdapter`, `IndexedDBAdapter`).

## Resumen {#overview}

A medida que tu aplicación evoluciona, quizá tengas que cambiar la estructura de los datos guardados. La API de migración ofrece una herramienta pequeña e independiente, `MigrationManager`, para pasar los datos de formatos antiguos a nuevos con seguridad. Lleva internamente la versión actual del esquema (en la clave `__strata_version__`) y ejecuta las migraciones registradas que hacen falta para **subir** o **bajar** hasta una versión de destino.

## Importación {#importing}

Todo se publica en la entrada principal del paquete:

```typescript
import { MigrationManager, LocalStorageAdapter } from 'strata-storage';
import type { Migration } from 'strata-storage';
```

## La interfaz `Migration` {#the-migration-interface}

```typescript
interface Migration {
  version: number;
  up: (adapter: StorageAdapter) => Promise<void>;
  down?: (adapter: StorageAdapter) => Promise<void>;
}
```

- `version`: la versión del esquema que produce esta migración. Las migraciones se ejecutan en orden ascendente al subir de versión y en orden descendente al bajar.
- `up`: aplica la migración. Recibe el `StorageAdapter` de bajo nivel.
- `down`: migración inversa opcional, que se usa al pasar a una versión de destino menor.

Las funciones `up`/`down` reciben un `StorageAdapter`, así que leen y escriben con las operaciones básicas del adaptador: `adapter.get(key)`, `adapter.set(key, value)`, `adapter.remove(key)`, `adapter.keys()`, `adapter.has(key)` y `adapter.clear()`. Ten en cuenta que `adapter.get(key)` devuelve un envoltorio `StorageValue` (`{ value, created, updated, ... }` o `null`), y que `adapter.set(key, value)` espera ese mismo envoltorio.

## La clase `MigrationManager` {#the-migrationmanager-class}

`MigrationManager` tiene exactamente dos métodos públicos:

| Método | Descripción |
|--------|-------------|
| `register(migration: Migration): void` | Registra una migración. Las migraciones se mantienen ordenadas por `version`. |
| `migrate(adapter: StorageAdapter, targetVersion: number): Promise<void>` | Sube o baja los datos del adaptador hasta `targetVersion`. |

```typescript
const manager = new MigrationManager();
manager.register(migration);
await manager.migrate(adapter, targetVersion);
```

`migrate()` lee la versión actual del adaptador, la compara con `targetVersion` y:

- ejecuta el `up()` de cada migración pendiente en orden ascendente al **subir**, o
- ejecuta el `down()` de cada migración en orden descendente al **bajar**.

Después de cada paso guarda la versión nueva en `__strata_version__`. Si la versión actual ya es igual a `targetVersion`, `migrate()` no hace nada.

## Preparar un adaptador {#setting-up-an-adapter}

`migrate()` trabaja sobre un adaptador inicializado, **no** sobre una instancia `Strata`:

```typescript
import { LocalStorageAdapter } from 'strata-storage';

const adapter = new LocalStorageAdapter();
await adapter.initialize();
```

Sirve cualquier adaptador que implemente `StorageAdapter`, como `IndexedDBAdapter`, `MemoryAdapter` o un adaptador de Capacitor.

## Definir y ejecutar migraciones {#defining-and-running-migrations}

### Migración básica {#basic-migration}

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

### Migración con reversión {#migration-with-rollback}

Proporciona una función `down` para poder revertir la migración cuando bajes a una versión de destino menor:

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

## Ejemplos de casos reales {#real-world-examples}

### Migración de un perfil de usuario {#user-profile-migration}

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

### Migración de la estructura de los ajustes {#settings-structure-migration}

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

### Migración de tipos de datos {#data-type-migration}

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

### Migración de espacio de nombres {#namespace-migration}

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

## Buenas prácticas {#best-practices}

1. **Numera las versiones en orden**: empieza en 1 y suma 1 cada vez.
2. **Inicializa primero el adaptador**: llama a `await adapter.initialize()` antes de `migrate()`.
3. **Ofrece una reversión**: implementa `down` siempre que una migración sea reversible.
4. **Conserva el envoltorio**: recuerda que `get()` devuelve `{ value, created, updated }` y que `set()` espera esa misma forma; vuelve a envolver el valor transformado.
5. **Haz una copia de los datos**: toma una instantánea de los datos importantes antes de ejecutar migraciones (consulta `snapshot()`/`restore()` en las funciones de recuperación).
6. **Haz migraciones pequeñas**: un solo cambio por versión es más fácil de probar y de revertir.
7. **Las migraciones son experimentales**: pruébalas a fondo con datos reales del adaptador antes de depender de ellas en producción.

## Ver también {#see-also}

- [API de consultas](./query.md)
- [API de cifrado](./encryption.md)
- [API de TTL](./ttl.md)
- [Guía de migraciones](../../guides/features/migrations.md)
- [Ejemplos de migraciones](../../examples/migrations.md)
