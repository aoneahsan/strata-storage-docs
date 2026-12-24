---
description: "Strata クラスのリファレンス：defineStorage()、既定の storage シングルトン、new Strata()、そして全メソッドの引数、戻り値、制限。"
---

# Strata クラス API

Strata Storage を扱う中心のクラスです。

## インスタンスを作る {#creating-an-instance}

動くストレージのインスタンスを得る方法は 3 つあります。ほとんどのアプリでは、`defineStorage()` か、`strata-storage/default` にある用意済みの `storage` を使ってください。どちらも標準のウェブアダプターを登録し、最初に使うときに初期化されるため、`initialize()` を自分で呼ぶ必要はありません。

### `defineStorage(config?)`：おすすめ {#definestorageconfig--recommended}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage'],
});
```

memory、`localStorage`、`sessionStorage`、IndexedDB、Cookie、Cache API を登録済みの、すぐに使える `Strata` のインスタンスを返します。フレームワークに依存しない、Zustand 風の入り口です。どこかで一度作り、どこからでもインポートできます。Provider は必要ありません。最初に使うときに初期化され、どの操作も内部で準備を待つので、すぐに `get`/`set`/`subscribe` を呼べます。

### 既定の `storage` シングルトン {#default-storage-singleton}

```typescript
import { storage } from 'strata-storage/default';

await storage.set('key', 'value'); // works immediately
```

`defineStorage()` と同じ仕組みで作られます。インポートしても I/O は起こらず、初期化は最初に使うときに行われます。続けて何度も呼ぶ前に準備を済ませたい場合のために、`ensureInitialized()` が一緒にエクスポートされています（任意で、何度呼んでも同じ結果です）。

### `new Strata(config?)`：手動 {#new-strataconfig--manual}

```typescript
import { Strata, MemoryAdapter } from 'strata-storage';

const storage = new Strata({ defaultStorages: ['memory'] });
storage.registerAdapter(new MemoryAdapter());
await storage.initialize();
```

登録するアダプターをすべて自分で決めたいときは、コンストラクターを直接使います。独自のインスタンスに同じ既定のウェブ用セットを登録するために、`registerWebAdapters(strata)` がエクスポートされています。

#### 引数 {#parameters}

- `config`（任意）：設定オブジェクト。[StrataConfig](./types.md#strataconfig) をご覧ください。`2.5.0` で加わった復旧用のフィールド（`integrity`、`durableWrites`、`mirror`、`autoBackup`）は[復旧と整合性](../features/recovery.md)で説明しています。

## メソッド {#methods}

### initialize() {#initialize}

```typescript
async initialize(): Promise<void>
```

インスタンスを明示的に初期化します。`defineStorage()` とエクスポートされたシングルトンは、最初に使うときに初期化されます。手動で作ったインスタンスは、使う前にアダプターの登録が必要です。

```typescript
import { Strata, registerWebAdapters } from 'strata-storage';

const storage = registerWebAdapters(new Strata());
await storage.initialize();
```

### get() {#get}

```typescript
async get<T = unknown>(key: string, options?: StorageOptions): Promise<T | null>
```

ストレージから値を取り出します。

#### 引数 {#parameters-1}
- `key`：取り出すキー
- `options`（任意）：ストレージのオプション

#### 戻り値 {#returns}
保存された値。見つからなければ `null`

#### 例 {#example}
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

ストレージに値を保存します。

#### 引数 {#parameters-2}
- `key`：保存先のキー
- `value`：保存する値
- `options`（任意）：ストレージのオプション

#### 例 {#example-1}
```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('username', 'john_doe');

