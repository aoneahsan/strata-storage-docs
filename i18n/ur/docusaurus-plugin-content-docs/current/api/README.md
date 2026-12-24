---
description: "Strata Storage کا API حوالہ: Strata کلاس، ٹائپس کی تعریفیں اور ایرر کلاسز، ویب اور Capacitor کا ہر اڈاپٹر، اور ضرورت پر آن ہونے والے خصوصیات کے ماڈیول۔"
---

# API حوالہ

Strata Storage کے API کی مکمل ڈاکیومنٹیشن۔

## کور API {#core-api}

### [Strata کلاس](./core/strata.md) {#strata-class}
اسٹوریج کے ساتھ کام کرنے کی مرکزی کلاس۔ اسٹوریج کے ہر کام کے لیے اس میں میتھڈ ہیں۔

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage(config);
```

### [ٹائپس کی تعریفیں](./core/types.md) {#type-definitions}
پوری لائبریری میں استعمال ہونے والے TypeScript انٹرفیس اور ٹائپس۔

### [ایرر کلاسز](./core/errors.md) {#error-classes}
ایررز سنبھالنے اور ڈی بگ کرنے میں آسانی کے لیے الگ ایرر کلاسز۔

## اسٹوریج اڈاپٹرز {#storage-adapters}

### [اڈاپٹرز کا جائزہ](./adapters/README.md) {#adapter-overview}
کون سے اسٹوریج اڈاپٹرز دستیاب ہیں اور ہر ایک کیا کر سکتا ہے۔

### ویب اڈاپٹرز {#web-adapters}
- [Memory اڈاپٹر](./adapters/web/memory.md) - میموری میں اسٹوریج
- [LocalStorage اڈاپٹر](./adapters/web/localstorage.md) - براؤزر میں مستقل اسٹوریج
- [SessionStorage اڈاپٹر](./adapters/web/sessionstorage.md) - سیشن تک کی اسٹوریج
- [IndexedDB اڈاپٹر](./adapters/web/indexeddb.md) - بڑے ڈیٹا کے لیے ڈیٹابیس اسٹوریج
- [Cookie اڈاپٹر](./adapters/web/cookies.md) - HTTP cookies میں اسٹوریج
- [Cache اڈاپٹر](./adapters/web/cache.md) - Service Worker کی کیش میں اسٹوریج

### Capacitor اڈاپٹرز {#capacitor-adapters}
- [Preferences اڈاپٹر](./adapters/capacitor/preferences.md) - نیٹو ترجیحات
- [SQLite اڈاپٹر](./adapters/capacitor/sqlite.md) - SQL ڈیٹابیس میں اسٹوریج
- [Secure اڈاپٹر](./adapters/capacitor/secure.md) - انکرپٹ کی ہوئی محفوظ اسٹوریج
- [Filesystem اڈاپٹر](./adapters/capacitor/filesystem.md) - فائلوں میں اسٹوریج

## خصوصیات {#features}

### [انکرپشن](./features/encryption.md) {#encryption}
ڈیٹا کو محفوظ رکھنے کے لیے AES-GCM انکرپشن۔

```typescript
const encrypted = await encryptionManager.encrypt(data, password);
const decrypted = await encryptionManager.decrypt(encrypted, password);
```

### [کمپریشن](./features/compression.md) {#compression}
کم جگہ لینے کے لیے LZ پر مبنی کمپریشن۔

```typescript
const compressed = await compressionManager.compress(data);
const decompressed = await compressionManager.decompress(compressed);
```

### [سنک](./features/sync.md) {#synchronization}
ٹیبز اور ونڈوز کے درمیان سنک۔

```typescript
storage.subscribe((change) => {
  console.log('Storage changed:', change);
});
```

### [TTL کا انتظام](./features/ttl.md) {#ttl-management}
میعاد، جس کے بعد ویلیو خود بخود ختم ہو جاتی ہے۔

```typescript
await storage.set('temp', data, { ttl: 60000 }); // Expires in 1 minute
```

### [کوئری انجن](./features/query.md) {#query-engine}
محفوظ ڈیٹا پر ایڈوانسڈ کوئریز۔

```typescript
const results = await storage.query({
  tags: { $in: ['important'] },
  created: { $gt: new Date('2024-01-01') }
});
```

### [مائیگریشن کے ٹولز](./features/migration.md) {#migration-utilities}
اسکیما کے ایک ورژن سے دوسرے میں ڈیٹا منتقل کرنے کے ٹولز۔

> **تجرباتی:** `MigrationManager`، `strata-storage` سے ایکسپورٹ ہوتا ہے، مگر یہ اڈاپٹر کی سطح کا الگ ٹول ہے۔ اسے `StrataConfig` سے کنفیگر **نہیں** کیا جاتا (`new Strata(...)` میں `migrations` کا کوئی آپشن نہیں ہے)۔ یہ براہِ راست اُس اسٹوریج اڈاپٹر پر کام کرتا ہے جو پہلے سے شروع ہو چکا ہو۔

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

## فوری حوالہ {#quick-reference}

### بنیادی کام {#basic-operations}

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

### ایڈوانسڈ کام {#advanced-operations}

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

### مددگار فنکشنز {#utility-functions}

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

## فریم ورکس کے ساتھ {#framework-integration}

- [React Hooks](../examples/frameworks/react.md)
- [Vue کمپوزیبلز](../examples/frameworks/vue.md)
- [Angular سروسز](../examples/frameworks/angular.md)

## آگے کیا {#next-steps}

- [Strata کلاس API](./core/strata.md) کی ڈاکیومنٹیشن پڑھیں
- [اسٹوریج اڈاپٹرز](./adapters/README.md) دیکھیں
- [ایڈوانسڈ خصوصیات](./features/encryption.md) کے بارے میں جانیں
