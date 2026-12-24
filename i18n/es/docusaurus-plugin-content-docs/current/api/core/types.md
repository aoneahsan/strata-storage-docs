---
description: "Los tipos de TypeScript de Strata Storage: Platform, StorageType, StrataConfig y las formas de configurar cifrado, compresión, sincronización y TTL."
---

# Definiciones de tipos

Las definiciones de tipos de TypeScript completas de Strata Storage.

## Tipos principales {#core-types}

### Platform {#platform}

```typescript
type Platform = 'web' | 'ios' | 'android' | 'node' | 'auto';
```

Plataformas que admite Strata Storage.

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

Tipos de adaptador de almacenamiento disponibles.

## Tipos de configuración {#configuration-types}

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

Interfaz principal de configuración de Strata. No hay un campo `strategy` ni un tipo `StorageStrategy`: ordena tus almacenes preferidos en `defaultStorages`.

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

Opciones de configuración del cifrado.

### CompressionConfig {#compressionconfig}

```typescript
interface CompressionConfig {
  enabled?: boolean;
  algorithm?: 'lz';
  threshold?: number;
}
```

Opciones de configuración de la compresión.

### SyncConfig {#syncconfig}

```typescript
interface SyncConfig {
  enabled?: boolean;
  interval?: number;
  storages?: StorageType[];
  conflictResolution?: 'latest' | 'merge' | ((conflicts: unknown[]) => unknown);
}
```

Opciones de configuración de la sincronización.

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

Opciones de configuración del tiempo de vida.

## Tipos de almacenamiento {#storage-types}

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

Opciones de las operaciones de almacenamiento.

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

Estructura interna de un valor guardado.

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

Estructura del evento de cambio. `source` es la *categoría* del cambio: `'local'` (lo hizo esta instancia), `'remote'` (vino de otra pestaña o ventana, por BroadcastChannel o por un evento `storage` nativo) o `'sync'` (reservado); no identifica una pestaña o ventana. No hay un campo `type`; filtra dentro del callback por `change.key` y por la presencia de `newValue`/`oldValue`.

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

Capacidades de un adaptador de almacenamiento.

## Tipos de operación {#operation-types}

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

Opciones para borrar el almacenamiento.

### SizeInfo {#sizeinfo}

```typescript
interface SizeInfo {
  total: number;
  count: number;
  byStorage?: Record<StorageType, number>;
  byKey?: Record<string, number>;
}
```

Información del tamaño del almacenamiento.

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

Opciones para exportar datos.

### ImportOptions {#importoptions}

```typescript
interface ImportOptions {
  format?: ExportFormat;
  storage?: StorageType;
  overwrite?: boolean;
  merge?: 'replace' | 'deep' | 'shallow';
}
```

Opciones para importar datos.

### ExportFormat {#exportformat}

```typescript
type ExportFormat = 'json';
```

Formato de exportación admitido. JSON es el único formato implementado.

## Tipos de consulta {#query-types}

### QueryCondition {#querycondition}

```typescript
type QueryCondition = {
  [key: string]: unknown | QueryOperators;
};
```

Una consulta relaciona rutas de campo dentro del valor guardado (por ejemplo, `status`, `profile.role`) con un literal (se compara con `$eq`) o con un objeto `QueryOperators`. Los campos del envoltorio, como `tags` y `created`, no se pueden consultar.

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

Estos 14 operadores son el conjunto completo que se admite. No existen los operadores `$startsWith` / `$contains` / `$containsAny` / `$containsAll`: usa `$regex` para buscar por prefijo o subcadena (por ejemplo, `{ $regex: '^prefix' }`) y `$in` para comprobar si está en una lista.

### QueryOptions {#queryoptions}

```typescript
interface QueryOptions {
  limit?: number;
  skip?: number;
  sort?: string | { [field: string]: 1 | -1 };
  select?: string[];
}
```

Forma del resultado que aplica `query()` después de comparar.

## Tipos de adaptador {#adapter-types}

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

Interfaz de un adaptador de almacenamiento.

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

Interfaz de transacción para operaciones atómicas. Consigue una con el método opcional del adaptador `transaction(): Promise<Transaction>` y luego llama a `commit()` o `rollback()`.

## Tipos de callback {#callback-types}

### SubscriptionCallback {#subscriptioncallback}

```typescript
type SubscriptionCallback = (change: StorageChange) => void;
```

Callback para las suscripciones a cambios.

### UnsubscribeFunction {#unsubscribefunction}

```typescript
type UnsubscribeFunction = () => void;
```

Función para dejar de recibir cambios.

## Tipos de migración {#migration-types}

### Migration {#migration}

```typescript
interface Migration {
  version: number;
  description?: string;
  up: (adapter: StorageAdapter) => Promise<void>;
  down?: (adapter: StorageAdapter) => Promise<void>;
}
```

Estructura que define una migración. Las migraciones se ejecutan sobre un `StorageAdapter` con `MigrationManager` (experimental, en el nivel del adaptador).

## Tipos de error {#error-types}

Consulta las definiciones de los tipos de error en [Clases de error](./errors.md).

## Siguientes pasos {#next-steps}

- Conoce las [clases de error](./errors.md)
- Explora los [adaptadores de almacenamiento](../adapters/README.md)
- Lee la [referencia de la API](../README.md)