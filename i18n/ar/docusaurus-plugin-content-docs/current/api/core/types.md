---
description: "أنواع TypeScript في Strata Storage: ‏Platform وStorageType وStrataConfig وأشكال إعدادات التشفير والضغط والمزامنة وTTL، حقلًا بحقل."
---

# تعريفات الأنواع

تعريفات أنواع TypeScript الكاملة في Strata Storage.

## الأنواع الأساسية {#core-types}

### Platform {#platform}

```typescript
type Platform = 'web' | 'ios' | 'android' | 'node' | 'auto';
```

المنصات التي يدعمها Strata Storage.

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

أنواع محوّلات التخزين المتاحة.

## أنواع الإعدادات {#configuration-types}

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

واجهة الإعدادات الرئيسية في Strata. لا يوجد حقل `strategy` ولا نوع `StorageStrategy`؛ وبدلًا منهما تُرتب أماكن التخزين المفضلة في `defaultStorages`.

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

خيارات ضبط التشفير.

### CompressionConfig {#compressionconfig}

```typescript
interface CompressionConfig {
  enabled?: boolean;
  algorithm?: 'lz';
  threshold?: number;
}
```

خيارات ضبط الضغط.

### SyncConfig {#syncconfig}

```typescript
interface SyncConfig {
  enabled?: boolean;
  interval?: number;
  storages?: StorageType[];
  conflictResolution?: 'latest' | 'merge' | ((conflicts: unknown[]) => unknown);
}
```

خيارات ضبط المزامنة.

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

خيارات ضبط مدة الصلاحية.

## أنواع التخزين {#storage-types}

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

خيارات عمليات التخزين.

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

البنية الداخلية للقيمة المخزّنة.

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

بنية حدث تغيّر التخزين. `source` هي *فئة* التغيير: `'local'` (تغيير أجراه هذا المثيل) أو `'remote'` (تغيير من علامة تبويب أو نافذة أخرى، يصل عبر BroadcastChannel أو حدث `storage` الأصلي) أو `'sync'` (محجوزة)، وليست معرّف علامة تبويب أو نافذة. ولا يوجد حقل `type`؛ تجري التصفية داخل دالة الاستدعاء حسب `change.key` ووجود `newValue`/`oldValue`.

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

قدرات محوّل التخزين.

## أنواع العمليات {#operation-types}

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

خيارات مسح التخزين.

### SizeInfo {#sizeinfo}

```typescript
interface SizeInfo {
  total: number;
  count: number;
  byStorage?: Record<StorageType, number>;
  byKey?: Record<string, number>;
}
```

معلومات حجم التخزين.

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

خيارات تصدير البيانات.

### ImportOptions {#importoptions}

```typescript
interface ImportOptions {
  format?: ExportFormat;
  storage?: StorageType;
  overwrite?: boolean;
  merge?: 'replace' | 'deep' | 'shallow';
}
```

خيارات استيراد البيانات.

### ExportFormat {#exportformat}

```typescript
type ExportFormat = 'json';
```

صيغة التصدير المدعومة. JSON هي الصيغة الوحيدة المنفذة.

## أنواع الاستعلام {#query-types}

### QueryCondition {#querycondition}

```typescript
type QueryCondition = {
  [key: string]: unknown | QueryOperators;
};
```

يربط الاستعلام مسارات الحقول داخل القيمة المخزّنة (مثل `status` و`profile.role`) إما بقيمة حرفية (تُطابق بـ `$eq`) أو بكائن `QueryOperators`. ولا يمكن الاستعلام عن حقول الغلاف مثل `tags` و`created`.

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

هذه المعاملات البالغ عددها 14 هي المجموعة المدعومة كاملة. لا توجد معاملات `$startsWith` / `$contains` / `$containsAny` / `$containsAll`؛ تُستخدم `$regex` لمطابقة البادئة أو الجزء (مثل `{ $regex: '^prefix' }`) و`$in` للانتماء إلى مجموعة.

### QueryOptions {#queryoptions}

```typescript
interface QueryOptions {
  limit?: number;
  skip?: number;
  sort?: string | { [field: string]: 1 | -1 };
  select?: string[];
}
```

تشكيل النتائج الذي تطبقه `query()` بعد المطابقة.

## أنواع المحوّلات {#adapter-types}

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

واجهة محوّل التخزين.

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

واجهة المعاملة للعمليات الذرية. يُحصل عليها عبر دالة المحوّل الاختيارية `transaction(): Promise<Transaction>`، ثم `commit()` أو `rollback()`.

## أنواع دوال الاستدعاء {#callback-types}

### SubscriptionCallback {#subscriptioncallback}

```typescript
type SubscriptionCallback = (change: StorageChange) => void;
```

دالة استدعاء لاشتراكات تغيّر التخزين.

### UnsubscribeFunction {#unsubscribefunction}

```typescript
type UnsubscribeFunction = () => void;
```

دالة لإلغاء الاشتراك في التغييرات.

## أنواع الترحيل {#migration-types}

### Migration {#migration}

```typescript
interface Migration {
  version: number;
  description?: string;
  up: (adapter: StorageAdapter) => Promise<void>;
  down?: (adapter: StorageAdapter) => Promise<void>;
}
```

بنية تعريف الترحيل. تعمل عمليات الترحيل على `StorageAdapter` عبر `MigrationManager` (تجريبي، على مستوى المحوّل).

## أنواع الأخطاء {#error-types}

تعريفات أنواع الأخطاء في [فئات الأخطاء](./errors.md).

## الخطوات التالية {#next-steps}

- التعرف على [فئات الأخطاء](./errors.md)
- استكشاف [محوّلات التخزين](../adapters/README.md)
- قراءة [مرجع API](../README.md)