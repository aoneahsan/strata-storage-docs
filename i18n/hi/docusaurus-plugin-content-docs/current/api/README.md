---
description: "Strata Storage का API रेफ़रेंस: Strata क्लास, टाइप परिभाषाएँ और एरर क्लास, वेब और Capacitor का हर अडैप्टर, और ज़रूरत पर चालू होने वाले फ़ीचर मॉड्यूल।"
---

# API रेफ़रेंस

Strata Storage के API का पूरा दस्तावेज़।

## कोर API {#core-api}

### [Strata क्लास](./core/strata.md) {#strata-class}
स्टोरेज के साथ काम करने की मुख्य क्लास। स्टोरेज के हर काम के लिए इसमें मेथड हैं।

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage(config);
```

### [टाइप परिभाषाएँ](./core/types.md) {#type-definitions}
पूरी लाइब्रेरी में इस्तेमाल होने वाले TypeScript इंटरफ़ेस और टाइप परिभाषाएँ।

### [एरर क्लास](./core/errors.md) {#error-classes}
एरर संभालने और डीबग करने को आसान बनाने वाली अलग एरर क्लास।

## स्टोरेज अडैप्टर {#storage-adapters}

### [अडैप्टर: एक नज़र में](./adapters/README.md) {#adapter-overview}
कौन-से स्टोरेज अडैप्टर मौजूद हैं और हर एक क्या कर सकता है।

### वेब अडैप्टर {#web-adapters}
- [Memory अडैप्टर](./adapters/web/memory.md) - मेमोरी में स्टोरेज
- [LocalStorage अडैप्टर](./adapters/web/localstorage.md) - ब्राउज़र में टिकाऊ स्टोरेज
- [SessionStorage अडैप्टर](./adapters/web/sessionstorage.md) - सेशन तक का स्टोरेज
- [IndexedDB अडैप्टर](./adapters/web/indexeddb.md) - बड़े डेटा के लिए डेटाबेस स्टोरेज
- [Cookie अडैप्टर](./adapters/web/cookies.md) - HTTP cookie में स्टोरेज
- [Cache अडैप्टर](./adapters/web/cache.md) - Service Worker के कैश में स्टोरेज

### Capacitor अडैप्टर {#capacitor-adapters}
- [Preferences अडैप्टर](./adapters/capacitor/preferences.md) - नेटिव प्राथमिकताएँ
- [SQLite अडैप्टर](./adapters/capacitor/sqlite.md) - SQL डेटाबेस में स्टोरेज
- [Secure अडैप्टर](./adapters/capacitor/secure.md) - एन्क्रिप्ट किया हुआ सुरक्षित स्टोरेज
- [Filesystem अडैप्टर](./adapters/capacitor/filesystem.md) - फ़ाइलों में स्टोरेज

## फ़ीचर {#features}

### [एन्क्रिप्शन](./features/encryption.md) {#encryption}
डेटा को सुरक्षित रखने के लिए AES-GCM एन्क्रिप्शन।

```typescript
const encrypted = await encryptionManager.encrypt(data, password);
const decrypted = await encryptionManager.decrypt(encrypted, password);
```

### [कम्प्रेशन](./features/compression.md) {#compression}
कम जगह में स्टोर करने के लिए LZ पर आधारित कम्प्रेशन।

```typescript
const compressed = await compressionManager.compress(data);
const decompressed = await compressionManager.decompress(compressed);
```

### [सिंक](./features/sync.md) {#synchronization}
टैब और विंडो के बीच सिंक।

```typescript
storage.subscribe((change) => {
  console.log('Storage changed:', change);
});
```

### [TTL का प्रबंधन](./features/ttl.md) {#ttl-management}
समय-सीमा, जिसके बाद वैल्यू अपने आप ख़त्म हो जाती है।

```typescript
await storage.set('temp', data, { ttl: 60000 }); // Expires in 1 minute
```

### [क्वेरी इंजन](./features/query.md) {#query-engine}
स्टोर किए डेटा पर उन्नत क्वेरी।

```typescript
const results = await storage.query({
  tags: { $in: ['important'] },
  created: { $gt: new Date('2024-01-01') }
});
```

### [माइग्रेशन के टूल](./features/migration.md) {#migration-utilities}
स्कीमा के एक वर्शन से दूसरे में डेटा ले जाने के टूल।

> **प्रायोगिक:** `MigrationManager`, `strata-storage` से एक्सपोर्ट होता है, पर यह अडैप्टर के स्तर का अलग टूल है। इसे `StrataConfig` से कॉन्फ़िगर **नहीं** किया जाता (`new Strata(...)` में `migrations` नाम का कोई विकल्प नहीं है)। यह सीधे उस स्टोरेज अडैप्टर पर काम करता है जो पहले से शुरू हो चुका हो।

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

## झटपट रेफ़रेंस {#quick-reference}

### बुनियादी काम {#basic-operations}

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

### उन्नत काम {#advanced-operations}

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

### सहायक फ़ंक्शन {#utility-functions}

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

## फ़्रेमवर्क के साथ {#framework-integration}

- [React Hooks](../examples/frameworks/react.md)
- [Vue कंपोज़ेबल](../examples/frameworks/vue.md)
- [Angular सर्विस](../examples/frameworks/angular.md)

## आगे क्या {#next-steps}

- [Strata क्लास API](./core/strata.md) का दस्तावेज़ पढ़ें
- [स्टोरेज अडैप्टर](./adapters/README.md) देखें
- [उन्नत फ़ीचर](./features/encryption.md) के बारे में जानें
