---
title: "Strata Storage のトラブルシューティング"
topics: [troubleshooting, capacitor]
description: "Strata Storage の問題を直す：インストールとピア依存の警告、実行時のエラー、ブラウザー、iOS、Android の問題、遅い呼び出し、失われたデータ、TypeScript のエラー。"
---

# トラブルシューティング

Strata Storage を使うときによくある問題と、その解決方法です。

## 目次 {#table-of-contents}

- [インストールの問題](#installation-issues)
- [実行時のエラー](#runtime-errors)
- [プラットフォーム別の問題](#platform-specific-issues)
- [性能の問題](#performance-issues)
- [データの残り方の問題](#data-persistence-issues)
- [TypeScript の問題](#typescript-issues)

## インストールの問題 {#installation-issues}

### パッケージが見つからない {#package-not-found}

**問題**：`npm install strata-storage` が、パッケージが見つからないというエラーで失敗する

**解決方法**：
```bash
# Clear npm cache
npm cache clean --force

# Try installing again
npm install strata-storage

# Or use specific version
npm install strata-storage@latest
```

### ピア依存の警告 {#peer-dependency-warnings}

**問題**：足りないピア依存についての警告が出る

**解決方法**：ピア依存は任意です。必要なものだけをインストールしてください。

```bash
# For React projects
npm install react

# For Vue projects
npm install vue

# For Angular projects
npm install @angular/core

# For Capacitor projects
npm install @capacitor/core
```

### インストール中のビルドエラー {#build-errors-during-installation}

**問題**：iOS/Android でネイティブモジュールのビルドエラーが出る

**解決方法**：
```bash
# iOS: Update CocoaPods
cd ios && pod update && cd ..

# Android: Clean gradle cache
cd android && ./gradlew clean && cd ..

# Sync Capacitor
npx cap sync
```

## 実行時のエラー {#runtime-errors}

### 「Storage not initialized」 {#storage-not-initialized}

**問題**：手動で作った `Strata` のインスタンスに登録済みのアダプターがないか、求めたアダプターが使えない

**解決方法**：標準のウェブアダプターには `defineStorage()` を使ってください。最初に使うときに初期化します。

```typescript
import { defineStorage } from 'strata-storage';
const storage = defineStorage();

await storage.set('key', 'value');
```

### コンソールに「Failed to get key … is not valid JSON」と出る {#failed-to-get-key--is-not-valid-json-in-the-console}

**症状。** ページを読み込むたびに、次のうち 1 つ以上が出ます。

```
[strata-storage] Failed to get key _cltk from sessionStorage: SyntaxError: Unexpected token 's', "ts3hsf" is not valid JSON
[strata-storage] Failed to get key logger-level from localStorage: SyntaxError: Unexpected token 'w', "warn" is not valid JSON
```

**2.9.0 で修正済みです。更新してください。** `yarn up strata-storage`（または `npm i strata-storage@latest`）を実行します。コードの変更も移行も要らず、キーは今の場所にそのまま残ります。

**何が起きていたか。** `localStorage` と `sessionStorage` は、オリジンのほかのすべてのスクリプトと共有されます。3.0.0 より前は、ウェブアダプターのキーの接頭辞が空だったため、名前での確認が、第三者のものも含めてオリジンのすべてのキーに一致していました。アダプターはそれぞれを JSON として解析し、失敗を `error` レベルで報告していました。`_cltk` は Microsoft Clarity のセッションのキーです。たいていのきっかけは、あなたのコードではなく解析タグです。ロガーを Sentry につないでいる利用者には、巡回のたびに、ほかのコードのキー 1 つにつき 1 件の報告が届いていました。

さらに 2 つの影響があり、どちらも同じ修正でなくなりました。1 つは、`keys()` がライブラリの書いていないキーを返していたことです。もう 1 つは、期限切れの `expires` をたまたま JSON に持つほかのコードのキーを、TTL の巡回が**削除**することがあった点です。

**2.9.0 以降**のアダプターは、保存された値が `StorageValue` のラッパーであるときだけ、キーを自分のものとして扱います。ほかのコードのキーは、何も言わずに飛ばします。自分のものでない値は、そのキーがほかの誰かのものだというしるしで、エラーではありません。何を飛ばしているかを見るには：

```typescript
import { setLogLevel } from 'strata-storage';
setLogLevel('debug');
// [strata-storage] sessionStorage: skipping key "_cltk" — value is not readable as
// sessionStorage data (not written by this adapter).
```

**まだ更新できない場合**は、ログのレベルの下限を上げて `error` の出力を抑える（`setLogLevel('silent')`。本当のエラーも出なくなることに注意してください）か、`Strata` を直接作り、使うアダプターだけを登録してください。2.9.0 では、どちらも必要ありません。

### 「Operation 'subscribe' is not supported by indexedDB adapter」 {#operation-subscribe-is-not-supported-by-indexeddb-adapter}

**症状。** オプションなしの `storage.subscribe(cb)` がエラーを投げ、アプリの起動まで止めることがよくあります。

```
NotSupportedError: Operation 'subscribe' is not supported by indexedDB adapter
```

**2.9.0 で修正済みです。更新してください。** 範囲を指定しない形は、登録済みのすべてのアダプターに広がります。ところが `indexedDB`、`cookies`、`cache` は変更イベントを送れないので、ドキュメントにある「すべてのアダプターを監視する」形が、既定のインスタンスでは必ず失敗していました。今は、変更の監視に対応しない保存先を飛ばし、知らせることのできる保存先だけを監視します。

**2.9.0 より前での回避方法**（今も使えます。1 つの保存先だけを見たいなら、範囲も絞れます）：

```typescript
storage.subscribe(cb, { storage: 'localStorage' });
```

### QuotaExceededError {#quotaexceedederror}

**問題**：ブラウザーのストレージの容量の枠を超えた

**解決方法**：`localStorage` と `sessionStorage` に入るのは、オリジンごとに約 5 MB です。それより大きな値は IndexedDB に置き、もう一度試す前に、期限切れのものを削除してください。

```typescript
import { QuotaExceededError } from 'strata-storage';

try {
  await storage.set('data', largeData, { storage: 'localStorage' });
} catch (error) {
  if (!(error instanceof QuotaExceededError)) throw error;
  await storage.cleanupExpired();
  await storage.set('data', largeData, { storage: 'indexedDB' });
}
```

### EncryptionError {#encryptionerror}

**問題**：暗号化または復号に失敗する

**解決方法**：

```typescript
// Ensure encryption is properly configured
const storage = defineStorage({
  encryption: {
    enabled: true,
    password: 'your-password' // Use consistent password
  }
});

// Don't change password after storing encrypted data
// or you won't be able to decrypt it
```

### StorageNotAvailableError {#storagenotavailableerror}

**問題**：求めたストレージアダプターが使えない

**解決方法**：

```typescript
// Check available storage types first
const storage = defineStorage();

const available = storage.getAvailableStorageTypes();
console.log('Available:', available);

// Use available storage type
if (available.includes('indexedDB')) {
  await storage.set('key', 'value', { storage: 'indexedDB' });
} else {
  // Fallback to default
  await storage.set('key', 'value');
}
```

## プラットフォーム別の問題 {#platform-specific-issues}

### ウェブブラウザーの問題 {#web-browser-issues}

#### プライベートモード / シークレットモード {#privateincognito-mode}

**問題**：プライベートブラウジングでストレージが動かない

**解決方法**：フォールバックとしてメモリアダプターを使います。

```typescript
const storage = defineStorage({
  defaultStorages: ['localStorage', 'indexedDB', 'memory']
});
```

#### Safari で localStorage が無効 {#safari-localstorage-disabled}

**問題**：Safari のプライバシー設定で localStorage が無効になっている

**解決方法**：自動のフォールバックが組み込まれています。手動で設定することもできます。

```typescript
const storage = defineStorage({
  defaultStorages: ['indexedDB', 'memory'] // Skip localStorage
});
```

#### 異なるオリジンの問題 {#cross-origin-issues}

**問題**：別のオリジンからストレージにアクセスできない

**解決方法**：ブラウザーは、オリジンごとにストレージを分けています。値は `postMessage` で渡し、送る先のオリジンを指定し、受け取ったもののオリジンを確かめてください。

```typescript
// In the iframe
window.parent.postMessage({ theme: 'dark' }, 'https://app.example.com');

// In the parent
window.addEventListener('message', async (event) => {
  if (event.origin !== 'https://widget.example.com') return;
  await storage.set('theme', event.data.theme);
});
```

### iOS の問題 {#ios-issues}

#### 再起動の後、Keychain の読み取りに失敗する {#keychain-read-fails-after-a-restart}

**問題**：iOS で `secure` アダプターが `StorageReadError` を投げる

**解決方法**：端末の再起動後、一度ロックを解除するまで、Keychain の項目は読み取れません。アプリがバックグラウンドで動くなら、前面に来たときにもう一度試してください。このエラーを「何も保存されていない」として扱わないでください。Strata は Face ID の許可を求めないので、`Info.plist` にそのための項目は要りません。

#### アプリの更新後にデータが失われる {#data-lost-after-app-update}

**問題**：アプリを更新するとデータが消える

**解決方法**：WebView 自身のストレージに置いた値は、システムに消去されることがあります。ネイティブアプリでは、残す必要のあるものをネイティブのアダプターに置いてください。

```typescript
await storage.set('key', 'value', { storage: 'preferences' });
```

#### SQLite のデータベースを開けない {#sqlite-database-cant-be-opened}

**問題**：SQLite のデータベースを作れない、またはアクセスできない

**解決方法**：Strata はアプリの documents ディレクトリにデータベースを作るので、設定するパスはありません。`npx cap sync` を実行し、アプリをビルドし直し、エラーに含まれるネイティブのメッセージを読んでください。

### Android の問題 {#android-issues}

#### SharedPreferences の暗号化に失敗する {#sharedpreferences-encryption-fails}

**問題**：`secure` アダプターがエラーを投げる

**解決方法**：Strata Storage 5.x には Android API 26 以降が必要です。インストールしたアプリの Android のバージョンと統合後の `minSdk` を確かめ、secure アダプターからのネイティブの例外を調べてください。取り扱いに注意が要るデータを、暗号化しないアダプターで再試行しないでください。

データが「この端末にはない」鍵で暗号化されているという `StorageReadError` は、アプリのデータがバックアップから復元されたことを意味します。Android がその鍵をバックアップすることはありません。`await storage.clear({ storage: 'secure' })` を呼び、もう一度ログインしてもらってください。

#### SQLite のデータベースがロックされている {#sqlite-database-locked}

**問題**：データベースがロックされているというエラーが出る

**解決方法**：インスタンスを 1 つ作り、必要な場所でインポートしてください。

```typescript
// storage.ts
export const storage = defineStorage();
```

## 性能の問題 {#performance-issues}

### 書き込みが遅い {#slow-writes}

**問題**：データの書き込みが遅い

**解決方法**：互いに独立した書き込みは同時に始め、小さな値では圧縮をオフにしてください。

```typescript
await Promise.all([
  storage.set('key1', 'value1'),
  storage.set('key2', 'value2'),
  storage.set('key3', 'value3')
]);

await storage.set('small', 'value', { compress: false });
```

### 読み取りが遅い {#slow-reads}

**問題**：データの読み取りが遅い

**解決方法**：互いに独立したキーは同時に読み、よく読む値はアプリの状態に持っておきます。クエリはストアのすべてのレコードを読むので、キーが分かっているなら `get()` を使ってください。

```typescript
const values = await Promise.all(
  ['key1', 'key2', 'key3'].map((key) => storage.get(key))
);
```

### メモリの使用量が多い {#high-memory-usage}

**問題**：アプリがメモリを使いすぎる

**解決方法**：メモリアダプターにバイト数の上限を設定し、大きな値は IndexedDB か SQLite に置いてください。

```typescript
const storage = defineStorage({
  adapters: { memory: { maxSize: 5 * 1024 * 1024 } }
});

await storage.set('large', bigData, { storage: 'indexedDB' });
```

## データの残り方の問題 {#data-persistence-issues}

### データが残らない {#data-not-persisting}

**問題**：ページを再読み込みするとデータが消える

**解決方法**：

```typescript
// Don't use sessionStorage or memory for persistent data
await storage.set('key', 'value', {
  storage: 'localStorage' // Persists across sessions
});

// Or use default (picks best persistent storage)
await storage.set('key', 'value');
```

### ブラウザーの更新後にデータが失われる {#data-lost-after-browser-update}

**問題**：ブラウザーの更新でストレージが消去される

**解決方法**：複数の保存先を使います。

```typescript
// Store in both localStorage and IndexedDB
await storage.set('important', value, { storage: 'localStorage' });
await storage.set('important', value, { storage: 'indexedDB' });

// Implement backup
async function backupData() {
  const keys = await storage.keys(undefined, { storage: 'indexedDB' });
  const data = Object.fromEntries(await Promise.all(
    keys.map(async (key) => [key, await storage.get(key, { storage: 'indexedDB' })])
  ));
  return data; // Encrypt and transfer through your own authenticated backup API.
}
```

### TTL でデータが期限切れにならない {#ttl-not-expiring-data}

**問題**：TTL が過ぎてもデータが自動で削除されない

**解決方法**：TTL の片付けがオンになっていることを確かめてください。

```typescript
const storage = defineStorage({
  ttl: {
    autoCleanup: true,
    cleanupInterval: 60000 // Check every minute
  }
});

// Verify TTL is set correctly
await storage.set('temp', 'value', {
  ttl: 5000 // 5 seconds
});

// Wait and check
setTimeout(async () => {
  const value = await storage.get('temp'); // Should be null
  console.log(value);
}, 6000);
```

## TypeScript の問題 {#typescript-issues}

### 型エラー {#type-errors}

**問題**：TypeScript の型エラーが出る

**解決方法**：

```typescript
// Use generic types
interface User {
  id: number;
  name: string;
}

const storage = defineStorage();

// Type-safe operations
await storage.set<User>('user', { id: 1, name: 'John' });
const user = await storage.get<User>('user');

// user is typed as User | null
if (user) {
  console.log(user.name); // Type-safe
}
```

### 型定義が見つからない {#missing-type-definitions}

**問題**：インポートのエラーが出る、または型がない

**解決方法**：

```typescript
// Ensure types are imported correctly
import { defineStorage, type StrataConfig } from 'strata-storage';

// Or use namespace imports
import * as StrataStorage from 'strata-storage';
const storage = StrataStorage.defineStorage();
```

### フレームワーク連携の型 {#framework-integration-types}

**問題**：React/Vue/Angular で型エラーが出る

**解決方法**：

```typescript
// React
import { useStorage } from 'strata-storage/react';

function MyComponent() {
  const [value, setValue, loading] = useStorage<string>('key');
  // value is typed as string | null
}

// Vue
import { useStorage } from 'strata-storage/vue';

interface MyData {
  value: string;
}

const { value, loading } = useStorage<MyData>('key');
// value is Ref<MyData | null>
```

## まだ解決しないときは {#still-having-issues}

それでも問題が続くときは、次を試してください。

1. **よくある質問を確かめる**：[よくある質問](./faq.md)
2. **ドキュメントを見る**：[ドキュメント](https://stratastorage-docs.aoneahsan.com)
3. **デバッグモードをオンにする**：
   ```typescript
   const storage = defineStorage({
     debug: { enabled: true, verbosity: 'verbose' }
   });
   ```
4. **連絡する**：[問題を報告](https://stratastorage.aoneahsan.com/contact)

issue を立てるときは、次の内容を書いてください。
- Strata Storage のバージョン
- プラットフォーム（ウェブ/iOS/Android）
- ブラウザーや OS のバージョン
- 問題を再現できる最小限のコード
- エラーメッセージとスタックトレース
- これまでに試したこと

## サポートを受ける {#getting-help}

- **問い合わせ、問題の報告**：[stratastorage.aoneahsan.com/contact](https://stratastorage.aoneahsan.com/contact)
- **ドキュメント**：[stratastorage-docs.aoneahsan.com](https://stratastorage-docs.aoneahsan.com)
- **メール**：aoneahsan@gmail.com
