---
description: "Strata Storage のデータ移行ガイド：クイックスタート、API、ロールバックできる移行の書き方、スキーマの更新と形式の変更の進め方。"
---

# 移行ガイド

Strata Storage でデータの移行とスキーマの更新を実装するためのガイドです。

> **注意：** 移行は**実験的な、アダプターの階層のユーティリティ**（`MigrationManager`）です。`StrataConfig` では設定**しません**。`new Strata(...)` に `migrations` オプションはありません。低い階層のストレージ**アダプター**（例：`LocalStorageAdapter`、`IndexedDBAdapter`）に対して、明示的に実行します。

## 概要 {#overview}

`MigrationManager` は、データのスキーマの変更、形式の更新、バージョンの引き上げを扱う、小さな独立したツールです。移行を登録し、`migrate(adapter, targetVersion)` を呼ぶと、アダプターのデータを目標のスキーマのバージョンまで上げる、または下げます。今のバージョンは、内部で `__strata_version__` というキーに記録されます。

## クイックスタート {#quick-start}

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

`MigrationManager` の公開メソッドは 2 つだけです。

- `register(migration)`：移行を加えます。マネージャーは `version` の順に並べます。
- `migrate(adapter, targetVersion)`：`targetVersion` に到達するために必要な移行を、上げる向きまたは下げる向きに実行します。

`up`/`down` の中では、アダプターの基本操作 `get`、`set`、`remove`、`keys`、`has`、`clear` を使います。`get(key)` は `StorageValue` のラッパー（`{ value, created, updated, ... }` または `null`）を返し、`set(key, value)` も同じラッパーの形を求めることに注意してください。

## 移行を書く {#writing-migrations}

### 基本の移行 {#basic-migration}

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

### ロールバックできる移行 {#migration-with-rollback}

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

> `a.keys(pattern)` は、キーを絞り込む文字列または `RegExp` を受け付けます。レコードの一部だけを対象にするときに便利です。

## 移行の進め方 {#migration-strategies}

### 1. スキーマの更新 {#1-schema-updates}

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

### 2. データ形式の変更 {#2-data-format-changes}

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

### 3. アダプター間でデータを移す {#3-moving-data-between-adapters}

それぞれの移行が受け取るアダプターは 1 つなので、2 つの保存先の間のデータの移動は、マネージャーの外で行います。元のアダプターから読み、移す先に書き込みます。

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

## エラー処理 {#error-handling}

`migrate()` は移行を順番に実行し、1 段階成功するごとにバージョンを保存します。そのため、失敗すると、最後に完了したバージョンで止まります。呼び出しを包み、失敗には自分で対処してください。

```typescript
try {
  await manager.migrate(adapter, targetVersion);
} catch (error) {
  console.error('Migration failed:', error);
  // Restore from a snapshot/backup, then investigate before retrying.
}
```

元に戻せる移行なら、問題のないことが分かっているバージョンまで下げられます。

```typescript
await manager.migrate(adapter, lastKnownGoodVersion);
```

## 移行をテストする {#testing-migrations}

メモリ内のアダプターを使えば、実際のストレージに触れずに、移行を最初から最後まで試せます。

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

## ベストプラクティス {#best-practices}

### 1. 少しずつ移行する {#1-incremental-migrations}

```typescript
// Good: small, focused migrations
const migrations: Migration[] = [
  { version: 1, up: async (a) => { /* add created date */ } },
  { version: 2, up: async (a) => { /* add updated date */ } },
  { version: 3, up: async (a) => { /* add user roles */ } },
];

// Avoid: one giant migration that restructures everything at once.
```

### 2. 移行の前にバックアップする {#2-back-up-before-migrating}

問題が起きても復元できるように、移行を実行する前に大切なデータのスナップショットを取ります。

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

> Strata には、`Strata` の階層で使う、自分でオンにする障害復旧の機能（`snapshot()` / `restore()`）もあります。[復旧のリファレンス](../../api/features/recovery.md)をご覧ください。

### 3. 変換した値を包み直す {#3-re-wrap-transformed-values}

`get()` は `{ value, created, updated, ... }` を返します。データを変換したら、`set()` のために新しいラッパーを作り、必要な場面では元の `created` のタイムスタンプを残してください。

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

## 関連項目 {#see-also}

- [API リファレンス - 移行](../../api/features/migration.md)
- [設定ガイド](../../configuration.md)
- [移行のサンプル](../../examples/migrations.md)
