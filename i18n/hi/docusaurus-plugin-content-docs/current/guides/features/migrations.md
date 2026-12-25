---
description: "Strata Storage में डेटा माइग्रेशन की गाइड: क्विक स्टार्ट, API, रोलबैक वाला माइग्रेशन लिखना, और स्कीमा अपडेट व फ़ॉर्मैट बदलने के तरीक़े।"
---

# माइग्रेशन गाइड

Strata Storage में डेटा माइग्रेशन और स्कीमा अपडेट लागू करने की गाइड।

> **ध्यान दें:** माइग्रेशन **अडैप्टर के स्तर का प्रायोगिक टूल** (`MigrationManager`) है। यह `StrataConfig` से कॉन्फ़िगर **नहीं** होता; `new Strata(...)` में `migrations` का कोई विकल्प नहीं है। इसे निचले स्तर के स्टोरेज **अडैप्टर** (जैसे `LocalStorageAdapter`, `IndexedDBAdapter`) पर ख़ुद चलाना होता है।

## एक नज़र में {#overview}

`MigrationManager` डेटा का स्कीमा, फ़ॉर्मैट और वर्शन बदलने का छोटा, अलग टूल है। आप माइग्रेशन रजिस्टर करते जाएँ, फिर `migrate(adapter, targetVersion)` कॉल करें, जो अडैप्टर के डेटा को तय स्कीमा वर्शन तक ऊपर या नीचे ले जाता है। मौजूदा वर्शन अंदर ही `__strata_version__` की पर याद रहता है।

## क्विक स्टार्ट {#quick-start}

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

`MigrationManager` में बस दो सार्वजनिक मेथड हैं:

- `register(migration)`: माइग्रेशन जोड़ता है; मैनेजर उन्हें `version` के क्रम में रखता है।
- `migrate(adapter, targetVersion)`: `targetVersion` तक पहुँचने के लिए ज़रूरी माइग्रेशन चलाता है, ऊपर या नीचे।

`up`/`down` के अंदर अडैप्टर के बुनियादी काम इस्तेमाल होते हैं: `get`, `set`, `remove`, `keys`, `has`, `clear`। याद रहे कि `get(key)` एक `StorageValue` रैपर लौटाता है (`{ value, created, updated, ... }` या `null`), और `set(key, value)` को भी रैपर का वही रूप चाहिए।

## माइग्रेशन लिखना {#writing-migrations}

### बुनियादी माइग्रेशन {#basic-migration}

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

### रोलबैक वाला माइग्रेशन {#migration-with-rollback}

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

> `a.keys(pattern)` कीज़ छाँटने के लिए स्ट्रिंग या `RegExp` लेता है; रिकॉर्ड के किसी एक हिस्से पर काम करना हो, तो यह काम आता है।

## माइग्रेशन के तरीक़े {#migration-strategies}

### 1. स्कीमा के अपडेट {#1-schema-updates}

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

### 2. डेटा का फ़ॉर्मैट बदलना {#2-data-format-changes}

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

### 3. अडैप्टर के बीच डेटा ले जाना {#3-moving-data-between-adapters}

हर माइग्रेशन को एक ही अडैप्टर मिलता है, इसलिए दो स्टोरेज के बीच डेटा मैनेजर के बाहर ले जाया जाता है: एक अडैप्टर से पढ़ें और दूसरे में लिखें:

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

## एरर संभालना {#error-handling}

`migrate()` माइग्रेशन एक के बाद एक चलाता है और हर सफल चरण के बाद वर्शन सहेजता है, इसलिए विफलता पर काम आख़िरी पूरे हुए वर्शन पर रुक जाता है। कॉल को try में लपेटें और विफलता ख़ुद संभालें:

```typescript
try {
  await manager.migrate(adapter, targetVersion);
} catch (error) {
  console.error('Migration failed:', error);
  // Restore from a snapshot/backup, then investigate before retrying.
}
```

माइग्रेशन उलटा जा सकता हो, तो आप ऐसे वर्शन पर लौट सकते हैं जो ठीक चलता था:

```typescript
await manager.migrate(adapter, lastKnownGoodVersion);
```

## माइग्रेशन जाँचना {#testing-migrations}

असली स्टोरेज छुए बिना पूरा माइग्रेशन चलाकर देखने के लिए memory अडैप्टर इस्तेमाल करें:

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

## अच्छे तरीक़े {#best-practices}

### 1. छोटे-छोटे माइग्रेशन {#1-incremental-migrations}

```typescript
// Good: small, focused migrations
const migrations: Migration[] = [
  { version: 1, up: async (a) => { /* add created date */ } },
  { version: 2, up: async (a) => { /* add updated date */ } },
  { version: 3, up: async (a) => { /* add user roles */ } },
];

// Avoid: one giant migration that restructures everything at once.
```

### 2. माइग्रेट करने से पहले बैकअप {#2-back-up-before-migrating}

माइग्रेशन चलाने से पहले ज़रूरी डेटा का स्नैपशॉट लें, ताकि कुछ गड़बड़ हो तो उसे वापस लाया जा सके:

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

> `Strata` के स्तर पर रिकवरी के वैकल्पिक फ़ीचर (`snapshot()` / `restore()`) भी हैं; [रिकवरी का रेफ़रेंस](../../api/features/recovery.md) देखें।

### 3. बदली हुई वैल्यू को फिर से रैपर में रखना {#3-re-wrap-transformed-values}

`get()`, `{ value, created, updated, ... }` लौटाता है। डेटा बदलते समय `set()` के लिए नया रैपर बनाएँ, और जहाँ मायने रखता हो वहाँ असली `created` टाइमस्टैंप बनाए रखें:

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

## यह भी देखें {#see-also}

- [API रेफ़रेंस - माइग्रेशन](../../api/features/migration.md)
- [कॉन्फ़िगरेशन गाइड](../../configuration.md)
- [माइग्रेशन के उदाहरण](../../examples/migrations.md)
