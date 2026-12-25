---
description: "واجهة الترحيل في Strata Storage: ‏Migration وفئة MigrationManager لتغييرات البيانات المرقّمة بالإصدار، مع التراجع وأمثلة واقعية."
---

# واجهة الترحيل

أدوات لترحيل البيانات وترقيم إصداراتها مع تطور مخطط التخزين.

> **ملاحظة:** الترحيل **أداة تجريبية على مستوى المحوّل** (`MigrationManager`). وهو **لا** يُضبط عبر `StrataConfig`؛ فلا يوجد خيار `migrations` في `new Strata(...)`. يُشغَّل صراحةً على **محوّل** تخزين منخفض المستوى (مثل `LocalStorageAdapter` أو `IndexedDBAdapter`).

## نظرة عامة {#overview}

مع تطور التطبيق قد يلزم تغيير بنية البيانات المخزّنة. تقدم واجهة الترحيل أداة صغيرة مستقلة هي `MigrationManager` لتحويل البيانات بأمان من الصيغ القديمة إلى الجديدة. وهي تتابع إصدار المخطط الحالي داخليًا (تحت المفتاح `__strata_version__`) وتشغّل عمليات الترحيل المسجلة اللازمة للانتقال **صعودًا** أو **نزولًا** إلى إصدار مستهدف.

## الاستيراد {#importing}

كل شيء يأتي من نقطة الدخول الرئيسية للحزمة:

```typescript
import { MigrationManager, LocalStorageAdapter } from 'strata-storage';
import type { Migration } from 'strata-storage';
```

## واجهة `Migration` {#the-migration-interface}

```typescript
interface Migration {
  version: number;
  up: (adapter: StorageAdapter) => Promise<void>;
  down?: (adapter: StorageAdapter) => Promise<void>;
}
```

- `version`: إصدار المخطط الذي ينتجه هذا الترحيل. تعمل عمليات الترحيل بترتيب تصاعدي عند الصعود، وبترتيب تنازلي عند النزول.
- `up`: تطبق الترحيل. وتتلقى `StorageAdapter` منخفض المستوى.
- `down`: ترحيل عكسي اختياري، يُستخدم عند النزول إلى إصدار مستهدف أدنى.

تتلقى دالتا `up`/`down` كائن `StorageAdapter`، فتقرآن وتكتبان عبر عمليات المحوّل الأساسية: `adapter.get(key)` و`adapter.set(key, value)` و`adapter.remove(key)` و`adapter.keys()` و`adapter.has(key)` و`adapter.clear()`. لاحظ أن `adapter.get(key)` تعيد غلاف `StorageValue` ‏(`{ value, created, updated, ... }` أو `null`)، وأن `adapter.set(key, value)` تتوقع شكل الغلاف نفسه.

## فئة `MigrationManager` {#the-migrationmanager-class}

لدى `MigrationManager` دالتان عامتان فقط:

| الدالة | الوصف |
|--------|-------------|
| `register(migration: Migration): void` | تسجل عملية ترحيل. تبقى العمليات مرتبة حسب `version`. |
| `migrate(adapter: StorageAdapter, targetVersion: number): Promise<void>` | ترحّل بيانات المحوّل صعودًا أو نزولًا إلى `targetVersion`. |

```typescript
const manager = new MigrationManager();
manager.register(migration);
await manager.migrate(adapter, targetVersion);
```

تقرأ `migrate()` الإصدار الحالي من المحوّل، وتقارنه بـ `targetVersion`، ثم:

- تشغّل `up()` لكل ترحيل معلّق بترتيب تصاعدي عند **الصعود**، أو
- تشغّل `down()` لكل ترحيل بترتيب تنازلي عند **النزول**.

وبعد كل خطوة تحفظ الإصدار الجديد تحت `__strata_version__`. وإذا كان الإصدار الحالي يساوي `targetVersion` أصلًا، فلا تفعل `migrate()` شيئًا.

## إعداد محوّل {#setting-up-an-adapter}

تعمل `migrate()` على محوّل مهيأ، **لا** على مثيل `Strata`:

```typescript
import { LocalStorageAdapter } from 'strata-storage';

const adapter = new LocalStorageAdapter();
await adapter.initialize();
```

يصلح أي محوّل ينفذ `StorageAdapter`، مثل `IndexedDBAdapter` أو `MemoryAdapter` أو أحد محوّلات Capacitor.

## تعريف عمليات الترحيل وتشغيلها {#defining-and-running-migrations}

### ترحيل أساسي {#basic-migration}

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

### ترحيل مع إمكان التراجع {#migration-with-rollback}

تُضاف دالة `down` ليمكن عكس الترحيل عند النزول إلى إصدار مستهدف أدنى:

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

## أمثلة واقعية {#real-world-examples}

### ترحيل ملف المستخدم الشخصي {#user-profile-migration}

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

### ترحيل بنية الإعدادات {#settings-structure-migration}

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

### ترحيل نوع البيانات {#data-type-migration}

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

### ترحيل namespace {#namespace-migration}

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

## أفضل الممارسات {#best-practices}

1. **ترقيم متسلسل**: البدء من 1 والزيادة بمقدار 1.
2. **تهيئة المحوّل أولًا**: استدعاء `await adapter.initialize()` قبل `migrate()`.
3. **توفير التراجع**: تنفيذ `down` كلما كان الترحيل قابلًا للعكس.
4. **الحفاظ على الغلاف**: تعيد `get()` ‏`{ value, created, updated }` وتتوقع `set()` الشكل نفسه؛ فيُعاد تغليف القيمة المحوّلة.
5. **نسخ البيانات احتياطيًا**: أخذ لقطة للبيانات المهمة قبل تشغيل الترحيل (انظر `snapshot()`/`restore()` في ميزات التعافي من الكوارث).
6. **ترحيلات صغيرة**: تغيير واحد محدد لكل إصدار أسهل في الاختبار والعكس.
7. **الترحيل تجريبي**: يحتاج إلى اختبار دقيق على بيانات محوّل حقيقية قبل الاعتماد عليه في الإنتاج.

## انظر أيضًا {#see-also}

- [واجهة الاستعلام](./query.md)
- [واجهة التشفير](./encryption.md)
- [واجهة TTL](./ttl.md)
- [دليل الترحيل](../../guides/features/migrations.md)
- [أمثلة الترحيل](../../examples/migrations.md)