await storage.set('draft', { status: 'editing' }, {
  storage: 'indexedDB',
  ttl: 3_600_000,
});
```

ネイティブの `secure` ストレージには、Capacitor アダプターの登録が必要です。暗号化と圧縮には、それらを設定したインスタンスが必要です。[ネイティブのセットアップ](../../guides/platforms/capacitor.md)、[暗号化](../features/encryption.md)、[圧縮](../features/compression.md)の各ガイドをご覧ください。

### remove() {#remove}

```typescript
async remove(key: string, options?: StorageOptions): Promise<void>
```

ストレージから値を削除します。

#### 引数 {#parameters-3}
- `key`：削除するキー
- `options`（任意）：ストレージのオプション

#### 例 {#example-2}
```typescript
await storage.remove('tempData');
await storage.remove('draft', { storage: 'indexedDB' });
```

### has() {#has}

```typescript
async has(key: string, options?: StorageOptions): Promise<boolean>
```

ストレージにキーがあるかを調べます。

#### 引数 {#parameters-4}
- `key`：調べるキー
- `options`（任意）：ストレージのオプション

#### 戻り値 {#returns-1}
キーがあれば `true`、なければ `false`

#### 例 {#example-3}
```typescript
if (await storage.has('authToken')) {
  // User is authenticated
}
```

### clear() {#clear}

```typescript
async clear(options?: ClearOptions & StorageOptions): Promise<void>
```

ストレージのデータを消去します。

#### 引数 {#parameters-5}
- `options`（任意）：消去とストレージのオプション

#### 例 {#example-4}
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

すべてのキーを取得します。パターンで絞り込むこともできます。

#### 引数 {#parameters-6}
- `pattern`（任意）：キーを絞り込む文字列または RegExp のパターン
- `options`（任意）：ストレージのオプション

#### 戻り値 {#returns-2}
一致したキーの配列

#### 例 {#example-5}
```typescript
// Get all keys
const allKeys = await storage.keys();

// Filter by prefix
const userKeys = await storage.keys('user_');

