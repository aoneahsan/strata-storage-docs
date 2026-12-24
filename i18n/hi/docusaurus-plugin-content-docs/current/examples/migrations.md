---
description: "Strata Storage माइग्रेशन के उदाहरण: सादा माइग्रेशन, रोलबैक वाला, हिस्सों में और शर्त पर चलने वाला, अडैप्टर के बीच डेटा ले जाना और वैल्यू का फ़ॉर्मैट बदलना।"
---

# माइग्रेशन के उदाहरण

Strata Storage में डेटा माइग्रेशन लिखने के उदाहरण।

> माइग्रेशन अडैप्टर के स्तर का प्रायोगिक टूल (`MigrationManager`) है। यह `StrataConfig` से कॉन्फ़िगर **नहीं** होता; इसे शुरू किए जा चुके स्टोरेज **अडैप्टर** पर ख़ुद चलाना होता है। [माइग्रेशन API](../api/features/migration.md) और [माइग्रेशन गाइड](../guides/features/migrations.md) देखें।

## बुनियादी माइग्रेशन {#basic-migration}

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

## रोलबैक वाला माइग्रेशन {#migration-with-rollback}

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

## हिस्सों में चलने वाला माइग्रेशन {#progressive-batched-migration}

डेटा बड़ा हो, तो माइग्रेशन के अंदर कीज़ को हिस्सों में लें, ताकि मेमोरी का इस्तेमाल सीमा में रहे:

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

## शर्त पर चलने वाला माइग्रेशन {#conditional-migration}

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

## अडैप्टर के बीच डेटा ले जाना {#moving-data-between-adapters}

हर माइग्रेशन को एक ही अडैप्टर मिलता है, इसलिए दो स्टोरेज के बीच डेटा सीधे ले जाया जाता है: एक अडैप्टर से पढ़ें, दूसरे में लिखें:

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

## डेटा का फ़ॉर्मैट बदलना {#data-format-migration}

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

## सुरक्षित माइग्रेशन का तरीक़ा {#safe-migration-pattern}

माइग्रेशन से पहले अडैप्टर के डेटा का स्नैपशॉट लें, और माइग्रेशन विफल हो तो उसे वापस लाएँ:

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

## यह भी देखें {#see-also}

- [माइग्रेशन API](../api/features/migration.md)
- [माइग्रेशन गाइड](../guides/features/migrations.md)
- [डेटा सिंक](./data-sync.md)
- [कॉन्फ़िगरेशन](./configuration.md)
