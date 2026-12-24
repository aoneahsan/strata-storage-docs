---
sidebar_position: 8
description: "ضبط Strata Storage: المنصة، وترتيب التخزين، وخيارات كل محوّل لـ IndexedDB وتخزين الويب وملفات تعريف الارتباط وSQLite، مع التشفير والضغط وTTL."
---

# الإعدادات

يقدم Strata Storage خيارات ضبط واسعة لتكييف سلوكه مع حاجات كل مشروع.

## نظرة عامة على الإعدادات {#configuration-overview}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  // Platform detection (auto-detected by default)
  platform: 'web', // 'web' | 'ios' | 'android' | 'node'
  
  // Default storage types in order of preference
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
  
  // Storage adapter specific configurations
  adapters: {
    indexedDB: {
      dbName: 'MyAppDB',
      version: 1
    },
    localStorage: {
      prefix: 'myapp_'
    },
    cookies: {
      secure: true,
      sameSite: 'strict'
    }
  },
  
  // Encryption settings
  encryption: {
    enabled: false,
    password: 'your-secure-password',
    algorithm: 'AES-GCM',
    keyLength: 256,
    keyDerivation: 'PBKDF2'
  },
  
  // Compression settings
  compression: {
    enabled: false,
    algorithm: 'lz', // the only supported algorithm
    threshold: 1024  // bytes
  },
  
  // Synchronization settings
  sync: {
    enabled: false,
    storages: ['localStorage'],
    conflictResolution: 'latest'
  },
  
  // Time-to-live settings
  ttl: {
    defaultTTL: 3600000, // 1 hour (ms)
    cleanupInterval: 60000, // 1 minute
    autoCleanup: true
  }
});
```

## خيارات الضبط {#configuration-options}

### Platform {#platform}

يكتشف Strata المنصة تلقائيًا، ويمكن تحديدها صراحةً:

```typescript
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  platform: 'ios' // Force iOS behavior
});
await registerCapacitorAdapters(storage);
```

لا تسجل `platform` وحدها المحوّلات الأصلية. يُشغَّل هذا في تطبيق Capacitor على جهاز.

**الخيارات:**
- `'web'` - بيئة المتصفح
- `'ios'` - ‏iOS الأصلي (Capacitor)
- `'android'` - ‏Android الأصلي (Capacitor)
- `'node'` - بيئة Node.js

### أماكن التخزين الافتراضية {#default-storages}

تحديد ترتيب تفضيل أماكن التخزين. يستخدم Strata أول مكان متاح:

```typescript
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: ['sqlite', 'preferences', 'memory']
});
await registerCapacitorAdapters(storage);
```

ينبغي تسجيل المحوّلات الأصلية قبل القراءة من `sqlite` أو `preferences` أو الكتابة فيهما على جهاز.

**خيارات الويب:**
- `'memory'` - تخزين في الذاكرة
- `'localStorage'` - ‏localStorage في المتصفح
- `'sessionStorage'` - ‏sessionStorage في المتصفح
- `'indexedDB'` - قاعدة بيانات IndexedDB
- `'cookies'` - ملفات تعريف الارتباط في HTTP
- `'cache'` - واجهة Cache API

**خيارات الهاتف:**
- `'preferences'` - التفضيلات الأصلية (UserDefaults/SharedPreferences)
- `'sqlite'` - قاعدة بيانات SQLite
- `'secure'` - ‏Keychain ‏(iOS) / تشفير Android Keystore
- `'filesystem'` - تخزين في نظام الملفات

### إعدادات المحوّلات {#adapter-configuration}

#### IndexedDB {#indexeddb}

```typescript
adapters: {
  indexedDB: {
    dbName: 'MyDatabase',    // Database name
    version: 1               // Database version
  }
}
```

#### LocalStorage/SessionStorage {#localstoragesessionstorage}

```typescript
adapters: {
  localStorage: {
    prefix: 'app_'           // Key prefix
  }
}
```

#### ملفات تعريف الارتباط {#cookies}

```typescript
adapters: {
  cookies: {
    secure: true,            // HTTPS only
    sameSite: 'lax'          // 'strict' | 'lax' | 'none'
  }
}
```

#### SQLite (الهاتف) {#sqlite-mobile}

```typescript
adapters: {
  sqlite: {
    filename: 'app.db'       // Database file name
  }
}
```

> يقبل التنفيذ الأصلي لـ SQLite أيضًا خياري `database` / `table` لكل استدعاء (يُمرران إلى `get`/`set`/وغيرهما) للوصول إلى عدة مخازن فعلية؛ التفاصيل في مرجع محوّل SQLite.

### إعدادات التشفير {#encryption-configuration}

```typescript
encryption: {
  enabled: true,             // Enable/disable encryption
  password: 'secret',        // Encryption password
  algorithm: 'AES-GCM',      // 'AES-GCM' | 'AES-CBC'
  keyLength: 256,            // 128 | 192 | 256
  keyDerivation: 'PBKDF2',   // PBKDF2
  iterations: 600000,        // PBKDF2 iterations (default: 600000, OWASP)
  saltLength: 16             // Salt length in bytes
}
```

### إعدادات الضغط {#compression-configuration}

```typescript
compression: {
  enabled: true,            // Enable/disable compression
  algorithm: 'lz',          // only the bundled zero-dependency LZ codec is supported
  threshold: 1024           // Min size to compress (bytes)
}
```

### إعدادات المزامنة {#sync-configuration}

```typescript
sync: {
  enabled: true,                // Enable cross-tab sync
  storages: ['localStorage'],   // Storages to sync (cross-tab fallback is localStorage-only)
  conflictResolution: 'latest'  // 'latest' | 'merge' | custom function
}
```

> تستخدم المزامنة بين علامات التبويب `BroadcastChannel` عند توفره، وترجع إلى أحداث `storage` عند غيابه. ولا ترسل المتصفحات أحداث `storage` بين علامات التبويب إلا لـ `localStorage`؛ أما `sessionStorage` فيخص علامة تبويب واحدة ولا ينتقل بين العلامات أبدًا.

### إعدادات TTL {#ttl-configuration}

```typescript
ttl: {
  defaultTTL: 3600000,      // Default TTL in ms (1 hour)
  cleanupInterval: 60000,   // Cleanup sweep interval (ms)
  autoCleanup: true,        // Auto-remove expired items
  batchSize: 100,           // Max items removed per cleanup cycle
  slidingTTL: false,        // Reset TTL on access (instance default)
  onExpire: (keys) => {}    // Callback invoked with expired keys
}
```

## إعدادات حسب البيئة {#environment-specific-configuration}

### التطوير {#development}

```typescript
const devConfig = {
  encryption: { enabled: false }, // Disable for debugging
  compression: { enabled: false },
  sync: {
    enabled: true
  }
};
```

### الإنتاج {#production}

```typescript
const prodConfig = {
  encryption: { 
    enabled: true,
    password: process.env.STORAGE_KEY 
  },
  compression: { 
    enabled: true,
    threshold: 512 // Aggressive compression
  },
  ttl: {
    autoCleanup: true,
    cleanupInterval: 300000 // 5 minutes
  }
};
```

## اختيار مكان التخزين {#storage-selection}

لا يستخدم Strata «استراتيجيات» مسماة. بدلًا من ذلك، تُدرج أماكن التخزين المطلوبة في `defaultStorages` بترتيب التفضيل؛ ويستخدم Strata أول مكان متاح على المنصة الحالية:

```typescript
const storage = defineStorage({
  // Try persistent stores first, fall back to memory as a last resort
  defaultStorages: ['indexedDB', 'localStorage', 'memory']
});
```

### `allowInsecureFallback` {#allowinsecurefallback}

`boolean | 'web'`، والقيمة الافتراضية `false`. يحدد هل يجوز لمثيل يدرج `secure` أن يستخدم مخزنًا غير مشفّر عند غياب المشفّر. القيمة الافتراضية ترمي خطأ. وتسمح `'web'` بالبديل الاحتياطي في المتصفحات فقط.

```typescript
defineStorage({
  defaultStorages: ['secure', 'localStorage'],
  allowInsecureFallback: 'web',
});
```

:::danger ليست `defaultStorages` قائمة تسجيل
هي ترتيب التفضيل لاختيار المحوّل **الافتراضي**، وترتيب البدائل الاحتياطية عندما يتعذر استخدام أحدها. تشمل `keys()` و`clear()` و`size()` بلا `storage` صريح كل محوّل مسجل؛ وتستمع `subscribe()` إلى المحوّلات المسجلة التي تدعم أحداث التغيير. وإدراج مكان تخزين واحد هنا لا يمنع تسجيل البقية ولا مسحها.

لاستبعاد محوّل كليًا، يُذكر ذلك صراحةً:

```typescript
const storage = defineStorage({
  defaultStorages: ['localStorage'],
  adapters: { sessionStorage: false, indexedDB: false, cookies: false, cache: false },
});
```

منذ 2.9.0، تتخطى `adapters: { <name>: false }` **التسجيل** لا التهيئة وحدها. (قبل 2.9.0 كانت تتخطى التهيئة فقط، فيبقى المحوّل مسجلًا ويشمله المسح؛ وهذا ما جعل `defaultStorages` تبدو كقائمة تسجيل يجري تجاهلها.)
:::

## بادئة المفاتيح وترحيل 3.0.0 {#key-prefix}

منذ **3.0.0** تُكتب مفاتيح `localStorage` و`sessionStorage` تحت **`strata:`** ‏(`DEFAULT_WEB_KEY_PREFIX`، وهو مصدَّر). وتنتقل البيانات الموجودة من تلقاء نفسها عند القراءة.

```typescript
const storage = defineStorage();                              // keys at `strata:<key>`
const legacy  = defineStorage({ keyPrefix: false });          // pre-3.0, bare keys
const custom  = defineStorage({ keyPrefix: 'myapp:' });       // your own
const noMove  = defineStorage({ migrateLegacyKeys: false });  // don't adopt 2.x entries
```

:::danger تُضبط `keyPrefix: false` عندما يقرأ شيء خارج هذه المكتبة مفتاحًا فعليًا
سكربت السمة الذي يعمل قبل الرسم وقبل تحميل أي وحدة، أو مسجّل يقرأ مستواه بنفسه، يعرف اسم المفتاح بالضبط، والبادئة تغيّر هذا الاسم دون علمه. يُبقي الترحيل *البيانات* في متناول هذه المكتبة؛ ولا يستطيع إصلاح قارئ كُتب فيه الاسم حرفيًا.
:::

**كيف يعمل الترحيل.** عند عدم وجود قيمة تحت `strata:<key>` يجري الرجوع إلى `<key>` المجرد؛ وإذا كانت القيمة من قيمنا تُنقل تحت البادئة وتُعاد. ويحدث ذلك **لكل مفتاح عند قراءته**، ولا يكون مسحًا جماعيًا أبدًا؛ فالمسح الجماعي سيتبنى كل غلاف بلا بادئة على الأصل، بما فيه مفاتيح مثيل اختار عدم استخدام البادئة أو تطبيق مجاور لا يزال على 2.x. وهو **لا يتبنى أبدًا ما ليس غلافًا**، و**لا يستبدل أبدًا** قيمة موجودة تحت المفتاح ذي البادئة. وتسرد `keys()` العناصر التي لم تُرحَّل بعد ليبقى السرد كاملًا، لكن السرد لا ينقل شيئًا أبدًا.

بلا تغيير: `cookies` (بادئتها `strata_` أصلًا)، و`indexedDB` و`cache` (مخازن مسماة)، و`memory` (لها Map خاصة)، و`url` (تضيف بادئة إلى معاملاتها أصلًا). و`namespace` آلية منفصلة؛ فالمفتاح الفعلي هو `<keyPrefix><namespace>:<key>`.

## مناطق التخزين المشتركة وملكية المفاتيح {#key-ownership}

تتشارك `localStorage` و`sessionStorage` وملفات تعريف الارتباط مع كل سكربت آخر على الأصل، وتستخدم `localStorage` و`sessionStorage` البادئة `strata:` افتراضيًا منذ 3.0.0. **ومنذ 2.9.0 يتعرف المحوّل على بياناته من شكلها**: لا يكون المفتاح ملكًا له إلا عندما تكون القيمة المخزّنة غلاف `StorageValue`؛ فلا تمس `keys()` ولا مسح TTL ولا `clear()` بيانات لم تكتبها هذه المكتبة.

نتائج تستحق المعرفة:

- المفتاح الذي يكتبه أي شيء آخر في المنطقة نفسها غير مرئي لـ `keys()` **بحكم التصميم**.
- القيمة التي تتعذر علينا قراءتها تُتخطى ويُبلَّغ عنها بمستوى `debug`، لا كخطأ: فهي دليل على أن المفتاح يخص غيرنا، وهذه هي الحالة المعتادة في منطقة مشتركة.
- تذكر `setLogLevel('debug')` (وهي مصدَّرة) كل مفتاح جرى تخطيه وسبب ذلك.

لا يزال ضبط `namespace` أو `prefix` لكل محوّل مفيدًا لترتيب المفاتيح. لكنه لم يعد هو ما يُبعد هذه المكتبة عن مفاتيح التطبيقات الأخرى.


## أنماط ضبط مخصصة {#custom-configuration-patterns}

### إعدادات متعددة المثيلات {#multi-instance-configuration}

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

// User data storage
const userStorage = defineStorage({
  defaultStorages: ['secure', 'preferences']
});

// Cache storage
const cacheStorage = defineStorage({
  defaultStorages: ['cache', 'indexedDB'],
  ttl: { defaultTTL: 300000 } // 5 minutes
});

// Temporary storage
const tempStorage = defineStorage({
  defaultStorages: ['memory', 'sessionStorage'],
  ttl: { defaultTTL: 60000 } // 1 minute
});

// In a Capacitor app, before using userStorage on a device:
await registerCapacitorAdapters(userStorage);
```

عند تفعيل التشفير أيضًا، ينبغي توفير كلمة مرور من مصدر آمن وقت التشغيل.

### ميزات اختيارية {#optional-features}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 1024
  },
  sync: {
    enabled: typeof BroadcastChannel !== 'undefined'
  }
});
```

يحتاج التشفير عند تفعيله إلى كلمة مرور من مصدر آمن وقت التشغيل؛ التفاصيل في [دليل التشفير](./guides/features/encryption.md).

## التحقق من الإعدادات {#validation}

تختار التهيئة أول محوّل مسجل ومتاح من `defaultStorages`. ويمكن تفعيل التشفير بلا كلمة مرور للمثيل عندما توفر كل عملية مشفّرة `encryptionPassword`:

```typescript
try {
  const storage = defineStorage({ encryption: { enabled: true } });
  await storage.initialize();
  await storage.set('private-draft', draft, {
    encryptionPassword: password,
  });
} catch (error) {
  // Show a setup or write failure in the application UI.
}
```

## الخطوات التالية {#next-steps}

- استكشاف [محوّلات التخزين](./api/adapters/README.md)
- التعرف على [التشفير](./guides/features/encryption.md)
- القراءة عن [أنماط التخزين المؤقت](./guides/patterns/caching.md)