// Filter by regex
const tempKeys = await storage.keys(/^temp_.*$/);
```

## 同期 API {#synchronous-api}

`await` なしで読み書きする必要がある UI のコードのために、Strata は中心の操作の同期版を用意しています。`2.5.0` で追加されました。

```typescript
getSync<T = unknown>(key: string, options?: StorageOptions): T | null
setSync<T = unknown>(key: string, value: T, options?: StorageOptions): void
removeSync(key: string, options?: StorageOptions): void
hasSync(key: string, options?: StorageOptions): boolean
keysSync(pattern?: string | RegExp, options?: StorageOptions): string[]
clearSync(options?: ClearOptions & StorageOptions): void
```

使えるのは同期型のアダプターだけです：**`memory`、`localStorage`、`sessionStorage`、`cookies`、`url`**。`storage` を明示しない場合、`keysSync`/`clearSync` は同期に対応するアダプターをまとめて扱います。アダプターは登録の一覧からも探されるため、非同期の `initialize()` が終わる前でも同期の呼び出しは動きます。

```typescript
storage.setSync('lastTab', 'inbox');
const tab = storage.getSync<string>('lastTab'); // 'inbox'
storage.setSync('filters', { status: 'open' }, { storage: 'localStorage', ttl: 60_000 });
storage.keysSync();      // string[] across memory/localStorage/sessionStorage/cookies/url
storage.clearSync();
```

### 制約 {#constraints}

- 非同期専用のアダプター（`indexedDB`、`cache`、`sqlite`、`filesystem`、`secure`、`preferences`）を指定すると `StorageError` を投げます。非同期 API を使ってください。
- `{ encrypt: true }` または `{ compress: true }` を付けた `setSync` はエラーを投げます。暗号化と圧縮はもともと非同期だからです。`await storage.set(...)` を使ってください。
- 暗号化または圧縮して保存された値に `getSync` を使うとエラーを投げます。`await storage.get(...)` で読んでください。
- TTL、タグ、メタデータは同期 API でも使えます。

### importRawSync() {#importrawsync}

外部の `localStorage` / `sessionStorage` の項目を 1 つ、正確な物理キーの名前で指定して Strata のキーに取り込み、元の項目を削除します。このライブラリ以外が書いたデータ（素の `localStorage.setItem`、Strata 導入前の zustand ストア）のための移行の手段です。古いキーの自動の移行は、そうしたデータを意図的に取り込みません。`3.1.0` で追加されました。

```typescript
importRawSync(rawKey: string, key: string, options?: StorageOptions): string | null
```

```typescript
// Before: the app wrote localStorage.setItem('app-theme', 'dark') itself.
storage.importRawSync('app-theme', 'app-theme', { storage: 'localStorage' }); // 'dark'
storage.getSync<string>('app-theme', { storage: 'localStorage' });            // 'dark'
```

- 元の文字列はそのまま保存されます（解析されません）。
- 取り込んだ文字列を返します。取り込むものがないとき、または `key` にすでに値があるときは `null` を返します。`key` にある値が優先され、何も移動しません。
- 取り込めるのは `localStorage` と `sessionStorage` だけです。ほかのアダプターは `StorageError` を投げます。
- 元の項目は、保存先への書き込みが成功した後にだけ削除されます。`3.1.1` 以降、`keyPrefix: false` によって元と保存先が同じ物理キーになる場合は、新しく書かれたラッパーが残ります（ISSUE-14）。

### size() {#size}

```typescript
async size(detailed?: boolean): Promise<SizeInfo>
```

ストレージの大きさの情報を取得します。

#### 引数 {#parameters-7}
- `detailed`（任意）：詳しい内訳を含める

#### 戻り値 {#returns-3}
大きさの情報のオブジェクト

#### 例 {#example-6}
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

高度な条件でストレージを検索します。条件は、**フィールド名だけ**を使って**復元した値**と照合されます（例：`{ age: { $gte: 18 } }`）。`key`、`tags`、`created`、`expires` のようなラッパーのフィールドは検索**できません**。全体の仕組みと演算子（`$eq $ne $gt $gte $lt $lte $in $nin $regex $exists $type $and $or $not`）は[クエリ API](../features/query.md) をご覧ください。

#### 引数 {#parameters-8}
- `condition`：保存された値と照合するクエリ条件
- `options`（任意）：ストレージのオプションと、クエリのオプション（`sort`、`skip`、`limit`、`select`）

#### 戻り値 {#returns-4}
一致したキーと値の組の配列

#### 例 {#example-7}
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

ストレージの変更を購読します。

#### 引数 {#parameters-9}
- `callback`：ストレージが変わったときに呼ばれる関数
- `options`（任意）：ストレージのオプション

#### 戻り値 {#returns-5}
購読を解除する関数

#### 例 {#example-8}
```typescript
const unsubscribe = storage.subscribe((change) => {
  console.log(`Key ${change.key} changed`);
  console.log('Old value:', change.oldValue);
  console.log('New value:', change.newValue);
});

