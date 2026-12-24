---
description: "Strata Storage के TypeScript टाइप: Platform, StorageType, StrataConfig और एन्क्रिप्शन, कम्प्रेशन, सिंक और TTL के कॉन्फ़िगरेशन, एक-एक फ़ील्ड समेत।"
---

# टाइप परिभाषाएँ

Strata Storage की TypeScript की सारी टाइप परिभाषाएँ।

## कोर टाइप {#core-types}

### Platform {#platform}

```typescript
type Platform = 'web' | 'ios' | 'android' | 'node' | 'auto';
```

वे प्लैटफ़ॉर्म जिनका Strata Storage सपोर्ट करता है।

### StorageType {#storagetype}

```typescript
type StorageType = 
  | 'memory'
  | 'localStorage'
  | 'sessionStorage'
  | 'indexedDB'
  | 'cookies'
  | 'cache'
  | 'url'
  | 'preferences'
  | 'sqlite'
  | 'secure'
  | 'filesystem';
```

उपलब्ध स्टोरेज अडैप्टर के टाइप।

## कॉन्फ़िगरेशन के टाइप {#configuration-types}

### StrataConfig {#strataconfig}

```typescript
interface StrataConfig {
  platform?: Platform;
  namespace?: string;
  defaultStorages?: StorageType[];
  defaultStorage?: StorageType; // normalized into defaultStorages
  adapters?: {
    [K in StorageType]?: boolean | Record<string, unknown>;
  };
  encryption?: EncryptionConfig;
  compression?: CompressionConfig;
  sync?: SyncConfig;
  ttl?: TTLConfig;
}
```

Strata के कॉन्फ़िगरेशन का मुख्य इंटरफ़ेस। इसमें न `strategy` फ़ील्ड है, न `StorageStrategy` टाइप; इनकी जगह अपनी पसंद के स्टोरेज `defaultStorages` में क्रम से लिखें।

### EncryptionConfig {#encryptionconfig}

```typescript
interface EncryptionConfig {
  enabled?: boolean;
  password?: string;
  algorithm?: 'AES-GCM' | 'AES-CBC';
  keyLength?: 128 | 192 | 256;
  keyDerivation?: 'PBKDF2';
  iterations?: number;
  saltLength?: number;
}
```

एन्क्रिप्शन के कॉन्फ़िगरेशन के विकल्प।

### CompressionConfig {#compressionconfig}

```typescript
interface CompressionConfig {
  enabled?: boolean;
  algorithm?: 'lz';
  threshold?: number;
}
```

कम्प्रेशन के कॉन्फ़िगरेशन के विकल्प।

### SyncConfig {#syncconfig}

```typescript
interface SyncConfig {
  enabled?: boolean;
  interval?: number;
  storages?: StorageType[];
  conflictResolution?: 'latest' | 'merge' | ((conflicts: unknown[]) => unknown);
}
```

सिंक के कॉन्फ़िगरेशन के विकल्प।

### TTLConfig {#ttlconfig}

```typescript
interface TTLConfig {
  defaultTTL?: number;
  cleanupInterval?: number;
  autoCleanup?: boolean;
  batchSize?: number;
  onExpire?: (keys: string[]) => void;
}
```

समय-सीमा के कॉन्फ़िगरेशन के विकल्प।

## स्टोरेज के टाइप {#storage-types}

### StorageOptions {#storageoptions}

```typescript
interface StorageOptions {
  storage?: StorageType | StorageType[];
  encrypt?: boolean;
  encryptionPassword?: string;
  skipDecryption?: boolean;
  ignoreDecryptionErrors?: boolean;
  compress?: boolean;
  ttl?: number;
  sliding?: boolean;
  expireAt?: Date | number;
  expireAfter?: Date | number;
  tags?: string[];
  metadata?: Record<string, unknown>;
}
```

स्टोरेज के कामों के विकल्प।

### StorageValue {#storagevalue}

