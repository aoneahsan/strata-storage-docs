---
description: "Strata Storage کی TypeScript ٹائپس: Platform،‏ StorageType،‏ StrataConfig اور انکرپشن، کمپریشن، سنک اور TTL کی کنفیگریشن، ایک ایک فیلڈ کے ساتھ۔"
---

# ٹائپس کی تعریفیں

Strata Storage کی TypeScript ٹائپس کی تمام تعریفیں۔

## بنیادی ٹائپس {#core-types}

### Platform {#platform}

```typescript
type Platform = 'web' | 'ios' | 'android' | 'node' | 'auto';
```

وہ پلیٹ فارمز جن کی Strata Storage سپورٹ کرتا ہے۔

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

دستیاب اسٹوریج اڈاپٹرز کی اقسام۔

## کنفیگریشن کی ٹائپس {#configuration-types}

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

Strata کی کنفیگریشن کا مرکزی انٹرفیس۔ اس میں نہ `strategy` کا فیلڈ ہے، نہ `StorageStrategy` ٹائپ؛ ان کی جگہ اپنی پسند کی اسٹوریجز `defaultStorages` میں ترتیب سے لکھیں۔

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

انکرپشن کی کنفیگریشن کے آپشنز۔

### CompressionConfig {#compressionconfig}

```typescript
interface CompressionConfig {
  enabled?: boolean;
  algorithm?: 'lz';
  threshold?: number;
}
```

کمپریشن کی کنفیگریشن کے آپشنز۔

### SyncConfig {#syncconfig}

```typescript
interface SyncConfig {
  enabled?: boolean;
  interval?: number;
  storages?: StorageType[];
  conflictResolution?: 'latest' | 'merge' | ((conflicts: unknown[]) => unknown);
}
```

سنک کی کنفیگریشن کے آپشنز۔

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

میعاد کی کنفیگریشن کے آپشنز۔

## اسٹوریج کی ٹائپس {#storage-types}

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

اسٹوریج کے کاموں کے آپشنز۔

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

محفوظ ویلیو کی اندرونی بناوٹ۔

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

اسٹوریج کی تبدیلی کے ایونٹ کی بناوٹ۔ `source` تبدیلی کی *قسم* ہے: `'local'` (اسی انسٹنس کی کی ہوئی تبدیلی)، `'remote'` (کسی دوسرے ٹیب یا ونڈو کی تبدیلی، جو BroadcastChannel یا براؤزر کے اپنے `storage` ایونٹ سے آئی) یا `'sync'` (آئندہ کے لیے مخصوص)؛ یہ ٹیب یا ونڈو کی شناخت نہیں ہے۔ `type` نام کا فیلڈ نہیں ہے؛ کال بیک کے اندر `change.key` اور `newValue`/`oldValue` کی موجودگی سے چھانیں۔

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

اسٹوریج اڈاپٹر کی صلاحیتیں۔

## کاموں کی ٹائپس {#operation-types}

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

اسٹوریج صاف کرنے کے آپشنز۔

### SizeInfo {#sizeinfo}

```typescript
interface SizeInfo {
  total: number;
  count: number;
  byStorage?: Record<StorageType, number>;
  byKey?: Record<string, number>;
}
```

اسٹوریج کے سائز کی معلومات۔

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

ڈیٹا ایکسپورٹ کرنے کے آپشنز۔

### ImportOptions {#importoptions}

```typescript
interface ImportOptions {
  format?: ExportFormat;
  storage?: StorageType;
  overwrite?: boolean;
  merge?: 'replace' | 'deep' | 'shallow';
}
```

ڈیٹا امپورٹ کرنے کے آپشنز۔

### ExportFormat {#exportformat}

```typescript
type ExportFormat = 'json';
```

ایکسپورٹ کا سپورٹ شدہ فارمیٹ۔ ابھی صرف JSON بنا ہے۔

## کوئری کی ٹائپس {#query-types}

### QueryCondition {#querycondition}

```typescript
type QueryCondition = {
  [key: string]: unknown | QueryOperators;
};
```

کوئری محفوظ ویلیو کے اندر کے فیلڈ پاتھ (مثلاً `status`، `profile.role`) کو یا تو سیدھی ویلیو سے جوڑتی ہے (`$eq` سے ملان) یا `QueryOperators` آبجیکٹ سے۔ ریپر کے فیلڈز، جیسے `tags` اور `created`، پر کوئری نہیں ہو سکتی۔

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

سپورٹ شدہ تمام آپریٹرز یہی 14 ہیں۔ `$startsWith` / `$contains` / `$containsAny` / `$containsAll` نام کے آپریٹرز نہیں ہیں؛ شروع یا بیچ کے حصے کے ملان کے لیے `$regex` (مثلاً `{ $regex: '^prefix' }`) اور فہرست میں ہونے کی جانچ کے لیے `$in` استعمال کریں۔

### QueryOptions {#queryoptions}

```typescript
interface QueryOptions {
  limit?: number;
  skip?: number;
  sort?: string | { [field: string]: 1 | -1 };
  select?: string[];
}
```

ملان کے بعد `query()` نتائج کو کیسے ترتیب دیتا ہے۔

## اڈاپٹرز کی ٹائپس {#adapter-types}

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

اسٹوریج اڈاپٹر کا انٹرفیس۔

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

ایک ساتھ مکمل ہونے والے کاموں کے لیے ٹرانزیکشن کا انٹرفیس۔ اسے اڈاپٹر کے اختیاری میتھڈ `transaction(): Promise<Transaction>` سے لیں، پھر `commit()` یا `rollback()` کریں۔

## کال بیک کی ٹائپس {#callback-types}

### SubscriptionCallback {#subscriptioncallback}

```typescript
type SubscriptionCallback = (change: StorageChange) => void;
```

اسٹوریج کی تبدیلی کی سبسکرپشن کا کال بیک۔

### UnsubscribeFunction {#unsubscribefunction}

```typescript
type UnsubscribeFunction = () => void;
```

تبدیلیوں کی سبسکرپشن بند کرنے کا فنکشن۔

## مائیگریشن کی ٹائپس {#migration-types}

### Migration {#migration}

```typescript
interface Migration {
  version: number;
  description?: string;
  up: (adapter: StorageAdapter) => Promise<void>;
  down?: (adapter: StorageAdapter) => Promise<void>;
}
```

مائیگریشن کی تعریف کی بناوٹ۔ مائیگریشنز `MigrationManager` (تجرباتی، اڈاپٹر کی سطح پر) سے `StorageAdapter` پر چلتی ہیں۔

## ایررز کی ٹائپس {#error-types}

ایرر ٹائپس کی تعریفیں [ایرر کلاسز](./errors.md) میں دیکھیں۔

## آگے کیا {#next-steps}

- [ایرر کلاسز](./errors.md) کے بارے میں جانیں
- [اسٹوریج اڈاپٹرز](../adapters/README.md) دیکھیں
- [API حوالہ](../README.md) پڑھیں