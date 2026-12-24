---
description: "مرجع API لمكتبة Strata Storage: فئة Strata، وتعريفات الأنواع وفئات الأخطاء، وكل محوّل للويب وCapacitor، ووحدات الميزات الاختيارية."
---

# مرجع API

التوثيق الكامل لواجهة API في Strata Storage.

## واجهة API الأساسية {#core-api}

### [فئة Strata](./core/strata.md) {#strata-class}
الفئة الرئيسية للتعامل مع التخزين. تقدم دوال لكل عمليات التخزين.

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage(config);
```

### [تعريفات الأنواع](./core/types.md) {#type-definitions}
واجهات TypeScript وتعريفات الأنواع المستخدمة في المكتبة كلها.

### [فئات الأخطاء](./core/errors.md) {#error-classes}
فئات أخطاء خاصة لتسهيل معالجة الأخطاء وتصحيحها.

## محوّلات التخزين {#storage-adapters}

### [نظرة عامة على المحوّلات](./adapters/README.md) {#adapter-overview}
محوّلات التخزين المتاحة وقدرات كل منها.

### محوّلات الويب {#web-adapters}
- [محوّل Memory](./adapters/web/memory.md) - تخزين في الذاكرة
- [محوّل LocalStorage](./adapters/web/localstorage.md) - تخزين دائم في المتصفح
- [محوّل SessionStorage](./adapters/web/sessionstorage.md) - تخزين مرتبط بالجلسة
- [محوّل IndexedDB](./adapters/web/indexeddb.md) - تخزين في قاعدة بيانات للأحجام الكبيرة
- [محوّل ملفات تعريف الارتباط](./adapters/web/cookies.md) - تخزين في ملفات تعريف الارتباط عبر HTTP
- [محوّل Cache](./adapters/web/cache.md) - تخزين في ذاكرة Service Worker المؤقتة

### محوّلات Capacitor {#capacitor-adapters}
- [محوّل Preferences](./adapters/capacitor/preferences.md) - التفضيلات الأصلية
- [محوّل SQLite](./adapters/capacitor/sqlite.md) - تخزين في قاعدة بيانات SQL
- [محوّل Secure](./adapters/capacitor/secure.md) - تخزين آمن مشفّر
- [محوّل Filesystem](./adapters/capacitor/filesystem.md) - تخزين في الملفات

## الميزات {#features}

### [التشفير](./features/encryption.md) {#encryption}
تشفير AES-GCM لتخزين البيانات بأمان.

```typescript
const encrypted = await encryptionManager.encrypt(data, password);
const decrypted = await encryptionManager.decrypt(encrypted, password);
```

### [الضغط](./features/compression.md) {#compression}
ضغط مبني على LZ لتخزين أكثر كفاءة.

```typescript
const compressed = await compressionManager.compress(data);
const decompressed = await compressionManager.decompress(compressed);
```

### [المزامنة](./features/sync.md) {#synchronization}
المزامنة بين علامات التبويب وبين النوافذ.

```typescript
storage.subscribe((change) => {
  console.log('Storage changed:', change);
});
```

### [إدارة TTL](./features/ttl.md) {#ttl-management}
دعم مدة الصلاحية مع انتهاء تلقائي.

```typescript
await storage.set('temp', data, { ttl: 60000 }); // Expires in 1 minute
```

### [محرك الاستعلام](./features/query.md) {#query-engine}
قدرات استعلام متقدمة للبيانات المخزّنة.

```typescript
const results = await storage.query({
  tags: { $in: ['important'] },
  created: { $gt: new Date('2024-01-01') }
});
```

### [أدوات الترحيل](./features/migration.md) {#migration-utilities}
أدوات لترحيل البيانات بين إصدارات المخطط.

> **تجريبي:** تُصدَّر `MigrationManager` من `strata-storage`، لكنها أداة مستقلة على مستوى المحوّل، و**لا** تُضبط عبر `StrataConfig` (لا يوجد خيار `migrations` في `new Strata(...)`). وهي تعمل مباشرة على محوّل تخزين مهيأ.

```typescript
import { MigrationManager, LocalStorageAdapter } from 'strata-storage';

const adapter = new LocalStorageAdapter();
await adapter.initialize();

const migrator = new MigrationManager();
migrator.register({
  version: 1,
  up: async (a) => { /* transform stored data via a.get/a.set/... */ },
});
await migrator.migrate(adapter, 1);
```

## مرجع سريع {#quick-reference}

### العمليات الأساسية {#basic-operations}

```typescript
// Register standard web adapters; operations initialize lazily.
const storage = defineStorage();

// Set data
await storage.set(key, value, options?);

// Get data
const value = await storage.get(key, options?);

// Remove data
await storage.remove(key, options?);

// Check existence
const exists = await storage.has(key, options?);

// Clear storage
await storage.clear(options?);

// Get all keys
const keys = await storage.keys(pattern?, options?);

// Get size info
const size = await storage.size(detailed?);
```

### العمليات المتقدمة {#advanced-operations}

```typescript
// Query data
const results = await storage.query(condition, options?);

// Subscribe to changes
const unsubscribe = storage.subscribe(callback, options?);

// Export data
const exported = await storage.export(options?);

// Import data
await storage.import(data, options?);

// Get TTL
const ttl = await storage.getTTL(key, options?);

// Extend TTL
await storage.extendTTL(key, extension, options?);

// Make persistent
await storage.persist(key, options?);
```

### الدوال المساعدة {#utility-functions}

```typescript
// Generate secure password
const password = storage.generatePassword(length?);

// Hash data
const hash = await storage.hash(data);

// Get available storage types
const types = storage.getAvailableStorageTypes();

// Get adapter capabilities
const capabilities = storage.getCapabilities(storage?);
```

## التكامل مع أطر العمل {#framework-integration}

- [React Hooks](../examples/frameworks/react.md)
- [دوال Vue التركيبية](../examples/frameworks/vue.md)
- [خدمات Angular](../examples/frameworks/angular.md)

## الخطوات التالية {#next-steps}

- قراءة توثيق [واجهة فئة Strata](./core/strata.md)
- استكشاف [محوّلات التخزين](./adapters/README.md)
- التعرف على [الميزات المتقدمة](./features/encryption.md)
