---
description: "Les types TypeScript de Strata Storage : Platform, StorageType, StrataConfig et la configuration du chiffrement, de la compression, de la synchro et du TTL."
---

# Définitions de types

Toutes les définitions de types TypeScript de Strata Storage.

## Types de base {#core-types}

### Platform {#platform}

```typescript
type Platform = 'web' | 'ios' | 'android' | 'node' | 'auto';
```

Les plateformes prises en charge par Strata Storage.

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

Les types d’adaptateurs de stockage disponibles.

## Types de configuration {#configuration-types}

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

L’interface principale de configuration de Strata. Il n’y a ni champ `strategy` ni type `StorageStrategy` ; rangez plutôt vos stockages préférés par ordre dans `defaultStorages`.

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

Les options de configuration du chiffrement.

### CompressionConfig {#compressionconfig}

```typescript
interface CompressionConfig {
  enabled?: boolean;
  algorithm?: 'lz';
  threshold?: number;
}
```

Les options de configuration de la compression.

### SyncConfig {#syncconfig}

```typescript
interface SyncConfig {
  enabled?: boolean;
  interval?: number;
  storages?: StorageType[];
  conflictResolution?: 'latest' | 'merge' | ((conflicts: unknown[]) => unknown);
}
```

Les options de configuration de la synchronisation.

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

Les options de configuration de la durée de vie.

## Types de stockage {#storage-types}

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

Les options des opérations de stockage.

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

La structure interne d’une valeur stockée.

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

La structure d’un événement de changement. `source` est la *catégorie* du changement : `'local'` (fait par cette instance), `'remote'` (venu d’un autre onglet ou d’une autre fenêtre, par BroadcastChannel ou un événement `storage` natif) ou `'sync'` (réservé). Ce n’est pas un identifiant d’onglet ou de fenêtre. Il n’y a pas de champ `type` ; filtrez dans la fonction de rappel sur `change.key` et la présence de `newValue`/`oldValue`.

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

Les capacités d’un adaptateur de stockage.

## Types d’opérations {#operation-types}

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

Les options pour effacer le stockage.

### SizeInfo {#sizeinfo}

```typescript
interface SizeInfo {
  total: number;
  count: number;
  byStorage?: Record<StorageType, number>;
  byKey?: Record<string, number>;
}
```

Les informations de taille du stockage.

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

Les options pour exporter des données.

### ImportOptions {#importoptions}

```typescript
interface ImportOptions {
  format?: ExportFormat;
  storage?: StorageType;
  overwrite?: boolean;
  merge?: 'replace' | 'deep' | 'shallow';
}
```

Les options pour importer des données.

### ExportFormat {#exportformat}

```typescript
type ExportFormat = 'json';
```

Le format d’export pris en charge. JSON est le seul format implémenté.

## Types de requêtes {#query-types}

### QueryCondition {#querycondition}

```typescript
type QueryCondition = {
  [key: string]: unknown | QueryOperators;
};
```

Une requête associe des chemins de champ dans la valeur stockée (par exemple `status`, `profile.role`) à une valeur littérale (comparée avec `$eq`) ou à un objet `QueryOperators`. Les champs de l’enveloppe comme `tags` et `created` ne sont pas interrogeables.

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

Ces 14 opérateurs forment la liste complète. Il n’y a pas d’opérateurs `$startsWith` / `$contains` / `$containsAny` / `$containsAll` : utilisez `$regex` pour un préfixe ou une sous-chaîne (par exemple `{ $regex: '^prefix' }`) et `$in` pour l’appartenance.

### QueryOptions {#queryoptions}

```typescript
interface QueryOptions {
  limit?: number;
  skip?: number;
  sort?: string | { [field: string]: 1 | -1 };
  select?: string[];
}
```

La mise en forme des résultats, appliquée par `query()` après la comparaison.

## Types d’adaptateurs {#adapter-types}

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

L’interface d’un adaptateur de stockage.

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

L’interface de transaction pour les opérations atomiques. Obtenez-en une par la méthode facultative `transaction(): Promise<Transaction>` de l’adaptateur, puis appelez `commit()` ou `rollback()`.

## Types de fonctions de rappel {#callback-types}

### SubscriptionCallback {#subscriptioncallback}

```typescript
type SubscriptionCallback = (change: StorageChange) => void;
```

La fonction de rappel des abonnements aux changements.

### UnsubscribeFunction {#unsubscribefunction}

```typescript
type UnsubscribeFunction = () => void;
```

La fonction pour se désabonner des changements.

## Types de migration {#migration-types}

### Migration {#migration}

```typescript
interface Migration {
  version: number;
  description?: string;
  up: (adapter: StorageAdapter) => Promise<void>;
  down?: (adapter: StorageAdapter) => Promise<void>;
}
```

La structure d’une définition de migration. Les migrations s’appliquent à un `StorageAdapter` par `MigrationManager` (expérimental, au niveau de l’adaptateur).

## Types d’erreurs {#error-types}

Voir les [classes d’erreur](./errors.md) pour les définitions des types d’erreur.

## Étapes suivantes {#next-steps}

- Découvrez les [classes d’erreur](./errors.md)
- Parcourez les [adaptateurs de stockage](../adapters/README.md)
- Lisez la [référence de l’API](../README.md)