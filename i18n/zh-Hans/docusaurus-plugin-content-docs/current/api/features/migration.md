---
description: "Strata Storage 的迁移 API：用于按版本变更数据的 Migration 接口和 MigrationManager 类，带回滚和真实场景示例。"
---

# 迁移 API

用于演进存储模式的数据迁移和版本管理工具。

> **注意：** 迁移是**实验性的、适配器层面的工具**（`MigrationManager`）。它**不**通过 `StrataConfig` 配置，`new Strata(...)` 没有 `migrations` 选项。你需要针对底层的存储**适配器**（例如 `LocalStorageAdapter`、`IndexedDBAdapter`）明确运行它。

## 概览 {#overview}

随着应用的发展，你可能需要改变已存数据的结构。迁移 API 提供一个小型的独立工具 `MigrationManager`，把数据从旧格式安全地转换成新格式。它在内部记录当前的模式版本（在键 `__strata_version__` 下），并运行所需的已注册迁移，**向上**或**向下**到达目标版本。

## 导入 {#importing}

所有内容都从包的主入口提供：

```typescript
import { MigrationManager, LocalStorageAdapter } from 'strata-storage';
import type { Migration } from 'strata-storage';
```

## `Migration` 接口 {#the-migration-interface}

```typescript
interface Migration {
  version: number;
  up: (adapter: StorageAdapter) => Promise<void>;
  down?: (adapter: StorageAdapter) => Promise<void>;
}
```

- `version`：这个迁移产生的模式版本。向上迁移时按升序运行，向下迁移时按降序运行。
- `up`：执行迁移。接收底层的 `StorageAdapter`。
- `down`：可选的反向迁移，在迁移到较低的目标版本时使用。

`up`/`down` 回调接收 `StorageAdapter`，所以通过适配器的基本方法读写：`adapter.get(key)`、`adapter.set(key, value)`、`adapter.remove(key)`、`adapter.keys()`、`adapter.has(key)` 和 `adapter.clear()`。请注意，`adapter.get(key)` 返回 `StorageValue` 包装（`{ value, created, updated, ... }` 或 `null`），`adapter.set(key, value)` 也要求同样的包装形状。

## `MigrationManager` 类 {#the-migrationmanager-class}

`MigrationManager` 只有两个公开方法：

| 方法 | 说明 |
|--------|-------------|
| `register(migration: Migration): void` | 注册一个迁移。迁移始终按 `version` 排序。 |
| `migrate(adapter: StorageAdapter, targetVersion: number): Promise<void>` | 把适配器的数据向上或向下迁移到 `targetVersion`。 |

```typescript
const manager = new MigrationManager();
manager.register(migration);
await manager.migrate(adapter, targetVersion);
```

`migrate()` 从适配器读取当前版本，与 `targetVersion` 比较，然后：

- **向上**时，按升序运行每个待执行迁移的 `up()`；或者
- **向下**时，按降序运行每个迁移的 `down()`。

每一步之后，它都会把新版本保存到 `__strata_version__` 下。如果当前版本已经等于 `targetVersion`，`migrate()` 什么都不做。

## 准备适配器 {#setting-up-an-adapter}

`migrate()` 作用于已初始化的适配器，**而不是** `Strata` 实例：

```typescript
import { LocalStorageAdapter } from 'strata-storage';

const adapter = new LocalStorageAdapter();
await adapter.initialize();
```

任何实现了 `StorageAdapter` 的适配器都可以，例如 `IndexedDBAdapter`、`MemoryAdapter` 或 Capacitor 适配器。

## 定义并运行迁移 {#defining-and-running-migrations}

### 基本迁移 {#basic-migration}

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

### 带回滚的迁移 {#migration-with-rollback}

提供 `down` 函数，这样迁移到较低的目标版本时就能撤销：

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

## 真实场景示例 {#real-world-examples}

### 迁移用户资料 {#user-profile-migration}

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

### 迁移设置结构 {#settings-structure-migration}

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

### 迁移数据类型 {#data-type-migration}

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

### 迁移 namespace {#namespace-migration}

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

## 最佳实践 {#best-practices}

1. **按顺序编号版本**：从 1 开始，每次加 1。
2. **先初始化适配器**：在 `migrate()` 之前调用 `await adapter.initialize()`。
3. **提供回滚**：只要迁移可以撤销，就实现 `down`。
4. **保留包装**：记住 `get()` 返回 `{ value, created, updated }`，`set()` 也要求同样的形状，所以转换后的值要重新包装。
5. **备份数据**：运行迁移之前，为重要数据创建快照（见灾难恢复功能中的 `snapshot()`/`restore()`）。
6. **让迁移保持小巧**：每个版本只做一件事，更容易测试和撤销。
7. **迁移是实验性的**：在生产环境中依赖它之前，请用真实的适配器数据充分测试。

## 另请参阅 {#see-also}

- [查询 API](./query.md)
- [加密 API](./encryption.md)
- [TTL API](./ttl.md)
- [迁移指南](../../guides/features/migrations.md)
- [迁移示例](../../examples/migrations.md)
