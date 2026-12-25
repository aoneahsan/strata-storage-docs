---
description: "API миграции Strata Storage: интерфейс Migration и класс MigrationManager для изменения данных по версиям, с откатом и примерами из реальных задач."
---

# API миграции

Утилиты миграции и версий данных для схемы, которая меняется со временем.

> **Примечание:** миграции — **ЭКСПЕРИМЕНТАЛЬНАЯ утилита уровня адаптера** (`MigrationManager`). Через `StrataConfig` они **не** настраиваются: опции `migrations` у `new Strata(...)` нет. Вы запускаете их явно на низкоуровневом **адаптере** хранилища (например, `LocalStorageAdapter`, `IndexedDBAdapter`).

## Обзор {#overview}

По мере развития приложения структура сохранённых данных может измениться. Для этого в API миграции есть небольшой самостоятельный инструмент, `MigrationManager`: он безопасно переводит данные из старого формата в новый. Текущую версию схемы он хранит сам (под ключом `__strata_version__`) и выполняет зарегистрированные миграции, нужные, чтобы перейти **вверх** или **вниз** к целевой версии.

## Импорт {#importing}

Всё поставляется из основной точки входа пакета:

```typescript
import { MigrationManager, LocalStorageAdapter } from 'strata-storage';
import type { Migration } from 'strata-storage';
```

## Интерфейс `Migration` {#the-migration-interface}

```typescript
interface Migration {
  version: number;
  up: (adapter: StorageAdapter) => Promise<void>;
  down?: (adapter: StorageAdapter) => Promise<void>;
}
```

- `version` — версия схемы, которая получается после этой миграции. При переходе вверх миграции идут по возрастанию, при переходе вниз — по убыванию.
- `up` — применяет миграцию. Получает низкоуровневый `StorageAdapter`.
- `down` — необязательная обратная миграция для перехода к более низкой версии.

Колбэки `up`/`down` получают `StorageAdapter`, поэтому читают и пишут через его базовые методы: `adapter.get(key)`, `adapter.set(key, value)`, `adapter.remove(key)`, `adapter.keys()`, `adapter.has(key)` и `adapter.clear()`. Учтите: `adapter.get(key)` возвращает обёртку `StorageValue` (`{ value, created, updated, ... }` или `null`), и `adapter.set(key, value)` ждёт обёртку той же формы.

## Класс `MigrationManager` {#the-migrationmanager-class}

У `MigrationManager` ровно два публичных метода:

| Метод | Описание |
|--------|-------------|
| `register(migration: Migration): void` | Регистрирует миграцию. Миграции хранятся отсортированными по `version`. |
| `migrate(adapter: StorageAdapter, targetVersion: number): Promise<void>` | Переводит данные адаптера вверх или вниз к `targetVersion`. |

```typescript
const manager = new MigrationManager();
manager.register(migration);
await manager.migrate(adapter, targetVersion);
```

`migrate()` читает из адаптера текущую версию, сравнивает её с `targetVersion` и:

- при движении **вверх** выполняет `up()` каждой ожидающей миграции по возрастанию, или
- при движении **вниз** выполняет `down()` каждой миграции по убыванию.

После каждого шага новая версия сохраняется под `__strata_version__`. Если текущая версия уже равна `targetVersion`, `migrate()` ничего не делает.

## Подготовка адаптера {#setting-up-an-adapter}

`migrate()` работает с инициализированным адаптером, а **не** с экземпляром `Strata`:

```typescript
import { LocalStorageAdapter } from 'strata-storage';

const adapter = new LocalStorageAdapter();
await adapter.initialize();
```

Подойдёт любой адаптер, который реализует `StorageAdapter`: например, `IndexedDBAdapter`, `MemoryAdapter` или адаптер Capacitor.

## Описание и запуск миграций {#defining-and-running-migrations}

### Простая миграция {#basic-migration}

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

### Миграция с откатом {#migration-with-rollback}

Добавьте функцию `down`, чтобы миграцию можно было отменить при переходе к более низкой версии:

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

## Примеры из практики {#real-world-examples}

### Миграция профиля пользователя {#user-profile-migration}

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

### Миграция структуры настроек {#settings-structure-migration}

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

### Миграция типа данных {#data-type-migration}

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

### Миграция пространства имён {#namespace-migration}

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

## Рекомендации {#best-practices}

1. **Нумеруйте версии подряд**: начните с 1 и увеличивайте на 1.
2. **Сначала инициализируйте адаптер**: вызовите `await adapter.initialize()` до `migrate()`.
3. **Предусмотрите откат**: реализуйте `down`, если миграцию можно обратить.
4. **Сохраняйте обёртку**: помните, что `get()` возвращает `{ value, created, updated }`, а `set()` ждёт ту же форму; заверните преобразованное значение обратно.
5. **Сделайте резервную копию**: перед миграцией снимите важные данные (см. `snapshot()`/`restore()` в средствах аварийного восстановления).
6. **Держите миграции небольшими**: одно изменение на версию проще проверить и отменить.
7. **Миграции экспериментальны**: тщательно проверьте их на реальных данных адаптера, прежде чем полагаться на них в продакшене.

## См. также {#see-also}

- [API запросов](./query.md)
- [API шифрования](./encryption.md)
- [API TTL](./ttl.md)
- [Руководство по миграциям](../../guides/features/migrations.md)
- [Примеры миграции](../../examples/migrations.md)
