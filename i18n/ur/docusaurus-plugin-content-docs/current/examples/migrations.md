---
description: "Strata Storage کی مائیگریشن کی مثالیں: بنیادی مائیگریشن، رول بیک والی، ٹکڑوں میں اور شرط کے ساتھ، اڈاپٹرز کے درمیان ڈیٹا منتقل کرنا اور ویلیو کا فارمیٹ بدلنا۔"
---

# مائیگریشن کی مثالیں

Strata Storage میں ڈیٹا مائیگریشن بنانے کی مثالیں۔

> مائیگریشنز اڈاپٹر کی سطح کا تجرباتی ٹول (`MigrationManager`) ہیں۔ یہ `StrataConfig` سے کنفیگر **نہیں** ہوتیں؛ انہیں شروع کیے جا چکے اسٹوریج **اڈاپٹر** پر آپ خود چلاتے ہیں۔ [مائیگریشن API](../api/features/migration.md) اور [مائیگریشنز گائیڈ](../guides/features/migrations.md) دیکھیں۔

## بنیادی مائیگریشن {#basic-migration}

```typescript
import { MigrationManager, LocalStorageAdapter } from 'strata-storage';
import type { Migration } from 'strata-storage';

const adapter = new LocalStorageAdapter();
await adapter.initialize();

const migrations: Migration[] = [
  {
    version: 1,
    up: async (a) => {
      const keys = await a.keys();
      const now = Date.now();

      for (const key of keys) {
        const record = await a.get<Record<string, unknown>>(key);
        if (record && record.value && !('created' in record.value)) {
          await a.set(key, {
            value: { ...record.value, created: now },
            created: record.created,
            updated: now,
          });
        }
      }
    },
  },
];

const manager = new MigrationManager();
migrations.forEach((m) => manager.register(m));

await manager.migrate(adapter, 1);
```

## رول بیک والی مائیگریشن {#migration-with-rollback}

```typescript
const migration: Migration = {
  version: 2,
  up: async (a) => {
    const keys = await a.keys(/^user:/);

    for (const key of keys) {
      const record = await a.get<{
        name: string;
        avatar?: string;
        email: string;
        phone?: string;
        settings?: unknown;
      }>(key);
      if (!record) continue;

      const old = record.value;
      await a.set(key, {
        value: {
          profile: { name: old.name, avatar: old.avatar },
          contact: { email: old.email, phone: old.phone },
          settings: old.settings ?? {},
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
        profile?: { name?: string; avatar?: string };
        contact?: { email?: string; phone?: string };
        settings?: unknown;
      }>(key);
      if (!record) continue;

      const updated = record.value;
      await a.set(key, {
        value: {
          name: updated.profile?.name,
          avatar: updated.profile?.avatar,
          email: updated.contact?.email,
          phone: updated.contact?.phone,
          settings: updated.settings,
        },
        created: record.created,
        updated: Date.now(),
      });
    }
  },
};
```

## ٹکڑوں میں چلنے والی مائیگریشن {#progressive-batched-migration}

ڈیٹا زیادہ ہو تو مائیگریشن کے اندر کیز کو تھوڑا تھوڑا کر کے نمٹائیں، تاکہ میموری کا استعمال حد میں رہے:

```typescript
const migrations: Migration[] = [
  {
    version: 1,
    up: async (a) => {
      const allKeys = (await a.keys()).filter((k) => k.startsWith('user:'));
      const batchSize = 100;

      for (let offset = 0; offset < allKeys.length; offset += batchSize) {
        const batch = allKeys.slice(offset, offset + batchSize);

        for (const key of batch) {
          const record = await a.get<Record<string, unknown>>(key);
          if (!record) continue;
          await a.set(key, {
            value: { ...record.value, roles: ['user'] },
            created: record.created,
            updated: Date.now(),
          });
        }

        console.log(`Migrated ${Math.min(offset + batchSize, allKeys.length)} items`);
      }
    },
  },
];
```

## شرط کے ساتھ مائیگریشن {#conditional-migration}

```typescript
function isCorrupted(data: unknown): boolean {
  return !data || typeof data !== 'object' || !('id' in (data as object));
}

function fixData(data: Record<string, unknown>): Record<string, unknown> {
  return {
    ...data,
    id: data.id ?? generateId(),
    repaired: true,
    repairedAt: Date.now(),
  };
}

const migrations: Migration[] = [
  {
    version: 3,
    up: async (a) => {
      const keys = await a.keys();

      for (const key of keys) {
        const record = await a.get<Record<string, unknown>>(key);
        if (record && isCorrupted(record.value)) {
          await a.set(key, {
            value: fixData(record.value),
            created: record.created,
            updated: Date.now(),
          });
          console.log(`Fixed corrupted data: ${key}`);
        }
      }
    },
  },
];
```

## اڈاپٹرز کے درمیان ڈیٹا منتقل کرنا {#moving-data-between-adapters}

ہر مائیگریشن کو ایک ہی اڈاپٹر ملتا ہے، اس لیے دو اسٹوریجز کے درمیان ڈیٹا براہِ راست منتقل ہوتا ہے: ایک اڈاپٹر سے پڑھیں، دوسرے میں لکھیں:

```typescript
import { LocalStorageAdapter, IndexedDBAdapter } from 'strata-storage';

const source = new LocalStorageAdapter();
const target = new IndexedDBAdapter();
await source.initialize();
await target.initialize();

const keys = await source.keys();
console.log(`Migrating ${keys.length} items to IndexedDB`);

for (const key of keys) {
  const record = await source.get(key);
  if (record !== null) {
    await target.set(key, record);
    await source.remove(key);
  }
}
```

## ڈیٹا کے فارمیٹ کی مائیگریشن {#data-format-migration}

```typescript
const formatMigrations: Migration[] = [
  {
    version: 5,
    up: async (a) => {
      const keys = await a.keys();

      for (const key of keys) {
        const record = await a.get<{ created?: unknown; updated?: unknown }>(key);
        if (!record) continue;

        const value = { ...record.value };
        let changed = false;

        if (typeof value.created === 'number') {
          value.created = new Date(value.created).toISOString();
          changed = true;
        }
        if (typeof value.updated === 'number') {
          value.updated = new Date(value.updated).toISOString();
          changed = true;
        }

        if (changed) {
          await a.set(key, { value, created: record.created, updated: Date.now() });
        }
      }
    },
  },
];
```

## مائیگریشن کا محفوظ طریقہ {#safe-migration-pattern}

مائیگریشن سے پہلے اڈاپٹر کے ڈیٹا کا اسنیپ شاٹ لیں، اور ناکامی پر اسے بحال کریں:

```typescript
import { MigrationManager, StorageAdapter } from 'strata-storage';

async function runSafely(
  manager: MigrationManager,
  adapter: StorageAdapter,
  targetVersion: number,
) {
  // 1. Back up current data
  const keys = await adapter.keys();
  const backup: Array<[string, unknown]> = [];
  for (const key of keys) backup.push([key, await adapter.get(key)]);

  try {
    // 2. Run the migration
    await manager.migrate(adapter, targetVersion);
  } catch (error) {
    console.error('Migration failed, restoring backup:', error);

    // 3. Restore from backup
    for (const [key, record] of backup) {
      if (record !== null) await adapter.set(key, record as never);
    }
    throw error;
  }
}
```

## یہ بھی دیکھیں {#see-also}

- [مائیگریشن API](../api/features/migration.md)
- [مائیگریشن گائیڈ](../guides/features/migrations.md)
- [ڈیٹا سنک کرنا](./data-sync.md)
- [کنفیگریشن](./configuration.md)