```typescript
interface StorageValue<T = unknown> {
  value: T;
  created: number;
  updated: number;
  expires?: number;
  tags?: string[];
  metadata?: Record<string, unknown>;
  encrypted?: boolean;
  compressed?: boolean;
}
```

स्टोर की हुई वैल्यू की अंदरूनी बनावट।

### StorageChange {#storagechange}

```typescript
interface StorageChange<T = unknown> {
  key: string;
  oldValue?: T;
  newValue?: T;
  source: 'local' | 'remote' | 'sync';
  storage: StorageType;
  timestamp: number;
}
```

स्टोरेज के बदलाव वाले इवेंट की बनावट। `source` बदलाव की *श्रेणी* है: `'local'` (इसी इंस्टेंस का किया बदलाव), `'remote'` (किसी दूसरे टैब या विंडो का बदलाव, जो BroadcastChannel या ब्राउज़र के अपने `storage` इवेंट से आया) या `'sync'` (आगे के लिए आरक्षित); यह टैब या विंडो की पहचान नहीं है। `type` नाम का फ़ील्ड नहीं है; कॉलबैक के अंदर `change.key` और `newValue`/`oldValue` के होने से छाँटें।

### StorageCapabilities {#storagecapabilities}

```typescript
interface StorageCapabilities {
  persistent: boolean;
  synchronous: boolean;
  observable: boolean;
  transactional: boolean;
  queryable: boolean;
  maxSize: number; // bytes, -1 for unlimited
  binary: boolean;
  encrypted: boolean;
  crossTab: boolean;
}
```

स्टोरेज अडैप्टर की क्षमताएँ।

## कामों के टाइप {#operation-types}

### ClearOptions {#clearoptions}

```typescript
interface ClearOptions {
  pattern?: string | RegExp;
  prefix?: string;
  tags?: string[];
  expiredOnly?: boolean;
  olderThan?: Date | number;
  namespace?: string;
}
```

स्टोरेज साफ़ करने के विकल्प।

### SizeInfo {#sizeinfo}

```typescript
interface SizeInfo {
  total: number;
  count: number;
  byStorage?: Record<StorageType, number>;
  byKey?: Record<string, number>;
}
```

स्टोरेज के आकार की जानकारी।

### ExportOptions {#exportoptions}

```typescript
interface ExportOptions {
  format?: ExportFormat;
  includeMetadata?: boolean;
  keys?: string[];
  storage?: StorageType;
  pretty?: boolean;
}
```

डेटा एक्सपोर्ट करने के विकल्प।

### ImportOptions {#importoptions}

```typescript
interface ImportOptions {
  format?: ExportFormat;
  storage?: StorageType;
  overwrite?: boolean;
  merge?: 'replace' | 'deep' | 'shallow';
}
```

डेटा इंपोर्ट करने के विकल्प।

### ExportFormat {#exportformat}

```typescript
type ExportFormat = 'json';
```

एक्सपोर्ट का सपोर्ट किया फ़ॉर्मैट। अभी सिर्फ़ JSON बना है।

## क्वेरी के टाइप {#query-types}

### QueryCondition {#querycondition}

```typescript
type QueryCondition = {
  [key: string]: unknown | QueryOperators;
};
```

क्वेरी स्टोर की हुई वैल्यू के अंदर के फ़ील्ड पाथ (जैसे `status`, `profile.role`) को या तो सीधी वैल्यू से जोड़ती है (`$eq` से मिलान) या `QueryOperators` ऑब्जेक्ट से। रैपर के फ़ील्ड, जैसे `tags` और `created`, पर क्वेरी नहीं हो सकती।

```typescript
// examples
{ status: 'active' }                // status === 'active'
{ 'profile.role': { $in: ['admin', 'owner'] } }
{ startedAt: { $gte: Date.now() - 86400000 } }
```

### QueryOperators {#queryoperators}

