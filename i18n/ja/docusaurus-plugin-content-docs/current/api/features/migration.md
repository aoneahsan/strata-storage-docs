---
description: "Strata Storage の移行 API：バージョンを付けてデータを変更する Migration インターフェイスと MigrationManager クラス、ロールバックと実践的な例。"
---

# 移行 API

ストレージのスキーマを育てていくための、データ移行とバージョン管理のユーティリティです。

> **注意：** 移行は**実験的な、アダプターの階層のユーティリティ**（`MigrationManager`）です。`StrataConfig` では設定**しません**。`new Strata(...)` に `migrations` オプションはありません。低い階層のストレージ**アダプター**（例：`LocalStorageAdapter`、`IndexedDBAdapter`）に対して、明示的に実行します。

## 概要 {#overview}

アプリが育つと、保存したデータの構造を変える必要が出てきます。移行 API は、古い形式から新しい形式へデータを安全に変換する、小さな独立したツール `MigrationManager` を用意しています。今のスキーマのバージョンを内部で（`__strata_version__` というキーで）記録し、目標のバージョンへ**上げる**、または**下げる**ために必要な、登録済みの移行を実行します。

## インポート {#importing}

すべてパッケージのメインの入り口から使えます。

```typescript
import { MigrationManager, LocalStorageAdapter } from 'strata-storage';
import type { Migration } from 'strata-storage';
```

## `Migration` インターフェイス {#the-migration-interface}

```typescript
interface Migration {
  version: number;
  up: (adapter: StorageAdapter) => Promise<void>;
  down?: (adapter: StorageAdapter) => Promise<void>;
}
```

- `version`：この移行で到達するスキーマのバージョン。上げるときは昇順、下げるときは降順に実行されます。
- `up`：移行を適用します。低い階層の `StorageAdapter` を受け取ります。
- `down`：逆向きの移行（任意）。低いバージョンへ移行するときに使われます。

`up`/`down` のコールバックは `StorageAdapter` を受け取るので、アダプターの基本操作で読み書きします：`adapter.get(key)`、`adapter.set(key, value)`、`adapter.remove(key)`、`adapter.keys()`、`adapter.has(key)`、`adapter.clear()`。`adapter.get(key)` は `StorageValue` のラッパー（`{ value, created, updated, ... }` または `null`）を返し、`adapter.set(key, value)` も同じラッパーの形を求めることに注意してください。

## `MigrationManager` クラス {#the-migrationmanager-class}

`MigrationManager` の公開メソッドは 2 つだけです。

| メソッド | 説明 |
|--------|-------------|
| `register(migration: Migration): void` | 移行を登録します。移行は `version` の順に並びます。 |
| `migrate(adapter: StorageAdapter, targetVersion: number): Promise<void>` | アダプターのデータを `targetVersion` まで上げる、または下げます。 |

```typescript
const manager = new MigrationManager();
manager.register(migration);
await manager.migrate(adapter, targetVersion);
```

`migrate()` はアダプターから今のバージョンを読み、`targetVersion` と比べて、次のいずれかを行います。

- **上げる**とき：残っている各移行の `up()` を昇順に実行する
- **下げる**とき：各移行の `down()` を降順に実行する

1 段階ごとに、新しいバージョンを `__strata_version__` に保存します。今のバージョンがすでに `targetVersion` と同じなら、`migrate()` は何もしません。

## アダプターを用意する {#setting-up-an-adapter}

`migrate()` が操作するのは初期化済みのアダプターで、`Strata` のインスタンスでは**ありません**。

```typescript
import { LocalStorageAdapter } from 'strata-storage';

const adapter = new LocalStorageAdapter();
await adapter.initialize();
```

`StorageAdapter` を実装したアダプターなら何でも使えます。たとえば `IndexedDBAdapter`、`MemoryAdapter`、Capacitor のアダプターです。

## 移行を定義して実行する {#defining-and-running-migrations}

### 基本の移行 {#basic-migration}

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

### ロールバックできる移行 {#migration-with-rollback}

低いバージョンへ移行するときに元へ戻せるよう、`down` 関数を用意します。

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

## 実践的な例 {#real-world-examples}

### ユーザープロフィールの移行 {#user-profile-migration}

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

### 設定の構造の移行 {#settings-structure-migration}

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

### データ型の移行 {#data-type-migration}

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

### namespace の移行 {#namespace-migration}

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

## ベストプラクティス {#best-practices}

1. **バージョンは順番に**：1 から始めて 1 ずつ増やす。
2. **先にアダプターを初期化する**：`migrate()` の前に `await adapter.initialize()` を呼ぶ。
3. **ロールバックを用意する**：元に戻せる移行には、必ず `down` を実装する。
4. **ラッパーを保つ**：`get()` は `{ value, created, updated }` を返し、`set()` も同じ形を求めます。変換した値を包み直してください。
5. **データをバックアップする**：移行の前に大切なデータのスナップショットを取る（障害復旧の機能の `snapshot()`/`restore()` を参照）。
6. **移行は小さく**：1 つのバージョンに 1 つの変更なら、テストも取り消しも簡単です。
7. **移行は実験的です**：本番で頼る前に、実際のアダプターのデータで十分にテストしてください。

## 関連項目 {#see-also}

- [クエリ API](./query.md)
- [暗号化 API](./encryption.md)
- [TTL API](./ttl.md)
- [移行ガイド](../../guides/features/migrations.md)
- [移行のサンプル](../../examples/migrations.md)
