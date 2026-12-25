---
description: "Strata Storage 数据迁移指南：快速入门、API、编写带回滚的迁移，以及更新模式和改变格式的策略。"
---

# 迁移指南

在 Strata Storage 中实现数据迁移和模式更新的指南。

> **注意：** 迁移是**实验性的、适配器层面的工具**（`MigrationManager`）。它**不**通过 `StrataConfig` 配置，`new Strata(...)` 没有 `migrations` 选项。你需要针对底层的存储**适配器**（例如 `LocalStorageAdapter`、`IndexedDBAdapter`）明确运行它。

## 概览 {#overview}

`MigrationManager` 是一个小型的独立辅助工具，用来处理数据模式变更、格式更新和版本升级。你先注册迁移，再调用 `migrate(adapter, targetVersion)`，把适配器的数据向上或向下移动到目标模式版本。当前版本在内部记录在键 `__strata_version__` 下。

## 快速入门 {#quick-start}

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

## API {#the-api}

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

`MigrationManager` 只有两个公开方法：

- `register(migration)`：添加一个迁移；管理器会让它们按 `version` 排序。
- `migrate(adapter, targetVersion)`：运行到达 `targetVersion` 所需的迁移，向上或向下。

在 `up`/`down` 中，你使用适配器的基本方法：`get`、`set`、`remove`、`keys`、`has`、`clear`。请记住，`get(key)` 返回 `StorageValue` 包装（`{ value, created, updated, ... }` 或 `null`），`set(key, value)` 也要求同样的包装形状。

## 编写迁移 {#writing-migrations}

### 基本迁移 {#basic-migration}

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

### 带回滚的迁移 {#migration-with-rollback}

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

> `a.keys(pattern)` 接受字符串或 `RegExp` 来过滤键，方便只处理一部分记录。

## 迁移策略 {#migration-strategies}

### 1. 更新模式 {#1-schema-updates}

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

### 2. 改变数据格式 {#2-data-format-changes}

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

### 3. 在适配器之间移动数据 {#3-moving-data-between-adapters}

因为每个迁移只接收一个适配器，所以在两个后端之间移动数据要在管理器之外进行：从来源适配器读取，写入目标适配器：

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

## 错误处理 {#error-handling}

`migrate()` 依次运行迁移，并在每个成功的步骤之后保存版本，所以失败时会停在最后完成的版本。请自己包裹这个调用并处理失败：

```typescript
try {
  await manager.migrate(adapter, targetVersion);
} catch (error) {
  console.error('Migration failed:', error);
  // Restore from a snapshot/backup, then investigate before retrying.
}
```

如果迁移可以撤销，你可以退回到已知良好的版本：

```typescript
await manager.migrate(adapter, lastKnownGoodVersion);
```

## 测试迁移 {#testing-migrations}

用内存适配器把迁移从头到尾运行一遍，不碰真实的存储：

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

## 最佳实践 {#best-practices}

### 1. 逐步迁移 {#1-incremental-migrations}

```typescript
// Good: small, focused migrations
const migrations: Migration[] = [
  { version: 1, up: async (a) => { /* add created date */ } },
  { version: 2, up: async (a) => { /* add updated date */ } },
  { version: 3, up: async (a) => { /* add user roles */ } },
];

// Avoid: one giant migration that restructures everything at once.
```

### 2. 迁移之前先备份 {#2-back-up-before-migrating}

运行迁移之前，为重要数据创建快照，出错时就能恢复：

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

> Strata 在 `Strata` 级别还提供需要主动开启的灾难恢复功能（`snapshot()` / `restore()`），见[恢复参考](../../api/features/recovery.md)。

### 3. 重新包装转换后的值 {#3-re-wrap-transformed-values}

`get()` 返回 `{ value, created, updated, ... }`。转换数据时，请为 `set()` 创建新的包装，并在需要时保留原来的 `created` 时间戳：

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

## 另请参阅 {#see-also}

- [API 参考 - 迁移](../../api/features/migration.md)
- [配置指南](../../configuration.md)
- [迁移示例](../../examples/migrations.md)
