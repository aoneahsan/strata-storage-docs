---
description: "Strata Storage میں ڈیٹا مائیگریشن کی گائیڈ: فوری آغاز، API، رول بیک والی مائیگریشن لکھنا، اور اسکیما اور فارمیٹ بدلنے کے طریقے۔"
---

# مائیگریشنز گائیڈ

Strata Storage میں ڈیٹا مائیگریشن اور اسکیما کی تبدیلی کی گائیڈ۔

> **نوٹ:** مائیگریشن **اڈاپٹر کی سطح کا تجرباتی ٹول** (`MigrationManager`) ہے۔ یہ `StrataConfig` سے کنفیگر **نہیں** ہوتا؛ `new Strata(...)` میں `migrations` کا کوئی آپشن نہیں ہے۔ اسے نچلی سطح کے اسٹوریج **اڈاپٹر** (مثلاً `LocalStorageAdapter`، `IndexedDBAdapter`) پر خود چلانا ہوتا ہے۔

## جائزہ {#overview}

`MigrationManager` ڈیٹا کا اسکیما، فارمیٹ اور ورژن بدلنے کا ایک چھوٹا، الگ ٹول ہے۔ آپ مائیگریشنز رجسٹر کرتے ہیں، پھر `migrate(adapter, targetVersion)` کال کر کے اڈاپٹر کا ڈیٹا طے شدہ اسکیما ورژن تک اوپر یا نیچے لے جاتے ہیں۔ موجودہ ورژن اندر ہی `__strata_version__` کی پر یاد رکھا جاتا ہے۔

## فوری آغاز {#quick-start}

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

`MigrationManager` میں بس دو عوامی میتھڈز ہیں:

- `register(migration)`: مائیگریشن شامل کرتا ہے؛ مینیجر انہیں `version` کی ترتیب میں رکھتا ہے۔
- `migrate(adapter, targetVersion)`: اوپر یا نیچے، `targetVersion` تک پہنچنے کے لیے ضروری مائیگریشنز چلاتا ہے۔

`up`/`down` کے اندر آپ اڈاپٹر کے بنیادی کام استعمال کرتے ہیں: `get`، `set`، `remove`، `keys`، `has`، `clear`۔ یاد رہے کہ `get(key)` ایک `StorageValue` ریپر لوٹاتا ہے (`{ value, created, updated, ... }` یا `null`)، اور `set(key, value)` کو بھی ریپر کی وہی شکل چاہیے۔

## مائیگریشنز لکھنا {#writing-migrations}

### بنیادی مائیگریشن {#basic-migration}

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

### رول بیک والی مائیگریشن {#migration-with-rollback}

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

> `a.keys(pattern)` کیز چھاننے کے لیے سٹرنگ یا `RegExp` لیتا ہے، جو صرف کچھ ریکارڈز پر کام کرنا ہو تو کام آتا ہے۔

## مائیگریشن کے طریقے {#migration-strategies}

### 1. اسکیما بدلنا {#1-schema-updates}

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

### 2. ڈیٹا کا فارمیٹ بدلنا {#2-data-format-changes}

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

### 3. اڈاپٹرز کے درمیان ڈیٹا منتقل کرنا {#3-moving-data-between-adapters}

ہر مائیگریشن کو ایک ہی اڈاپٹر ملتا ہے، اس لیے دو اسٹوریجز کے درمیان ڈیٹا مینیجر کے باہر منتقل ہوتا ہے: ایک اڈاپٹر سے پڑھیں اور دوسرے میں لکھیں:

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

## ایررز سنبھالنا {#error-handling}

`migrate()` مائیگریشنز ایک کے بعد ایک چلاتا ہے اور ہر کامیاب قدم کے بعد ورژن محفوظ کرتا ہے، اس لیے ناکامی پر کام آخری مکمل ورژن پر رک جاتا ہے۔ کال کو لپیٹیں اور ناکامی خود سنبھالیں:

```typescript
try {
  await manager.migrate(adapter, targetVersion);
} catch (error) {
  console.error('Migration failed:', error);
  // Restore from a snapshot/backup, then investigate before retrying.
}
```

مائیگریشن الٹی جا سکتی ہو تو آپ کسی ایسے ورژن پر واپس جا سکتے ہیں جس کا ٹھیک ہونا معلوم ہو:

```typescript
await manager.migrate(adapter, lastKnownGoodVersion);
```

## مائیگریشنز جانچنا {#testing-migrations}

اصل اسٹوریج چھوئے بغیر مائیگریشن کو شروع سے آخر تک آزمانے کے لیے میموری والا اڈاپٹر استعمال کریں:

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

## اچھے طریقے {#best-practices}

### 1. قدم بہ قدم مائیگریشنز {#1-incremental-migrations}

```typescript
// Good: small, focused migrations
const migrations: Migration[] = [
  { version: 1, up: async (a) => { /* add created date */ } },
  { version: 2, up: async (a) => { /* add updated date */ } },
  { version: 3, up: async (a) => { /* add user roles */ } },
];

// Avoid: one giant migration that restructures everything at once.
```

### 2. مائیگریشن سے پہلے بیک اپ لیں {#2-back-up-before-migrating}

مائیگریشنز چلانے سے پہلے اہم ڈیٹا کا اسنیپ شاٹ لیں، تاکہ کچھ غلط ہو تو بحال کر سکیں:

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

> Strata میں `Strata` کی سطح پر ڈیٹا کی ریکوری کی اختیاری خصوصیات بھی ہیں (`snapshot()` / `restore()`)؛ [ریکوری کا حوالہ](../../api/features/recovery.md) دیکھیں۔

### 3. بدلی ہوئی ویلیو کو دوبارہ ریپر میں رکھیں {#3-re-wrap-transformed-values}

`get()`، `{ value, created, updated, ... }` لوٹاتا ہے۔ ڈیٹا بدلیں تو `set()` کے لیے نیا ریپر بنائیں، اور جہاں اہم ہو وہاں اصل `created` ٹائم اسٹیمپ برقرار رکھیں:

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

## یہ بھی دیکھیں {#see-also}

- [API حوالہ - مائیگریشنز](../../api/features/migration.md)
- [کنفیگریشن گائیڈ](../../configuration.md)
- [مائیگریشن کی مثالیں](../../examples/migrations.md)