// Later...
unsubscribe();
```

#### 実際に通知を出す保存先 {#which-backends-actually-deliver}

`options` を省くと、登録済みのアダプターのうち**変更イベントを出せるもの**すべてにつながります。`memory`、`localStorage`、`sessionStorage`、`url` です。`indexedDB`、`cookies`、`cache` には変更の通知がないため飛ばされ、範囲を指定しない購読が聞く保存先は、登録されている数より少なくなります。これは意図した結果です。話せるものすべてを聞く監視役、ということです。

通知を出せない保存先を名前で指定すると、警告がログに出ます。決して呼ばれない購読は、まず意図したものではないからです。

```typescript
storage.subscribe(cb, { storage: 'indexedDB' });
// [strata-storage] subscribe: storage "indexedDB" does not support change events,
// so this subscription will never fire.
```

:::note 2.9.0 より前
範囲を指定しない形は `NotSupportedError: Operation 'subscribe' is not supported by indexedDB adapter` を**投げていました**。購読できない保存先を飛ばさず、しかも `indexedDB` はすべての既定のインスタンスに登録されているためです。エラーは購読を設定したコードの外まで伝わるので、アプリの起動ごと止まることがよくありました。回避策は `{ storage: 'localStorage' }` に範囲を絞ることでした。今も使えますし、必要な保存先が 1 つだけなら、そのほうが的確です。
:::

### export() {#export}

```typescript
async export(options?: ExportOptions): Promise<string>
```

ストレージのデータをエクスポートします。

#### 引数 {#parameters-10}
- `options`（任意）：エクスポートのオプション

#### 戻り値 {#returns-6}
文字列としてエクスポートされたデータ

#### 例 {#example-9}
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

ストレージのデータをインポートします。

#### 引数 {#parameters-11}
- `data`：インポートするデータ
- `options`（任意）：インポートのオプション

#### 例 {#example-10}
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

保存されたすべてのデータの、持ち運べて整合性を確認できるバックアップを作ります。`2.5.0` で追加されました。返される文字列には目録（バージョン、タイムスタンプ、FNV-1a チェックサム、メタデータを含む完全なエクスポート）が入っているため、[`restore()`](#restore) は壊れたバックアップを見つけられます。定期的なスナップショットには `config.autoBackup` を組み合わせてください。

#### 戻り値 {#returns-7}
チェックサムの目録とデータ本体を含む JSON 文字列。

#### 例 {#example-11}
```typescript
const backup = await storage.snapshot();
// Persist `backup` to a file, server, or another storage type.
```

### restore() {#restore}

```typescript
async restore(snapshot: string, options?: ImportOptions): Promise<void>
```

[`snapshot()`](#snapshot) の文字列からデータを復元します。`2.5.0` で追加されました。目録のチェックサムを検証し、バックアップが壊れていれば `IntegrityError` を投げます。通常のエクスポートの文字列（目録なし）も受け付け、そのままインポートします。スナップショットの中身は値のラッパーごと書き戻されるため、TTL、タグ、暗号化のフラグ、チェックサムが保たれます。

#### 引数 {#parameters-12}
- `snapshot`：`snapshot()` が作った文字列（または `export()` の文字列そのもの）
- `options`（任意）：インポートのオプション

#### 例 {#example-12}
```typescript
try {
  await storage.restore(backup);
} catch (error) {
  if (error instanceof IntegrityError) {
    // The backup is corrupted — checksum mismatch.
  }
}
```

復旧の機能全体（整合性、確実な書き込み、ミラー、自動バックアップ）は[復旧と整合性](../features/recovery.md)をご覧ください。

### getTTL() {#getttl}

```typescript
async getTTL(key: string, options?: StorageOptions): Promise<number | null>
```

キーの残りの有効期間を取得します。

#### 引数 {#parameters-13}
- `key`：調べるキー
- `options`（任意）：ストレージのオプション

#### 戻り値 {#returns-8}
期限切れまでのミリ秒。TTL がなければ `null`

#### 例 {#example-13}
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

キーの TTL を延ばします。

#### 引数 {#parameters-14}
- `key`：延ばすキー
- `extension`：今の TTL に足すミリ秒
- `options`（任意）：ストレージのオプション

#### 例 {#example-14}
```typescript
// Extend by 1 hour
await storage.extendTTL('session', 3600000);
```

### persist() {#persist}

```typescript
async persist(key: string, options?: StorageOptions): Promise<void>
```

キーを永続にします（TTL を外します）。

#### 引数 {#parameters-15}
- `key`：永続にするキー
- `options`（任意）：ストレージのオプション

#### 例 {#example-15}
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

指定した時間内に期限が切れる項目を取得します。

#### 引数 {#parameters-16}
- `timeWindow`：先を見る時間（ミリ秒）
- `options`（任意）：ストレージのオプション

#### 戻り値 {#returns-9}
期限が近い項目の配列

#### 例 {#example-16}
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

期限切れの項目の片付けを手動で実行します。

#### 引数 {#parameters-17}
- `options`（任意）：ストレージのオプション

#### 戻り値 {#returns-10}
削除した項目の数

#### 例 {#example-17}
```typescript
const removed = await storage.cleanupExpired();
console.log(`Cleaned up ${removed} expired items`);
```

### generatePassword() {#generatepassword}

```typescript
generatePassword(length?: number): string
```

安全なランダムパスワードを作ります。

#### 引数 {#parameters-18}
- `length`（任意）：パスワードの長さ（既定値：32）

#### 戻り値 {#returns-11}
作られたパスワード

#### 例 {#example-18}
```typescript
const password = storage.generatePassword(16);
```

### hash() {#hash}

```typescript
async hash(data: string): Promise<string>
```

SHA-256 でデータのハッシュを作ります。

#### 引数 {#parameters-19}
- `data`：ハッシュにするデータ

#### 戻り値 {#returns-12}
16 進数のハッシュ

#### 例 {#example-19}
```typescript
const hash = await storage.hash('sensitive-data');
```

### getAvailableStorageTypes() {#getavailablestoragetypes}

```typescript
getAvailableStorageTypes(): StorageType[]
```

使えるストレージの種類の一覧を取得します。

#### 戻り値 {#returns-13}
使えるストレージの種類の名前の配列

#### 例 {#example-20}
```typescript
const types = storage.getAvailableStorageTypes();
// ['indexedDB', 'localStorage', 'sessionStorage', 'memory']
```

### getCapabilities() {#getcapabilities}

```typescript
getCapabilities(storage?: StorageType): StorageCapabilities | Record<string, StorageCapabilities>
```

ストレージアダプターの機能を取得します。

#### 引数 {#parameters-20}
- `storage`（任意）：特定のストレージの種類

#### 戻り値 {#returns-14}
機能のオブジェクト、またはすべての機能の対応表

#### 例 {#example-21}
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

すべてのストレージ接続を閉じ、リソースを片付けます。

#### 例 {#example-22}
```typescript
// Clean shutdown
await storage.close();
```

## ファクトリー関数 {#factory-functions}

これらはモジュールのエクスポートです（クラスの静的メソッドではありません）。

### defineStorage() {#definestorage}

```typescript
function defineStorage(config?: StrataConfig): Strata
```

標準のウェブアダプターを登録済みの `Strata` のインスタンスを作ります。おすすめの入り口です。[インスタンスを作る](#creating-an-instance)をご覧ください。

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ encryption: { enabled: true, password: '…' } });
```

