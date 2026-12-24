---
description: "Strata 类参考：defineStorage()、默认的 storage 单例和 new Strata()，以及每个方法的参数、返回值和限制。"
---

# Strata 类 API

与 Strata Storage 交互的主类。

## 创建实例 {#creating-an-instance}

有三种方法可以得到能用的存储实例。大多数应用应该使用 `defineStorage()` 或 `strata-storage/default` 中现成的 `storage`；两者都会注册标准的网页适配器，并在首次使用时才初始化，所以你不需要自己调用 `initialize()`。

### `defineStorage(config?)`：推荐 {#definestorageconfig--recommended}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage'],
});
```

返回一个可以直接使用的 `Strata` 实例，已预先注册 memory、`localStorage`、`sessionStorage`、IndexedDB、cookies 和 Cache API。它不依赖任何框架，用法类似 Zustand。在任何地方创建一次，到处导入；不需要 Provider。它在用到时才初始化（每个操作都会在内部等待就绪），所以你可以立即调用 `get`/`set`/`subscribe`。

### 默认的 `storage` 单例 {#default-storage-singleton}

```typescript
import { storage } from 'strata-storage/default';

await storage.set('key', 'value'); // works immediately
```

由与 `defineStorage()` 相同的工厂函数创建。导入它不会执行任何 I/O，初始化在首次使用时进行。如果想在一连串调用之前强制就绪，旁边还导出了 `ensureInitialized()`（它是可选的，重复调用也没有影响）。

### `new Strata(config?)`：手动 {#new-strataconfig--manual}

```typescript
import { Strata, MemoryAdapter } from 'strata-storage';

const storage = new Strata({ defaultStorages: ['memory'] });
storage.registerAdapter(new MemoryAdapter());
await storage.initialize();
```

想完全控制注册哪些适配器时，直接使用构造函数。还导出了 `registerWebAdapters(strata)`，用于在自定义实例上注册同样的默认网页适配器。

#### 参数 {#parameters}

- `config`（可选）：配置对象。见 [StrataConfig](./types.md#strataconfig)。`2.5.0` 新增的恢复字段（`integrity`、`durableWrites`、`mirror`、`autoBackup`）在[恢复和完整性](../features/recovery.md)中说明。

## 方法 {#methods}

### initialize() {#initialize}

```typescript
async initialize(): Promise<void>
```

明确初始化一个实例。`defineStorage()` 和导出的单例会在首次使用时初始化；手动创建的实例在使用前需要注册适配器。

```typescript
import { Strata, registerWebAdapters } from 'strata-storage';

const storage = registerWebAdapters(new Strata());
await storage.initialize();
```

### get() {#get}

```typescript
async get<T = unknown>(key: string, options?: StorageOptions): Promise<T | null>
```

从存储中取得一个值。

#### 参数 {#parameters-1}
- `key`：要取得的键
- `options`（可选）：存储选项

#### 返回值 {#returns}
存储的值；找不到时为 `null`

#### 示例 {#example}
```typescript
// Simple get
const value = await storage.get('username');

// With type
const user = await storage.get<User>('currentUser');

// With options
const data = await storage.get('data', { 
  storage: 'indexedDB',
  skipDecryption: false 
});
```

### set() {#set}

```typescript
async set<T = unknown>(
  key: string, 
  value: T, 
  options?: StorageOptions
): Promise<void>
```

把一个值写入存储。

#### 参数 {#parameters-2}
- `key`：存放值的键
- `value`：要存储的值
- `options`（可选）：存储选项

#### 示例 {#example-1}
```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('username', 'john_doe');

await storage.set('draft', { status: 'editing' }, {
  storage: 'indexedDB',
  ttl: 3_600_000,
});
```

原生 `secure` 存储需要注册 Capacitor 适配器。加密和压缩需要为这些转换配置过的实例；见[原生设置](../../guides/platforms/capacitor.md)、[加密](../features/encryption.md)和[压缩](../features/compression.md)指南。

### remove() {#remove}

```typescript
async remove(key: string, options?: StorageOptions): Promise<void>
```

从存储中删除一个值。

#### 参数 {#parameters-3}
- `key`：要删除的键
- `options`（可选）：存储选项

#### 示例 {#example-2}
```typescript
await storage.remove('tempData');
await storage.remove('draft', { storage: 'indexedDB' });
```

### has() {#has}

```typescript
async has(key: string, options?: StorageOptions): Promise<boolean>
```

检查存储中是否存在某个键。

#### 参数 {#parameters-4}
- `key`：要检查的键
- `options`（可选）：存储选项

#### 返回值 {#returns-1}
键存在时为 `true`，否则为 `false`

#### 示例 {#example-3}
```typescript
if (await storage.has('authToken')) {
  // User is authenticated
}
```

### clear() {#clear}

```typescript
async clear(options?: ClearOptions & StorageOptions): Promise<void>
```

清除存储的数据。

#### 参数 {#parameters-5}
- `options`（可选）：清除选项和存储选项

#### 示例 {#example-4}
```typescript
// Clear all storage
await storage.clear();

