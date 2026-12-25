---
description: "Strata Storage का माइग्रेशन API: वर्शन के साथ डेटा बदलने के लिए Migration इंटरफ़ेस और MigrationManager क्लास, रोलबैक और असली उदाहरणों समेत।"
---

# माइग्रेशन API

स्टोरेज का स्कीमा समय के साथ बदलने के लिए डेटा माइग्रेशन और वर्शन के टूल।

> **ध्यान दें:** माइग्रेशन **अडैप्टर के स्तर का प्रायोगिक टूल** (`MigrationManager`) है। यह `StrataConfig` से कॉन्फ़िगर **नहीं** होता; `new Strata(...)` में `migrations` का कोई विकल्प नहीं है। इसे निचले स्तर के स्टोरेज **अडैप्टर** (जैसे `LocalStorageAdapter`, `IndexedDBAdapter`) पर ख़ुद चलाना होता है।

## एक नज़र में {#overview}

ऐप बढ़ने के साथ स्टोर किए डेटा की बनावट बदलनी पड़ सकती है। माइग्रेशन API एक छोटा, अलग टूल देता है, `MigrationManager`, जो डेटा को पुराने रूप से नए रूप में सुरक्षित बदलता है। यह मौजूदा स्कीमा वर्शन अंदर ही (`__strata_version__` की पर) याद रखता है और तय वर्शन तक **ऊपर** या **नीचे** जाने के लिए ज़रूरी, रजिस्टर किए माइग्रेशन चलाता है।

## इंपोर्ट करना {#importing}

सब कुछ पैकेज के मुख्य एंट्री पॉइंट से मिलता है:

```typescript
import { MigrationManager, LocalStorageAdapter } from 'strata-storage';
import type { Migration } from 'strata-storage';
```

## `Migration` इंटरफ़ेस {#the-migration-interface}

```typescript
interface Migration {
  version: number;
  up: (adapter: StorageAdapter) => Promise<void>;
  down?: (adapter: StorageAdapter) => Promise<void>;
}
```

- `version`: इस माइग्रेशन के बाद स्कीमा का वर्शन। ऊपर जाते समय माइग्रेशन बढ़ते क्रम में चलते हैं, नीचे जाते समय घटते क्रम में।
- `up`: माइग्रेशन लागू करता है। इसे निचले स्तर का `StorageAdapter` मिलता है।
- `down`: वैकल्पिक उल्टा माइग्रेशन, जो कम वर्शन पर जाते समय चलता है।

`up`/`down` कॉलबैक को `StorageAdapter` मिलता है, इसलिए वे अडैप्टर के बुनियादी कामों से पढ़ते-लिखते हैं: `adapter.get(key)`, `adapter.set(key, value)`, `adapter.remove(key)`, `adapter.keys()`, `adapter.has(key)` और `adapter.clear()`। ध्यान दें कि `adapter.get(key)` एक `StorageValue` रैपर लौटाता है (`{ value, created, updated, ... }` या `null`), और `adapter.set(key, value)` को भी वही रैपर चाहिए।

## `MigrationManager` क्लास {#the-migrationmanager-class}

`MigrationManager` में बस दो सार्वजनिक मेथड हैं:

| मेथड | विवरण |
|--------|-------------|
| `register(migration: Migration): void` | माइग्रेशन रजिस्टर करता है। माइग्रेशन `version` के क्रम में रहते हैं। |
| `migrate(adapter: StorageAdapter, targetVersion: number): Promise<void>` | अडैप्टर के डेटा को `targetVersion` तक ऊपर या नीचे ले जाता है। |

```typescript
const manager = new MigrationManager();
manager.register(migration);
await manager.migrate(adapter, targetVersion);
```

`migrate()` अडैप्टर से मौजूदा वर्शन पढ़ता है, उसे `targetVersion` से मिलाता है, और:

- **ऊपर** जाते समय हर बाक़ी माइग्रेशन का `up()` बढ़ते क्रम में चलाता है, या
- **नीचे** जाते समय हर माइग्रेशन का `down()` घटते क्रम में चलाता है।

हर क़दम के बाद यह नया वर्शन `__strata_version__` में रख देता है। मौजूदा वर्शन पहले से `targetVersion` के बराबर हो, तो `migrate()` कुछ नहीं करता।

## अडैप्टर तैयार करना {#setting-up-an-adapter}

`migrate()` शुरू किए जा चुके अडैप्टर पर चलता है, `Strata` इंस्टेंस पर **नहीं**:

```typescript
import { LocalStorageAdapter } from 'strata-storage';

const adapter = new LocalStorageAdapter();
await adapter.initialize();
```

`StorageAdapter` लागू करने वाला कोई भी अडैप्टर चलेगा, जैसे `IndexedDBAdapter`, `MemoryAdapter` या कोई Capacitor अडैप्टर।

## माइग्रेशन लिखना और चलाना {#defining-and-running-migrations}

### बुनियादी माइग्रेशन {#basic-migration}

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

### रोलबैक वाला माइग्रेशन {#migration-with-rollback}

`down` फ़ंक्शन दें, ताकि कम वर्शन पर जाते समय माइग्रेशन उलटा जा सके:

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

## असली उदाहरण {#real-world-examples}

### यूज़र प्रोफ़ाइल का माइग्रेशन {#user-profile-migration}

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

### सेटिंग की बनावट का माइग्रेशन {#settings-structure-migration}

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

### डेटा टाइप का माइग्रेशन {#data-type-migration}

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

### namespace का माइग्रेशन {#namespace-migration}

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

## अच्छे तरीक़े {#best-practices}

1. **वर्शन क्रम से रखें**: 1 से शुरू करें, हर बार 1 बढ़ाएँ।
2. **पहले अडैप्टर शुरू करें**: `migrate()` से पहले `await adapter.initialize()` कॉल करें।
3. **रोलबैक दें**: माइग्रेशन उलटा जा सकता हो, तो `down` ज़रूर लिखें।
4. **रैपर बनाए रखें**: याद रहे, `get()` `{ value, created, updated }` लौटाता है और `set()` को भी वही चाहिए; बदली हुई वैल्यू को फिर से रैपर में रखें।
5. **डेटा का बैकअप लें**: माइग्रेशन चलाने से पहले ज़रूरी डेटा का स्नैपशॉट लें (रिकवरी के फ़ीचर में `snapshot()`/`restore()` देखें)।
6. **माइग्रेशन छोटे रखें**: हर वर्शन में एक ही बदलाव हो, तो जाँचना और उलटना आसान रहता है।
7. **माइग्रेशन प्रायोगिक हैं**: प्रोडक्शन में इन पर निर्भर होने से पहले असली अडैप्टर डेटा पर अच्छी तरह जाँचें।

## यह भी देखें {#see-also}

- [क्वेरी API](./query.md)
- [एन्क्रिप्शन API](./encryption.md)
- [TTL API](./ttl.md)
- [माइग्रेशन गाइड](../../guides/features/migrations.md)
- [माइग्रेशन के उदाहरण](../../examples/migrations.md)