### registerWebAdapters() {#registerwebadapters}

```typescript
function registerWebAdapters(strata: Strata): Strata
```

memory、`localStorage`、`sessionStorage`、IndexedDB、Cookie、Cache API のアダプターを既存のインスタンスに登録し、続けて呼べるようにそのインスタンスを返します。`defineStorage()` が内部で使っています。自分で設定した `new Strata(...)` に既定のウェブ用セットを加えるときは、直接呼んでください。

### ensureInitialized() {#ensureinitialized}

```typescript
function ensureInitialized(): Promise<void>
```

`strata-storage/default` からエクスポートされます。既定の `storage` シングルトンの初期化を実行し、準備ができるまで待ちます。任意で（どの操作も自動で準備を待ちます）、何度呼んでも同じ結果です。

## イベント {#events}

Strata クラスは、購読の仕組みを通してイベントを出します。

- `set` - 値が保存されたとき
- `remove` - 値が削除されたとき  
- `clear` - ストレージが消去されたとき
- `expire` - 項目の期限が切れたとき

## エラー処理 {#error-handling}

どの非同期メソッドもエラーを投げることがあります。詳しくは[エラークラス](./errors.md)をご覧ください。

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

## 次のステップ {#next-steps}

- [ストレージのオプション](./types.md#storageoptions)を学ぶ
- [ストレージアダプター](../adapters/README.md)を調べる
- [エラー処理](./errors.md)について読む