// Clear specific storage
await storage.clear({ storage: 'localStorage' });

// Clear with filters (ClearOptions: storage, namespace, prefix, pattern, tags, olderThan, expiredOnly)
await storage.clear({
  prefix: 'temp_',                  // only keys starting with 'temp_'
  olderThan: Date.now() - 86400000  // and created over 24 hours ago
});
```

### keys() {#keys}

```typescript
async keys(
  pattern?: string | RegExp, 
  options?: StorageOptions
): Promise<string[]>
```

取得所有键，可以按模式过滤。

#### 参数 {#parameters-6}
- `pattern`（可选）：用来过滤键的字符串或 RegExp 模式
- `options`（可选）：存储选项

#### 返回值 {#returns-2}
匹配的键组成的数组

#### 示例 {#example-5}
```typescript
// Get all keys
const allKeys = await storage.keys();

// Filter by prefix
const userKeys = await storage.keys('user_');

// Filter by regex
const tempKeys = await storage.keys(/^temp_.*$/);
```

## 同步 API {#synchronous-api}

对于不能用 `await` 读写的界面代码，Strata 以同步形式提供核心操作。在 `2.5.0` 中加入。

```typescript
getSync<T = unknown>(key: string, options?: StorageOptions): T | null
setSync<T = unknown>(key: string, value: T, options?: StorageOptions): void
removeSync(key: string, options?: StorageOptions): void
hasSync(key: string, options?: StorageOptions): boolean
keysSync(pattern?: string | RegExp, options?: StorageOptions): string[]
clearSync(options?: ClearOptions & StorageOptions): void
```

它们只适用于同步适配器：**`memory`、`localStorage`、`sessionStorage`、`cookies` 和 `url`**。没有明确的 `storage` 时，`keysSync`/`clearSync` 会汇总所有支持同步的适配器。查找时会回退到注册表，所以即使异步的 `initialize()` 还没有完成，同步调用也能工作。

```typescript
storage.setSync('lastTab', 'inbox');
const tab = storage.getSync<string>('lastTab'); // 'inbox'
storage.setSync('filters', { status: 'open' }, { storage: 'localStorage', ttl: 60_000 });
storage.keysSync();      // string[] across memory/localStorage/sessionStorage/cookies/url
storage.clearSync();
```

### 约束 {#constraints}

- 指定只支持异步的适配器（`indexedDB`、`cache`、`sqlite`、`filesystem`、`secure`、`preferences`）会抛出 `StorageError`；请改用异步 API。
- 带 `{ encrypt: true }` 或 `{ compress: true }` 的 `setSync` 会抛出错误：加密和压缩本来就是异步的。请使用 `await storage.set(...)`。
- 对加密或压缩存储的值调用 `getSync` 会抛出错误。请用 `await storage.get(...)` 读取。
- 同步 API 支持 TTL、标签和元数据。

### importRawSync() {#importrawsync}

按确切的物理键指定一个外来的 `localStorage` / `sessionStorage` 条目，把它接管为一个 Strata 键，并删除原来的条目。这是为这个库以外的程序写入的数据（直接的 `localStorage.setItem`、使用 Strata 之前的 zustand store）准备的迁移途径，自动的旧键迁移有意从不接管这些数据。在 `3.1.0` 中加入。

```typescript
importRawSync(rawKey: string, key: string, options?: StorageOptions): string | null
```

```typescript
// Before: the app wrote localStorage.setItem('app-theme', 'dark') itself.
storage.importRawSync('app-theme', 'app-theme', { storage: 'localStorage' }); // 'dark'
storage.getSync<string>('app-theme', { storage: 'localStorage' });            // 'dark'
```

- 原始字符串保持原样（不会解析）。
- 返回接管的字符串；没有可接管的内容，或 `key` 处已有值时，返回 `null`。`key` 处已有的值优先，什么都不移动。
- 只有 `localStorage` 和 `sessionStorage` 可以导入。其他适配器会抛出 `StorageError`。
- 只有写入目标成功之后，才会删除来源。从 `3.1.1` 起，当 `keyPrefix: false` 让来源和目标成为同一个物理键时，会保留刚写入的包装记录（ISSUE-14）。

### size() {#size}

```typescript
async size(detailed?: boolean): Promise<SizeInfo>
```

取得存储大小信息。

#### 参数 {#parameters-7}
- `detailed`（可选）：包含详细明细

#### 返回值 {#returns-3}
大小信息对象

#### 示例 {#example-6}
```typescript
const size = await storage.size();
console.log(`Total: ${size.total} bytes, Items: ${size.count}`);