```typescript
interface QueryOperators {
  $eq?: unknown;
  $ne?: unknown;
  $gt?: number | string;
  $gte?: number | string;
  $lt?: number | string;
  $lte?: number | string;
  $in?: unknown[];
  $nin?: unknown[];
  $regex?: string | RegExp;
  $exists?: boolean;
  $type?: string;
  $and?: QueryCondition[];
  $or?: QueryCondition[];
  $not?: QueryCondition;
}
```

सपोर्ट किए गए सारे ऑपरेटर ये 14 ही हैं। `$startsWith` / `$contains` / `$containsAny` / `$containsAll` नाम के ऑपरेटर नहीं हैं; शुरुआत या बीच के हिस्से के मिलान के लिए `$regex` (जैसे `{ $regex: '^prefix' }`) और सूची में होने की जाँच के लिए `$in` इस्तेमाल करें।

### QueryOptions {#queryoptions}

```typescript
interface QueryOptions {
  limit?: number;
  skip?: number;
  sort?: string | { [field: string]: 1 | -1 };
  select?: string[];
}
```

मिलान के बाद `query()` नतीजों को कैसे सजाता है।

## अडैप्टर के टाइप {#adapter-types}

### StorageAdapter {#storageadapter}

```typescript
interface StorageAdapter {
  readonly name: StorageType;
  readonly capabilities: StorageCapabilities;
  
  initialize(config?: unknown): Promise<void>;
  isAvailable(): Promise<boolean>;
  
  get<T = unknown>(key: string): Promise<StorageValue<T> | null>;
  set<T = unknown>(key: string, value: StorageValue<T>): Promise<void>;
  remove(key: string): Promise<void>;
  has(key: string): Promise<boolean>;
  clear(options?: ClearOptions): Promise<void>;
  keys(pattern?: string | RegExp): Promise<string[]>;
  size(detailed?: boolean): Promise<SizeInfo>;
  
  subscribe(callback: SubscriptionCallback): UnsubscribeFunction;
  close(): Promise<void>;
  transaction?(): Promise<Transaction>;
  query?<T = unknown>(
    condition: QueryCondition
  ): Promise<Array<{ key: string; value: T }>>;
}
```

स्टोरेज अडैप्टर का इंटरफ़ेस।

### Transaction {#transaction}

```typescript
interface Transaction {
  get<T = unknown>(key: string): Promise<T | null>;
  set<T = unknown>(key: string, value: T): Promise<void>;
  remove(key: string): Promise<void>;
  commit(): Promise<void>;
  rollback(): Promise<void>;
}
```

एक साथ पूरे होने वाले कामों के लिए ट्रांज़ैक्शन का इंटरफ़ेस। इसे अडैप्टर के वैकल्पिक मेथड `transaction(): Promise<Transaction>` से लें, फिर `commit()` या `rollback()` करें।

## कॉलबैक के टाइप {#callback-types}

### SubscriptionCallback {#subscriptioncallback}

```typescript
type SubscriptionCallback = (change: StorageChange) => void;
```

स्टोरेज के बदलाव वाले सब्सक्रिप्शन का कॉलबैक।

### UnsubscribeFunction {#unsubscribefunction}

```typescript
type UnsubscribeFunction = () => void;
```

बदलाव का सब्सक्रिप्शन बंद करने का फ़ंक्शन।

## माइग्रेशन के टाइप {#migration-types}

### Migration {#migration}

```typescript
interface Migration {
  version: number;
  description?: string;
  up: (adapter: StorageAdapter) => Promise<void>;
  down?: (adapter: StorageAdapter) => Promise<void>;
}
```

माइग्रेशन की परिभाषा की बनावट। माइग्रेशन `MigrationManager` (प्रायोगिक, अडैप्टर के स्तर पर) से `StorageAdapter` पर चलते हैं।

## एरर के टाइप {#error-types}

एरर टाइप की परिभाषाएँ [एरर क्लास](./errors.md) में देखें।

## आगे क्या {#next-steps}

- [एरर क्लास](./errors.md) के बारे में जानें
- [स्टोरेज अडैप्टर](../adapters/README.md) देखें
- [API रेफ़रेंस](../README.md) पढ़ें