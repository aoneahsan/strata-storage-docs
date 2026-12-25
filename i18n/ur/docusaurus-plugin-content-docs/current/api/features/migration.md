---
description: "Strata Storage کا مائیگریشن API: ورژن کے ساتھ ڈیٹا بدلنے کے لیے Migration انٹرفیس اور MigrationManager کلاس، رول بیک اور عملی مثالوں سمیت۔"
---

# مائیگریشن API

اسٹوریج کا اسکیما وقت کے ساتھ بدلنے کے لیے ڈیٹا مائیگریشن اور ورژن کے ٹولز۔

> **نوٹ:** مائیگریشن **اڈاپٹر کی سطح کا تجرباتی ٹول** (`MigrationManager`) ہے۔ یہ `StrataConfig` سے کنفیگر **نہیں** ہوتا؛ `new Strata(...)` میں `migrations` کا کوئی آپشن نہیں ہے۔ اسے نچلی سطح کے اسٹوریج **اڈاپٹر** (مثلاً `LocalStorageAdapter`، `IndexedDBAdapter`) پر خود چلانا ہوتا ہے۔

## جائزہ {#overview}

ایپ بڑھنے کے ساتھ محفوظ ڈیٹا کی بناوٹ بدلنی پڑ سکتی ہے۔ مائیگریشن API ایک چھوٹا، الگ ٹول `MigrationManager` دیتا ہے، جو ڈیٹا کو پرانی شکل سے نئی شکل میں محفوظ طریقے سے بدلتا ہے۔ یہ موجودہ اسکیما ورژن اندر ہی (`__strata_version__` کی پر) یاد رکھتا ہے اور طے شدہ ورژن تک **اوپر** یا **نیچے** جانے کے لیے ضروری رجسٹر شدہ مائیگریشنز چلاتا ہے۔

## امپورٹ کرنا {#importing}

سب کچھ پیکیج کے مرکزی انٹری پوائنٹ سے ملتا ہے:

```typescript
import { MigrationManager, LocalStorageAdapter } from 'strata-storage';
import type { Migration } from 'strata-storage';
```

## `Migration` انٹرفیس {#the-migration-interface}

```typescript
interface Migration {
  version: number;
  up: (adapter: StorageAdapter) => Promise<void>;
  down?: (adapter: StorageAdapter) => Promise<void>;
}
```

- `version`: اس مائیگریشن کے بعد اسکیما کا ورژن۔ اوپر جاتے وقت مائیگریشنز بڑھتی ترتیب میں چلتی ہیں، نیچے جاتے وقت گھٹتی ترتیب میں۔
- `up`: مائیگریشن لاگو کرتا ہے۔ اسے نچلی سطح کا `StorageAdapter` ملتا ہے۔
- `down`: اختیاری الٹی مائیگریشن، جو کم ورژن پر جاتے وقت چلتی ہے۔

`up`/`down` کال بیکس کو `StorageAdapter` ملتا ہے، اس لیے وہ اڈاپٹر کے بنیادی کاموں سے پڑھتے اور لکھتے ہیں: `adapter.get(key)`، `adapter.set(key, value)`، `adapter.remove(key)`، `adapter.keys()`، `adapter.has(key)` اور `adapter.clear()`۔ دھیان رہے کہ `adapter.get(key)` ایک `StorageValue` ریپر لوٹاتا ہے (`{ value, created, updated, ... }` یا `null`)، اور `adapter.set(key, value)` کو بھی وہی ریپر چاہیے۔

## `MigrationManager` کلاس {#the-migrationmanager-class}

`MigrationManager` میں بس دو عوامی میتھڈز ہیں:

| میتھڈ | تفصیل |
|--------|-------------|
| `register(migration: Migration): void` | مائیگریشن رجسٹر کرتا ہے۔ مائیگریشنز `version` کی ترتیب میں رہتی ہیں۔ |
| `migrate(adapter: StorageAdapter, targetVersion: number): Promise<void>` | اڈاپٹر کے ڈیٹا کو `targetVersion` تک اوپر یا نیچے لے جاتا ہے۔ |