const detailed = await storage.size(true);
console.log('By storage:', detailed.byStorage);
```

### query() {#query}

```typescript
async query<T = unknown>(
  condition: QueryCondition,
  options?: StorageOptions & QueryOptions
): Promise<Array<{ key: string; value: T }>>
```

用高级条件查询存储。条件用**直接的字段名**匹配**解码后的值**（例如 `{ age: { $gte: 18 } }`）；`key`、`tags`、`created` 和 `expires` 这类包装层字段**无法**查询。完整模型和运算符（`$eq $ne $gt $gte $lt $lte $in $nin $regex $exists $type $and $or $not`）见[查询 API](../features/query.md)。

#### 参数 {#parameters-8}
- `condition`：与存储的值匹配的查询条件
- `options`（可选）：存储选项加查询选项（`sort`、`skip`、`limit`、`select`）

#### 返回值 {#returns-4}
匹配的键值对组成的数组

#### 示例 {#example-7}
```typescript
// Query by a value field
const admins = await storage.query({
  role: 'admin'
});

// Range query on a value field
const adults = await storage.query({
  age: { $gte: 18 }
});

// Complex query — bare value fields + logical operators
const results = await storage.query({
  $and: [
    { status: 'active' },
    { score: { $gte: 10 } }
  ]
});
```

### subscribe() {#subscribe}

```typescript
subscribe(
  callback: SubscriptionCallback,
  options?: StorageOptions
): UnsubscribeFunction
```

订阅存储变更。

#### 参数 {#parameters-9}
- `callback`：存储变更时调用的函数
- `options`（可选）：存储选项

#### 返回值 {#returns-5}
用于取消订阅的函数

#### 示例 {#example-8}
```typescript
const unsubscribe = storage.subscribe((change) => {
  console.log(`Key ${change.key} changed`);
  console.log('Old value:', change.oldValue);
  console.log('New value:', change.newValue);
});

// Later...
unsubscribe();
```

#### 哪些后端真的会通知 {#which-backends-actually-deliver}

省略 `options` 时，会连接每个**能发出变更事件**的已注册适配器：`memory`、`localStorage`、`sessionStorage` 和 `url`。`indexedDB`、`cookies` 和 `cache` 没有原生的变更通知，会被跳过，所以不限范围的订阅监听到的后端比已注册的少。这正是预期的结果：监听器能听到所有会发声的后端。

明确指定一个无法观察的后端，会记录一条警告，因为一个永远不会触发的订阅，几乎肯定不是你的本意：

```typescript
storage.subscribe(cb, { storage: 'indexedDB' });
// [strata-storage] subscribe: storage "indexedDB" does not support change events,
// so this subscription will never fire.
```

:::note 2.9.0 之前
不限范围的形式过去会**抛出** `NotSupportedError: Operation 'subscribe' is not supported by indexedDB adapter`，因为它没有跳过无法订阅的后端，而每个默认实例都注册了 `indexedDB`。错误会一直传到建立订阅的地方，常常让应用无法启动。当时的变通办法是限定为 `{ storage: 'localStorage' }`；它现在仍然有效，而且只关心一个后端时更精确。
:::

### export() {#export}

```typescript
async export(options?: ExportOptions): Promise<string>
```

导出存储数据。

#### 参数 {#parameters-10}
- `options`（可选）：导出选项

#### 返回值 {#returns-6}
以字符串形式导出的数据

#### 示例 {#example-9}
```typescript
// Export all data
const backup = await storage.export();

