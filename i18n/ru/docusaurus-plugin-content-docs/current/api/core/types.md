---
description: "Типы TypeScript в Strata Storage: Platform, StorageType, StrataConfig и конфигурации шифрования, сжатия, синхронизации и TTL, разобранные поле за полем."
---

# Определения типов

Все определения типов TypeScript для Strata Storage.

## Основные типы {#core-types}

### Platform {#platform}

```typescript
type Platform = 'web' | 'ios' | 'android' | 'node' | 'auto';
```

Платформы, которые поддерживает Strata Storage.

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

Доступные типы адаптеров хранилищ.

## Типы конфигурации {#configuration-types}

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

Главный интерфейс конфигурации Strata. Поля `strategy` и типа `StorageStrategy` нет: порядок предпочтительных хранилищ задаётся в `defaultStorages`.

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

Опции конфигурации шифрования.

### CompressionConfig {#compressionconfig}

```typescript
interface CompressionConfig {
  enabled?: boolean;
  algorithm?: 'lz';
  threshold?: number;
}
```

Опции конфигурации сжатия.

### SyncConfig {#syncconfig}

```typescript
interface SyncConfig {
  enabled?: boolean;
  interval?: number;
  storages?: StorageType[];
  conflictResolution?: 'latest' | 'merge' | ((conflicts: unknown[]) => unknown);
}
```

Опции конфигурации синхронизации.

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

Опции конфигурации срока действия.

## Типы хранилища {#storage-types}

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

Опции операций с хранилищем.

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

Внутренняя структура сохранённого значения.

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

Структура события изменения. `source` — это *категория* изменения, а не идентификатор вкладки или окна: `'local'` (изменил этот экземпляр), `'remote'` (изменение из другой вкладки или окна, пришедшее через BroadcastChannel или нативное событие `storage`) или `'sync'` (зарезервировано). Поля `type` нет; отбирайте события внутри колбэка по `change.key` и наличию `newValue`/`oldValue`.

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

Возможности адаптера хранилища.

## Типы операций {#operation-types}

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

Опции очистки хранилища.

### SizeInfo {#sizeinfo}

```typescript
interface SizeInfo {
  total: number;
  count: number;
  byStorage?: Record<StorageType, number>;
  byKey?: Record<string, number>;
}
```

Сведения о размере хранилища.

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

Опции экспорта данных.

### ImportOptions {#importoptions}

```typescript
interface ImportOptions {
  format?: ExportFormat;
  storage?: StorageType;
  overwrite?: boolean;
  merge?: 'replace' | 'deep' | 'shallow';
}
```

Опции импорта данных.

### ExportFormat {#exportformat}

```typescript
type ExportFormat = 'json';
```

Поддерживаемый формат экспорта. Реализован только JSON.

## Типы запросов {#query-types}

### QueryCondition {#querycondition}

```typescript
type QueryCondition = {
  [key: string]: unknown | QueryOperators;
};
```

Запрос сопоставляет пути к полям внутри сохранённого значения (например, `status`, `profile.role`) с литералом (сравнение через `$eq`) или объектом `QueryOperators`. Поля обёртки, такие как `tags` и `created`, в запросах недоступны.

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

Эти 14 операторов — полный поддерживаемый набор. Операторов `$startsWith` / `$contains` / `$containsAny` / `$containsAll` нет: для префикса или подстроки берите `$regex` (например, `{ $regex: '^prefix' }`), для принадлежности списку — `$in`.

### QueryOptions {#queryoptions}

```typescript
interface QueryOptions {
  limit?: number;
  skip?: number;
  sort?: string | { [field: string]: 1 | -1 };
  select?: string[];
}
```

Как `query()` оформляет результат после отбора.

## Типы адаптеров {#adapter-types}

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

Интерфейс адаптера хранилища.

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

Интерфейс транзакции для атомарных операций. Получите её через необязательный метод адаптера `transaction(): Promise<Transaction>`, затем вызовите `commit()` или `rollback()`.

## Типы колбэков {#callback-types}

### SubscriptionCallback {#subscriptioncallback}

```typescript
type SubscriptionCallback = (change: StorageChange) => void;
```

Колбэк подписки на изменения в хранилище.

### UnsubscribeFunction {#unsubscribefunction}

```typescript
type UnsubscribeFunction = () => void;
```

Функция для отписки от изменений.

## Типы миграции {#migration-types}

### Migration {#migration}

```typescript
interface Migration {
  version: number;
  description?: string;
  up: (adapter: StorageAdapter) => Promise<void>;
  down?: (adapter: StorageAdapter) => Promise<void>;
}
```

Структура описания миграции. Миграции выполняет `MigrationManager` на `StorageAdapter` (экспериментально, на уровне адаптера).

## Типы ошибок {#error-types}

Определения типов ошибок — на странице [«Классы ошибок»](./errors.md).

## Что дальше {#next-steps}

- Узнайте о [классах ошибок](./errors.md)
- Посмотрите [адаптеры хранилищ](../adapters/README.md)
- Прочитайте [справочник API](../README.md)