---
description: "دليل ترحيل البيانات في Strata Storage: البدء السريع، والواجهة، وكتابة ترحيل مع تراجع، وأساليب تحديث المخطط وتغيير الصيغ."
---

# دليل الترحيل

تنفيذ ترحيل البيانات وتحديث المخططات في Strata Storage.

> **ملاحظة:** الترحيل **أداة تجريبية على مستوى المحوّل** (`MigrationManager`). وهو **لا** يُضبط عبر `StrataConfig`؛ فلا يوجد خيار `migrations` في `new Strata(...)`. يُشغَّل صراحةً على **محوّل** تخزين منخفض المستوى (مثل `LocalStorageAdapter` أو `IndexedDBAdapter`).

## نظرة عامة {#overview}

`MigrationManager` أداة مساعدة صغيرة ومستقلة للتعامل مع تغييرات مخطط البيانات وتحديثات الصيغ وترقية الإصدارات. تُسجَّل عمليات الترحيل، ثم تُستدعى `migrate(adapter, targetVersion)` لنقل بيانات المحوّل صعودًا أو نزولًا إلى إصدار مخطط مستهدف. ويُتابَع الإصدار الحالي داخليًا تحت المفتاح `__strata_version__`.

## البدء السريع {#quick-start}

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

## الواجهة {#the-api}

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

لدى `MigrationManager` دالتان عامتان فقط:

- `register(migration)`: تضيف عملية ترحيل؛ ويبقي المدير العمليات مرتبة حسب `version`.
- `migrate(adapter, targetVersion)`: تشغّل عمليات الترحيل اللازمة للوصول إلى `targetVersion`، صعودًا أو نزولًا.

يجري العمل داخل `up`/`down` بعمليات المحوّل الأساسية: `get` و`set` و`remove` و`keys` و`has` و`clear`. تعيد `get(key)` غلاف `StorageValue` ‏(`{ value, created, updated, ... }` أو `null`)، وتتوقع `set(key, value)` شكل الغلاف نفسه.

## كتابة عمليات الترحيل {#writing-migrations}

### ترحيل أساسي {#basic-migration}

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

### ترحيل مع إمكان التراجع {#migration-with-rollback}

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

> تقبل `a.keys(pattern)` نصًا أو `RegExp` لتصفية المفاتيح، وهذا مفيد لاستهداف جزء من السجلات.

## أساليب الترحيل {#migration-strategies}

### 1. تحديثات المخطط {#1-schema-updates}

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

### 2. تغييرات صيغة البيانات {#2-data-format-changes}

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

### 3. نقل البيانات بين المحوّلات {#3-moving-data-between-adapters}

لأن كل ترحيل يتلقى محوّلًا واحدًا، يجري نقل البيانات بين مكاني تخزين خارج المدير: القراءة من المحوّل المصدر ثم الكتابة في الوجهة:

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

## معالجة الأخطاء {#error-handling}

تشغّل `migrate()` عمليات الترحيل بالتتابع وتحفظ الإصدار بعد كل خطوة ناجحة، فيتوقف العمل عند الفشل على آخر إصدار مكتمل. ينبغي تغليف الاستدعاء ومعالجة الفشل في شيفرة التطبيق:

```typescript
try {
  await manager.migrate(adapter, targetVersion);
} catch (error) {
  console.error('Migration failed:', error);
  // Restore from a snapshot/backup, then investigate before retrying.
}
```

إذا كان الترحيل قابلًا للعكس، يمكن النزول إلى إصدار معروف بسلامته:

```typescript
await manager.migrate(adapter, lastKnownGoodVersion);
```

## اختبار الترحيل {#testing-migrations}

يُستخدم محوّل في الذاكرة لتجربة الترحيل من البداية إلى النهاية دون المساس بالتخزين الحقيقي:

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

## أفضل الممارسات {#best-practices}

### 1. ترحيل متدرج {#1-incremental-migrations}

```typescript
// Good: small, focused migrations
const migrations: Migration[] = [
  { version: 1, up: async (a) => { /* add created date */ } },
  { version: 2, up: async (a) => { /* add updated date */ } },
  { version: 3, up: async (a) => { /* add user roles */ } },
];

// Avoid: one giant migration that restructures everything at once.
```

### 2. نسخ احتياطي قبل الترحيل {#2-back-up-before-migrating}

تؤخذ لقطة للبيانات المهمة قبل تشغيل الترحيل ليمكن استعادتها إذا حدث خطأ:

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

> يأتي Strata أيضًا بميزات اختيارية للتعافي من الكوارث (`snapshot()` / `restore()`) على مستوى `Strata`؛ التفاصيل في [مرجع الاسترداد](../../api/features/recovery.md).

### 3. إعادة تغليف القيم المحوّلة {#3-re-wrap-transformed-values}

تعيد `get()` ‏`{ value, created, updated, ... }`. وعند تحويل البيانات، يُبنى غلاف جديد من أجل `set()` ويُحتفظ بالطابع الزمني الأصلي `created` حيث يهم:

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

## انظر أيضًا {#see-also}

- [مرجع API - الترحيل](../../api/features/migration.md)
- [دليل الإعدادات](../../configuration.md)
- [أمثلة الترحيل](../../examples/migrations.md)