// Export specific keys
const userData = await storage.export({
  keys: ['user', 'preferences', 'settings'],
  format: 'json',
  pretty: true
});
```

### import() {#import}

```typescript
async import(data: string, options?: ImportOptions): Promise<void>
```

导入存储数据。

#### 参数 {#parameters-11}
- `data`：要导入的数据
- `options`（可选）：导入选项

#### 示例 {#example-10}
```typescript
// Import with overwrite
await storage.import(backupData, {
  format: 'json',
  overwrite: true
});

// Import with merge
await storage.import(partialData, {
  merge: 'shallow'
});
```

### snapshot() {#snapshot}

```typescript
async snapshot(options?: ExportOptions): Promise<string>
```

为所有已存数据创建一份可携带、经过完整性验证的备份。在 `2.5.0` 中加入。返回的字符串内含一份清单（版本、时间戳、FNV-1a 校验和，以及包括元数据的完整导出），[`restore()`](#restore) 可以据此发现损坏的备份。搭配 `config.autoBackup` 可以定时创建快照。

#### 返回值 {#returns-7}
包含校验和清单和内容的 JSON 字符串。

#### 示例 {#example-11}
```typescript
const backup = await storage.snapshot();
// Persist `backup` to a file, server, or another storage type.
```

### restore() {#restore}

```typescript
async restore(snapshot: string, options?: ImportOptions): Promise<void>
```

从 [`snapshot()`](#snapshot) 字符串恢复数据。在 `2.5.0` 中加入。它会验证清单的校验和，备份损坏时抛出 `IntegrityError`。也接受没有清单的普通导出字符串，并直接导入。快照内容会连同完整的值包装一起写回，保留 TTL、标签、加密标志和校验和。

#### 参数 {#parameters-12}
- `snapshot`：由 `snapshot()` 生成的字符串（或原始的 `export()` 字符串）
- `options`（可选）：导入选项

#### 示例 {#example-12}
```typescript
try {
  await storage.restore(backup);
} catch (error) {
  if (error instanceof IntegrityError) {
    // The backup is corrupted — checksum mismatch.
  }
}
```

完整的恢复工具（完整性、持久写入、镜像、自动备份）见[恢复和完整性](../features/recovery.md)。

### getTTL() {#getttl}

```typescript
async getTTL(key: string, options?: StorageOptions): Promise<number | null>
```

取得某个键的存活时间。

#### 参数 {#parameters-13}
- `key`：要检查的键
- `options`（可选）：存储选项

#### 返回值 {#returns-8}
距离过期的毫秒数；没有 TTL 时为 `null`

#### 示例 {#example-13}
```typescript
const ttl = await storage.getTTL('sessionToken');
if (ttl && ttl < 60000) {
  // Token expires in less than 1 minute
  await refreshToken();
}
```

### extendTTL() {#extendttl}

```typescript
async extendTTL(
  key: string,
  extension: number,
  options?: StorageOptions
): Promise<void>
```

延长某个键的 TTL。

#### 参数 {#parameters-14}
- `key`：要延长的键
- `extension`：在当前 TTL 上增加的毫秒数
- `options`（可选）：存储选项

#### 示例 {#example-14}
```typescript
// Extend by 1 hour
await storage.extendTTL('session', 3600000);
```

### persist() {#persist}

```typescript
async persist(key: string, options?: StorageOptions): Promise<void>
```

让某个键持久保存（去掉 TTL）。

#### 参数 {#parameters-15}
- `key`：要持久保存的键
- `options`（可选）：存储选项

#### 示例 {#example-15}
```typescript
await storage.persist('importantData');
```

### getExpiring() {#getexpiring}

```typescript
async getExpiring(
  timeWindow: number,
  options?: StorageOptions
): Promise<Array<{ key: string; expiresIn: number }>>
```

取得在某个时间范围内即将过期的条目。

#### 参数 {#parameters-16}
- `timeWindow`：向后查看的毫秒数
- `options`（可选）：存储选项

#### 返回值 {#returns-9}
即将过期的条目组成的数组

#### 示例 {#example-16}
```typescript
// Get items expiring in next hour
const expiring = await storage.getExpiring(3600000);
for (const item of expiring) {
  console.log(`${item.key} expires in ${item.expiresIn}ms`);
}
```

### cleanupExpired() {#cleanupexpired}

```typescript
async cleanupExpired(options?: StorageOptions): Promise<number>
```

手动触发清理过期条目。

#### 参数 {#parameters-17}
- `options`（可选）：存储选项

#### 返回值 {#returns-10}
删除的条目数

#### 示例 {#example-17}
```typescript
const removed = await storage.cleanupExpired();
console.log(`Cleaned up ${removed} expired items`);
```

### generatePassword() {#generatepassword}

```typescript
generatePassword(length?: number): string
```

生成一个安全的随机密码。

#### 参数 {#parameters-18}
- `length`（可选）：密码长度（默认：32）

#### 返回值 {#returns-11}
生成的密码

#### 示例 {#example-18}
```typescript
const password = storage.generatePassword(16);
```

### hash() {#hash}

```typescript
async hash(data: string): Promise<string>
```

用 SHA-256 对数据做哈希。

#### 参数 {#parameters-19}
- `data`：要做哈希的数据

#### 返回值 {#returns-12}
十六进制编码的哈希值

#### 示例 {#example-19}
```typescript
const hash = await storage.hash('sensitive-data');
```

### getAvailableStorageTypes() {#getavailablestoragetypes}

```typescript
getAvailableStorageTypes(): StorageType[]
```

取得可用存储类型的列表。

#### 返回值 {#returns-13}
可用存储类型名称组成的数组

#### 示例 {#example-20}
```typescript
const types = storage.getAvailableStorageTypes();
// ['indexedDB', 'localStorage', 'sessionStorage', 'memory']
```

### getCapabilities() {#getcapabilities}

```typescript
getCapabilities(storage?: StorageType): StorageCapabilities | Record<string, StorageCapabilities>
```

取得存储适配器的能力。

#### 参数 {#parameters-20}
- `storage`（可选）：指定的存储类型

#### 返回值 {#returns-14}
能力对象，或包含所有能力的映射

#### 示例 {#example-21}
```typescript
// Get specific adapter capabilities
const indexedDBCaps = storage.getCapabilities('indexedDB');