```typescript
const manager = new MigrationManager();
manager.register(migration);
await manager.migrate(adapter, targetVersion);
```

`migrate()` اڈاپٹر سے موجودہ ورژن پڑھتا ہے، اسے `targetVersion` سے ملاتا ہے، اور:

- **اوپر** جاتے وقت ہر باقی مائیگریشن کا `up()` بڑھتی ترتیب میں چلاتا ہے، یا
- **نیچے** جاتے وقت ہر مائیگریشن کا `down()` گھٹتی ترتیب میں چلاتا ہے۔

ہر قدم کے بعد یہ نیا ورژن `__strata_version__` میں رکھ دیتا ہے۔ موجودہ ورژن پہلے ہی `targetVersion` کے برابر ہو تو `migrate()` کچھ نہیں کرتا۔

## اڈاپٹر تیار کرنا {#setting-up-an-adapter}

`migrate()` شروع کیے جا چکے اڈاپٹر پر چلتا ہے، `Strata` انسٹنس پر **نہیں**:

```typescript
import { LocalStorageAdapter } from 'strata-storage';

const adapter = new LocalStorageAdapter();
await adapter.initialize();
```

`StorageAdapter` پر پورا اترنے والا کوئی بھی اڈاپٹر چلے گا، مثلاً `IndexedDBAdapter`، `MemoryAdapter` یا کوئی Capacitor اڈاپٹر۔

## مائیگریشنز لکھنا اور چلانا {#defining-and-running-migrations}

### بنیادی مائیگریشن {#basic-migration}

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

### رول بیک والی مائیگریشن {#migration-with-rollback}

`down` فنکشن دیں، تاکہ کم ورژن پر جاتے وقت مائیگریشن الٹی جا سکے:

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

## عملی مثالیں {#real-world-examples}

### صارف کی پروفائل کی مائیگریشن {#user-profile-migration}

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

### سیٹنگز کی بناوٹ کی مائیگریشن {#settings-structure-migration}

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

### ڈیٹا ٹائپ کی مائیگریشن {#data-type-migration}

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

### namespace کی مائیگریشن {#namespace-migration}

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

## اچھے طریقے {#best-practices}

1. **ورژن ترتیب سے رکھیں**: 1 سے شروع کریں، ہر بار 1 بڑھائیں۔
2. **پہلے اڈاپٹر شروع کریں**: `migrate()` سے پہلے `await adapter.initialize()` کال کریں۔
3. **رول بیک دیں**: مائیگریشن الٹی جا سکتی ہو تو `down` ضرور لکھیں۔
4. **ریپر برقرار رکھیں**: یاد رہے، `get()` `{ value, created, updated }` لوٹاتا ہے اور `set()` کو بھی وہی شکل چاہیے؛ بدلی ہوئی ویلیو کو دوبارہ ریپر میں رکھیں۔
5. **ڈیٹا کا بیک اپ لیں**: مائیگریشن چلانے سے پہلے اہم ڈیٹا کا اسنیپ شاٹ لیں (ریکوری کی خصوصیات میں `snapshot()`/`restore()` دیکھیں)۔
6. **مائیگریشنز چھوٹی رکھیں**: ہر ورژن میں ایک ہی تبدیلی ہو تو جانچنا اور الٹنا آسان رہتا ہے۔
7. **مائیگریشنز تجرباتی ہیں**: پروڈکشن میں ان پر انحصار سے پہلے اصل اڈاپٹر ڈیٹا پر اچھی طرح جانچیں۔

## یہ بھی دیکھیں {#see-also}

- [کوئری API](./query.md)
- [انکرپشن API](./encryption.md)
- [TTL API](./ttl.md)
- [مائیگریشنز گائیڈ](../../guides/features/migrations.md)
- [مائیگریشن کی مثالیں](../../examples/migrations.md)