// Get all capabilities
const allCaps = storage.getCapabilities();
```

### close() {#close}

```typescript
async close(): Promise<void>
```

关闭所有存储连接并清理资源。

#### 示例 {#example-22}
```typescript
// Clean shutdown
await storage.close();
```

## 工厂函数 {#factory-functions}

这些是模块级别的导出（不是类的静态方法）。

### defineStorage() {#definestorage}

```typescript
function defineStorage(config?: StrataConfig): Strata
```

创建一个已预先注册标准网页适配器的 `Strata` 实例。推荐从这里开始，见[创建实例](#creating-an-instance)。

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ encryption: { enabled: true, password: '…' } });
```

### registerWebAdapters() {#registerwebadapters}

```typescript
function registerWebAdapters(strata: Strata): Strata
```

在现有实例上注册 memory、`localStorage`、`sessionStorage`、IndexedDB、cookies 和 Cache API 适配器，并返回该实例以便链式调用。`defineStorage()` 内部使用它；想给自己配置的 `new Strata(...)` 加上默认的网页适配器时，可以直接调用。

### ensureInitialized() {#ensureinitialized}

```typescript
function ensureInitialized(): Promise<void>
```

由 `strata-storage/default` 导出。强制初始化默认的 `storage` 单例，并等待就绪。它是可选的（每个操作都会自动等待就绪），重复调用也没有影响。

## 事件 {#events}

Strata 类通过订阅系统发出事件：

- `set` - 设置值时
- `remove` - 删除值时  
- `clear` - 清除存储时
- `expire` - 条目过期时

## 错误处理 {#error-handling}

所有异步方法都可能抛出错误。详情见[错误类](./errors.md)。

```typescript
import { StorageError, QuotaExceededError } from 'strata-storage';

try {
  await storage.set('data', largeData);
} catch (error) {
  if (error instanceof QuotaExceededError) {
    // Handle quota exceeded
  } else if (error instanceof StorageError) {
    // Handle other storage errors
  }
}
```

## 接下来 {#next-steps}

- 了解[存储选项](./types.md#storageoptions)
- 浏览[存储适配器](../adapters/README.md)
- 阅读[错误处理](./errors.md)
