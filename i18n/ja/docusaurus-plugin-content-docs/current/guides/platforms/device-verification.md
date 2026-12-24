---
title: "ネイティブの保存先の実機での検証"
topics: [capacitor, ios, android, testing]
description: "インストールした iOS や Android のアプリで、Strata Storage のネイティブアダプターを検証する：Capacitor 9 のアプリの準備、同期、書き込み、読み取り、再起動の確認。"
---

# ネイティブの保存先を実機で確かめる

> **対象の読者：** パッケージの作者（または、Xcode と Android Studio を使えるコントリビューター）。
>
> **目的：** 品質の確認（型チェック、ビルド、lint）は JS/TS の層を対象にしていて、ネイティブブリッジには届きません。iOS の Swift や Android の Java のコードを変えるたびに、シミュレーターまたは実機で、手作業で検証する必要があります。このガイドは、抜けがないように、正確な手順と期待される結果を示します。
>
> **対象は 5.x：** Android API 26 以降で compile SDK 37、または iOS 16 以降の、Capacitor 9 のアプリ。

---

## 目次 {#contents}

1. [ネイティブの検証を自動化できない理由](#1-why-native-verification-cannot-be-automated)
2. [アプリの準備](#2-host-app-setup)
3. [テスト項目](#3-test-matrix)
   - [3.1 Preferences（UserDefaults / SharedPreferences）](#31-preferences-userdefaults--sharedpreferences)
   - [3.2 Secure（Keychain / Android Keystore）](#32-secure-keychain--android-keystore)
   - [3.3 SQLite](#33-sqlite)
   - [3.4 Filesystem](#34-filesystem)
   - [3.5 保存先の種類ごとの `isAvailable`](#35-isavailable-per-storage-type)
4. [期待と実際の確認表](#4-expected-vs-actual-checklist)
5. [トラブルシューティング](#5-troubleshooting)

---

## 1. ネイティブの検証を自動化できない理由 {#1-why-native-verification-cannot-be-automated}

Capacitor のブリッジは、JavaScript からの呼び出しをすべてシリアライズし、`StrataStoragePlugin.m` に登録されたネイティブのメソッドに渡します。ウェブや Node の環境では、`isCapacitor()` は `false` を返し、`StrataStorage.*` の呼び出しはすべてウェブのフォールバックに向かいます。実機やシミュレーターの外で、iOS や Android の実行環境を起動する方法はありません。

そのため、次の 4 つは実機でなければ検証できません。

- **SQLite の複数のストア**：`database`/`table` の値が違う 2 つの `SqliteAdapter` インスタンスが、ディスク上で物理的に別の表を作るかどうか。
- **読み戻した値の形**：ネイティブの `get` が、中の値だけでなく、`StorageValue` のラッパー全体（`created`、`updated`、`expires`、`tags`、`metadata` を含む）を返すかどうか。
- **`size(true)`**：ネイティブ側が `detailed.keys / values / metadata` のバイト数の内訳を埋めるかどうか。
- **Filesystem**：両方のプラットフォームで、読み書きが実際にアプリの documents ディレクトリに届くかどうか。

登録の場所は、`StrataStoragePlugin.m` の CAP_PLUGIN マクロです。この一覧にないメソッドを JS から呼ぶと、何も知らせずに `undefined` が返ります。メソッドが使えないように見えたら、まずこの一覧を確かめてください。

---

## 2. アプリの準備 {#2-host-app-setup}

`strata-storage` をローカルの依存として持つ Capacitor アプリが必要です。標準の選択は、`example-apps/demo-app/` のデモアプリです。まっさらなアプリで試したいなら、下の手順で一から作れます。

### 2.1 Capacitor アプリを作る（または使い回す） {#21-create-or-reuse-a-capacitor-host-app}

```bash
# Option A — use the existing demo app
cd /path/to/strata-storage/example-apps/demo-app
yarn install

# Option B — create a minimal host from scratch
mkdir strata-verify && cd strata-verify
yarn init -y
yarn add @capacitor/core @capacitor/cli @capacitor/ios @capacitor/android
npx cap init StrataVerify com.example.strataverify --web-dir dist
```

### 2.2 ローカルでビルドした strata-storage を指定する {#22-point-to-your-local-build-of-strata-storage}

先にパッケージをビルドし、`file:` の参照を使って、アプリが手元のネイティブのソースをそのまま見るようにします。

```bash
# From the strata-storage root
yarn build

# In your host app's package.json, add:
# "strata-storage": "file:../../"   (adjust the relative path)
yarn install
```

### 2.3 ネイティブのプラットフォームを加える（すでにあれば省略） {#23-add-native-platforms-skip-if-they-already-exist}

```bash
npx cap add ios
npx cap add android
```

### 2.4 同期する {#24-sync}

`strata-storage` をビルドし直したとき、またはネイティブのファイルに触れたときは、毎回同期が必要です。

```bash
npx cap sync ios
npx cap sync android
```

`cap sync` は、ビルド済みの JS バンドルとネイティブのプラグインを、Xcode と Gradle のプロジェクトにコピーします。CocoaPods はインストールしません。

### 2.5 iOS：CocoaPods / SPM {#25-ios--cocoapods--spm}

```bash
cd ios/App
pod install
cd ../..
```

プロジェクトが CocoaPods ではなく Swift Package Manager を使っているなら、Xcode で `ios/App/App.xcodeproj` を開き、**File > Packages > Resolve Package Versions** に進んで、解決が終わるまで待ちます。

CocoaPods の場合、開くのはワークスペースです。`.xcodeproj` は開かないでください。

```bash
npx cap open ios
# or, with CocoaPods: open ios/App/App.xcworkspace
```

Xcode のツールバーでシミュレーターまたは接続した端末を選び、**Run**（⌘R）を押します。

### 2.6 Android：Gradle の同期 {#26-android--gradle-sync}

```bash
npx cap open android
```

Android Studio が開きます。**Gradle sync** が終わるまで待ちます（進み具合は下のバーに出ます）。同期に失敗したら、**Build > Sync Project with Gradle Files** を試し、**Build** の出力でエラーを確かめてください。

端末の一覧からエミュレーターまたは接続した端末を選び、**Run**（緑の三角）を押します。

### 2.7 テストのスクリプトをアプリに組み込む {#27-plumbing-the-test-script-into-the-app}

いちばん簡単なのは、アプリにボタンを加え、`runStorageTests()` 関数を呼んで、結果を見える `<pre>` 要素かネイティブのログに出す方法です。§3 のコードはそれぞれ単独で動く非同期関数なので、そのボタンから呼べます。テスト項目を進める間、合否の出力は `console.log`（Xcode の端末のコンソールと `adb logcat` に出ます）で記録してください。

---

## 3. テスト項目 {#3-test-matrix}

どのコードも `strata-storage` の `defineStorage()` を使います。テストのファイルの先頭でインポートしてください。

```typescript
import { defineStorage } from 'strata-storage';
import { PreferencesAdapter } from 'strata-storage/capacitor';
import { SecureAdapter } from 'strata-storage/capacitor';
import { SqliteAdapter } from 'strata-storage/capacitor';
import { FilesystemAdapter } from 'strata-storage/capacitor';
```

各節は独立しています。どの順番でも、1 つだけでも実行できます。

---

### 3.1 Preferences（UserDefaults / SharedPreferences） {#31-preferences-userdefaults--sharedpreferences}

**ネイティブの保存先：** iOS は `NSUserDefaults`、Android は `SharedPreferences`。データはアプリを再起動しても残りますが、暗号化されません。トークンや認証情報をここに保存しないでください。

```typescript
async function testPreferences() {
  const storage = defineStorage({
    defaultStorages: ['preferences'],
  });
  storage.registerAdapter(new PreferencesAdapter());
  await storage.refreshAdapters();

  // --- set / get round-trip ---
  await storage.set('pref_test_key', 'hello-native', { storage: 'preferences' });
  const got = await storage.get<string>('pref_test_key', { storage: 'preferences' });
  console.assert(got === 'hello-native', 'FAIL preferences: get after set');

  // --- keys ---
  await storage.set('pref_key_a', 1, { storage: 'preferences' });
  await storage.set('pref_key_b', 2, { storage: 'preferences' });
  const keys = await storage.keys(undefined, { storage: 'preferences' });
  console.assert(keys.includes('pref_test_key'), 'FAIL preferences: keys missing pref_test_key');
  console.assert(keys.includes('pref_key_a'), 'FAIL preferences: keys missing pref_key_a');

  // --- remove ---
  await storage.remove('pref_key_a', { storage: 'preferences' });
  const afterRemove = await storage.keys(undefined, { storage: 'preferences' });
  console.assert(!afterRemove.includes('pref_key_a'), 'FAIL preferences: key still present after remove');

  // --- clear ---
  await storage.clear({ storage: 'preferences' });
  const afterClear = await storage.keys(undefined, { storage: 'preferences' });
  console.assert(afterClear.length === 0, 'FAIL preferences: keys not empty after clear');

  console.log('PASS preferences');
}
```

**期待される結果：**

| 手順 | 期待 |
|------|----------|
| `set` の後の `get` | `'hello-native'` を返す（null ではなく文字列） |
| `keys` | 書き込んだ 2 つのキーが配列に入っている |
| `remove` の後の `keys` | `pref_key_a` がなく、ほかのキーは残っている |
| `clear` の後の `keys` | 空の配列 `[]` |

**データが残ることの確認：** アプリを完全に終了し（iOS はスワイプで終了、Android は強制停止）、もう一度起動して、`clear` を呼ぶ前に `storage.get('pref_test_key', { storage: 'preferences' })` を呼びます。`'hello-native'` が返る必要があります。

---

### 3.2 Secure（Keychain / Android Keystore） {#32-secure-keychain--android-keystore}

**ネイティブの保存先：** iOS は Keychain（`SecItemAdd`/`SecItemCopyMatching`）、Android は Android Keystore で作った鍵による AES-256-GCM。アプリが鍵を渡すことはありません。

**Android についての注意：** Strata Storage 5.x は API 37 でコンパイルされます。Gradle の同期に失敗したら、アプリの Capacitor 9 のツールチェーンと compile SDK を確かめてから、Android Studio で **File > Sync Project with Gradle Files** をもう一度実行してください。

```typescript
async function testSecure() {
  const storage = defineStorage({
    defaultStorages: ['secure'],
  });
  storage.registerAdapter(new SecureAdapter());
  await storage.refreshAdapters();

  const secret = 'super-secret-token-abc123';
  await storage.set('secure_token', secret, { storage: 'secure' });

  // --- basic round-trip ---
  const got = await storage.get<string>('secure_token', { storage: 'secure' });
  console.assert(got === secret, 'FAIL secure: get after set');

  // --- keys and remove ---
  const keys = await storage.keys(undefined, { storage: 'secure' });
  console.assert(keys.includes('secure_token'), 'FAIL secure: key missing from keys()');

  await storage.remove('secure_token', { storage: 'secure' });
  const gone = await storage.get<string>('secure_token', { storage: 'secure' });
  console.assert(gone === null, 'FAIL secure: key still readable after remove');

  console.log('PASS secure');
}
```

**アプリの再起動後もデータが残ること：** Secure アダプターでいちばん大切な性質です。`set` を呼んだ後、アプリを強制終了して起動し直し、次を実行します。

```typescript
// Run this in isolation AFTER relaunching the app — do NOT call clear() before restarting
const storage = defineStorage({
  defaultStorages: ['secure'],
});
storage.registerAdapter(new SecureAdapter());
await storage.refreshAdapters();
const token = await storage.get<string>('secure_token', { storage: 'secure' });
console.assert(token === 'super-secret-token-abc123', 'FAIL secure: not persisted across restart');
console.log('PASS secure persistence');
```

**期待される結果：**

| 手順 | 期待 |
|------|----------|
| `set` の後の `get` | 秘密の文字列をそのまま返す |
| `keys` | `'secure_token'` が入っている |
| `remove` の後の `get` | `null` を返す |
| アプリの再起動後の `get` | 秘密の文字列をそのまま返す（Keychain / Android Keystore の値が再起動後も残っている） |

#### 3.2b Android：4.x からの更新 {#32b-android-upgrading-from-4x}

4.x は、安全な値を Jetpack の `EncryptedSharedPreferences` に保存していました。5.x は Android Keystore の鍵で暗号化した自分のファイルに保存し、古い値はそれぞれ最初に読み取るときに移します。

1. `strata-storage@4.0.1` を使うアプリのビルドをインストールし、上のコードで `secure_token` を書き込みます。
2. その上に、5.x を使うビルドをインストールします。データが消えるので、間でアンインストールしないでください。
3. `secure_token` を読み取ります。同じ秘密の値が返る必要があります。
4. アプリを強制停止し、もう一度開いて読み取ります。今度は、値は新しいファイルから返ります。

#### 3.2c Android：バックアップから復元した後 {#32c-android-after-a-restore}

バックアップで暗号化したファイルは戻りますが、その鍵が戻ることはありません。復元したアプリで安全な値を読み取ってください。`get()` は `StorageReadError`（`code: 'STORAGE_READ_FAILED'`）でリジェクトされる必要があります。ここで `null` が返ると「何も保存されていない」という意味になり、事実と違います。

---

### 3.3 SQLite {#33-sqlite}

確かめることは 4 つです。(a) `StorageValue` のラッパー全体が、書き込みと読み戻しの後も保たれる。(b) TTL の期限が過ぎると null が返る。(c) `database`/`table` の違う 2 つのアダプターのインスタンスがデータを共有しない。(d) `size(true)` が `detailed` の内訳を返す。

#### 3.3a タグ、TTL、メタデータ付きの値の書き込みと読み戻し {#33a-value-round-trip-with-tags-ttl-and-metadata}

```typescript
async function testSqliteRoundTrip() {
  const sqlite = new SqliteAdapter({ database: 'strata', table: 'storage' });
  const storage = defineStorage({
    defaultStorages: ['sqlite'],
  });
  storage.registerAdapter(sqlite);
  await storage.refreshAdapters();

  const payload = {
    userId: 'u_001',
    profile: { name: 'Alice', role: 'admin' },
    scores: [10, 20, 30],
  };

  await storage.set('rt_test', payload, {
    storage: 'sqlite',
    tags: ['user', 'profile'],
    expireAt: Date.now() + 60_000,          // 60 s from now
    metadata: { source: 'verify-run' },
  });

  const wrapper = await sqlite.get<typeof payload>('rt_test');

  // Shape assertions — these all fail if native returns a bare value instead of the wrapper
  console.assert(wrapper !== null, 'FAIL sqlite round-trip: get returned null');
  console.assert(typeof wrapper?.created === 'number', 'FAIL sqlite round-trip: created missing');
  console.assert(typeof wrapper?.updated === 'number', 'FAIL sqlite round-trip: updated missing');
  console.assert(typeof wrapper?.expires === 'number', 'FAIL sqlite round-trip: expires missing');
  console.assert(Array.isArray(wrapper?.tags), 'FAIL sqlite round-trip: tags not an array');
  console.assert(wrapper?.tags?.includes('profile'), 'FAIL sqlite round-trip: tag "profile" missing');
  console.assert(wrapper?.metadata?.source === 'verify-run', 'FAIL sqlite round-trip: metadata wrong');

  // Value shape
  console.assert(wrapper?.value?.userId === 'u_001', 'FAIL sqlite round-trip: value.userId wrong');
  console.assert(wrapper?.value?.scores?.length === 3, 'FAIL sqlite round-trip: value.scores length wrong');

  console.log('PASS sqlite round-trip');
}
```

**検証する内容：** ネイティブの `get` の処理が、列の生のバイト列ではなく `StorageValue<T>` のオブジェクト全体を返すこと。JS のアダプターは `result.value as StorageValue<T>` としているので、ネイティブが中の値だけを返すと、上の形の確認はすべて失敗します。

#### 3.3b TTL の期限切れ {#33b-ttl-expiry}

```typescript
async function testSqliteTtl() {
  const sqlite = new SqliteAdapter({ database: 'strata', table: 'storage' });
  const storage = defineStorage({
    defaultStorages: ['sqlite'],
  });
  storage.registerAdapter(sqlite);
  await storage.refreshAdapters();

  // Write with a 1-second TTL
  await storage.set('ttl_test', 'ephemeral', {
    storage: 'sqlite',
    expireAt: Date.now() + 1_000,
  });

  // Immediately readable
  const before = await storage.get<string>('ttl_test', { storage: 'sqlite' });
  console.assert(before === 'ephemeral', 'FAIL sqlite TTL: not readable before expiry');

  // Wait for expiry
  await new Promise(resolve => setTimeout(resolve, 1_500));

  const after = await storage.get<string>('ttl_test', { storage: 'sqlite' });
  console.assert(after === null, 'FAIL sqlite TTL: key still readable after expiry');

  console.log('PASS sqlite TTL');
}
```

#### 3.3c 複数のストアの分離 {#33c-multi-store-isolation}

これが、複数のストアの契約の中心です。`database` または `table` の引数が違う 2 つの `SqliteAdapter` インスタンスは、物理的に別の表に対応し、互いのデータが決して混ざらない必要があります。

```typescript
async function testSqliteMultiStore() {
  // Adapter A — database 'alpha', table 'main'
  const adapterA = new SqliteAdapter({ database: 'alpha', table: 'main' });
  const storageA = defineStorage({
    defaultStorages: ['sqlite'],
  });
  storageA.registerAdapter(adapterA);
  await storageA.refreshAdapters();

  // Adapter B — database 'beta', table 'main'
  const adapterB = new SqliteAdapter({ database: 'beta', table: 'main' });
  const storageB = defineStorage({
    defaultStorages: ['sqlite'],
  });
  storageB.registerAdapter(adapterB);
  await storageB.refreshAdapters();

  // Write the SAME key with different values to each store
  await storageA.set('collision_key', 'value-from-alpha', { storage: 'sqlite' });
  await storageB.set('collision_key', 'value-from-beta', { storage: 'sqlite' });

  const fromA = await storageA.get<string>('collision_key', { storage: 'sqlite' });
  const fromB = await storageB.get<string>('collision_key', { storage: 'sqlite' });

  console.assert(fromA === 'value-from-alpha', 'FAIL sqlite multi-store: alpha value wrong');
  console.assert(fromB === 'value-from-beta', 'FAIL sqlite multi-store: beta value wrong');
  console.assert(fromA !== fromB, 'FAIL sqlite multi-store: stores are not isolated');

  // Clearing one store must not affect the other
  await storageA.clear({ storage: 'sqlite' });
  const afterClearA = await storageA.get<string>('collision_key', { storage: 'sqlite' });
  const stillInB = await storageB.get<string>('collision_key', { storage: 'sqlite' });

  console.assert(afterClearA === null, 'FAIL sqlite multi-store: clear did not remove from alpha');
  console.assert(stillInB === 'value-from-beta', 'FAIL sqlite multi-store: clear leaked into beta');

  console.log('PASS sqlite multi-store');
}
```

**検証する内容：** ネイティブの処理が、渡された `database` と `table` を使い、`alpha.db` と `beta.db` がディスク上で別のファイルになること。無視していれば、どちらのストアも、最後に書いた値を返します。

#### 3.3d `size(true)` の形 {#33d-sizetrue-shape}

```typescript
async function testSqliteDetailedSize() {
  const sqlite = new SqliteAdapter({ database: 'strata', table: 'storage' });
  const storage = defineStorage({
    defaultStorages: ['sqlite'],
  });
  storage.registerAdapter(sqlite);
  await storage.refreshAdapters();

  // Seed a couple of entries so size is non-zero
  await storage.set('sz_a', { x: 1 }, { storage: 'sqlite', tags: ['t1'] });
  await storage.set('sz_b', 'plain string', { storage: 'sqlite' });

  const info = await sqlite.size(true);

  console.assert(typeof info.total === 'number', 'FAIL sqlite size: total not a number');
  console.assert(typeof info.count === 'number', 'FAIL sqlite size: count not a number');
  console.assert(info.count >= 2, 'FAIL sqlite size: count below 2 after seeding');

  // These must be populated when detailed=true
  console.assert(info.detailed !== undefined, 'FAIL sqlite size: detailed undefined');
  console.assert(typeof info.detailed?.keys === 'number', 'FAIL sqlite size: detailed.keys not a number');
  console.assert(typeof info.detailed?.values === 'number', 'FAIL sqlite size: detailed.values not a number');
  console.assert(typeof info.detailed?.metadata === 'number', 'FAIL sqlite size: detailed.metadata not a number');

  // Sanity: the sum of the three columns should be close to total
  const colSum = (info.detailed?.keys ?? 0) + (info.detailed?.values ?? 0) + (info.detailed?.metadata ?? 0);
  // Allow for padding / overhead — just check it's within an order of magnitude
  console.assert(colSum > 0 && colSum <= info.total * 5, 'FAIL sqlite size: column sum implausible');

  console.log('PASS sqlite size detailed', info);
}
```

**期待される `info` の形：**

```json
{
  "total": 312,
  "count": 2,
  "detailed": {
    "keys": 10,
    "values": 280,
    "metadata": 22
  }
}
```

正確なバイト数は、端末と行の内容によって変わります。大切なのは、`detailed` の 3 つのフィールドがすべてあり、負の値でないことです。

---

### 3.4 Filesystem {#34-filesystem}

**ネイティブの保存先：** キーごとに 1 つの JSON ファイル。アプリのサンドボックス内の専用のサブディレクトリに書き込まれます。

- iOS：`<NSDocumentsDirectory>/strata_storage/<sanitised-key>.json`
- Android：`<Context.getFilesDir()>/strata_storage/<sanitised-key>.json`

`StorageValue` のラッパー全体が JSON にシリアライズされ、ファイルの内容として書き込まれます。`keys()` はディレクトリを一覧にし、`size()` はファイルの大きさを合計します。

```typescript
async function testFilesystem() {
  const fsAdapter = new FilesystemAdapter();

  // Confirm the adapter reports itself as available on-device
  const available = await fsAdapter.isAvailable();
  console.assert(available === true, 'FAIL filesystem: isAvailable() returned false — plugin not wired?');

  const storage = defineStorage({
    defaultStorages: ['filesystem'],
  });
  storage.registerAdapter(fsAdapter);
  await storage.refreshAdapters();

  // --- set / get ---
  const testValue = { report: 'q1-2026', lines: 42 };
  await storage.set('fs_doc', testValue, { storage: 'filesystem' });

  const got = await storage.get<typeof testValue>('fs_doc', { storage: 'filesystem' });
  console.assert(got?.report === 'q1-2026', 'FAIL filesystem: get after set — report field wrong');
  console.assert(got?.lines === 42, 'FAIL filesystem: get after set — lines field wrong');

  // --- keys ---
  await storage.set('fs_doc_b', 'extra', { storage: 'filesystem' });
  const keys = await storage.keys(undefined, { storage: 'filesystem' });
  console.assert(keys.includes('fs_doc'), 'FAIL filesystem: keys missing fs_doc');
  console.assert(keys.includes('fs_doc_b'), 'FAIL filesystem: keys missing fs_doc_b');

  // --- remove ---
  await storage.remove('fs_doc_b', { storage: 'filesystem' });
  const afterRemove = await storage.keys(undefined, { storage: 'filesystem' });
  console.assert(!afterRemove.includes('fs_doc_b'), 'FAIL filesystem: key present after remove');

  // --- size ---
  const sizeInfo = await fsAdapter.size();
  console.assert(typeof sizeInfo.total === 'number' && sizeInfo.total > 0, 'FAIL filesystem: size().total not positive');
  console.assert(sizeInfo.count >= 1, 'FAIL filesystem: size().count is 0 after writing');

  // --- clear ---
  await storage.clear({ storage: 'filesystem' });
  const afterClear = await storage.keys(undefined, { storage: 'filesystem' });
  console.assert(afterClear.length === 0, 'FAIL filesystem: keys not empty after clear');

  console.log('PASS filesystem');
}
```

**実際のファイルの確認（任意ですが、おすすめします）：**

iOS シミュレーターでは、Xcode の画面でファイルが実際にあることを確かめられます。**Window > Devices and Simulators** を開き、シミュレーターを選び、アプリの横の設定アイコンから **Download Container** を選びます。`.xcappdata` を展開し、`AppData/Documents/strata_storage/fs_doc.json` を探してください。

Android エミュレーターでは、Android Studio の **Device File Explorer**（右下のパネル）で `data/data/<your.app.id>/files/strata_storage/` を開きます。`set` が成功していれば、そこに `fs_doc.json` が見えます。

---

### 3.5 保存先の種類ごとの `isAvailable` {#35-isavailable-per-storage-type}

すべてのテスト項目を実行する前に、アダプターごとに `isAvailable()` を呼び、プラグインのブリッジがつながっていることを確かめます。思いがけず `false` が返るものがあれば、§5 トラブルシューティングをご覧ください。

```typescript
async function testIsAvailable() {
  const prefs = new PreferencesAdapter();
  const secure = new SecureAdapter();
  const sqlite = new SqliteAdapter();
  const fs = new FilesystemAdapter();

  const results = {
    preferences: await prefs.isAvailable(),
    secure: await secure.isAvailable(),
    sqlite: await sqlite.isAvailable(),
    filesystem: await fs.isAvailable(),
  };

  console.log('isAvailable results:', results);

  // All four must be true on both platforms
  Object.entries(results).forEach(([name, val]) => {
    console.assert(val === true, `FAIL isAvailable: ${name} returned false`);
  });

  console.log('PASS isAvailable');
}
```

**プラットフォームごとに期待される結果：**

| 保存先の種類 | iOS シミュレーター | iOS 実機 | Android エミュレーター | Android 実機 |
|---|:---:|:---:|:---:|:---:|
| `preferences` | `true` | `true` | `true` | `true` |
| `secure` | `true` | `true` | `true` | `true` |
| `sqlite` | `true` | `true` | `true` | `true` |
| `filesystem` | `true` | `true` | `true` | `true` |

ウェブ（Capacitor 以外）のプラットフォームでは、`isAvailable()` は設計どおり `false` を返します。`isCapacitor()` で確かめているためです。ブラウザーのタブでこのテストを実行すると、必ず `false` になります。

---

## 4. 期待と実際の確認表 {#4-expected-vs-actual-checklist}

この表を印刷するかコピーしてください。プラットフォームごとにテスト項目を進めながら、マスに印を付けます。`console.assert` がすべて通り、ログに `PASS <section>` と出れば、そのマスは合格です。

| テスト | iOS シミュレーター | iOS 実機 | Android エミュレーター | Android 実機 |
|---|:---:|:---:|:---:|:---:|
| **isAvailable：preferences** | ☐ | ☐ | ☐ | ☐ |
| **isAvailable：secure** | ☐ | ☐ | ☐ | ☐ |
| **isAvailable：sqlite** | ☐ | ☐ | ☐ | ☐ |
| **isAvailable：filesystem** | ☐ | ☐ | ☐ | ☐ |
| **Preferences：set / get** | ☐ | ☐ | ☐ | ☐ |
| **Preferences：keys** | ☐ | ☐ | ☐ | ☐ |
| **Preferences：remove** | ☐ | ☐ | ☐ | ☐ |
| **Preferences：clear** | ☐ | ☐ | ☐ | ☐ |
| **Preferences：再起動後もデータが残る** | ☐ | ☐ | ☐ | ☐ |
| **Secure：set / get** | ☐ | ☐ | ☐ | ☐ |
| **Secure：remove** | ☐ | ☐ | ☐ | ☐ |
| **Secure：再起動後もデータが残る** | ☐ | ☐ | ☐ | ☐ |
| **Secure：4.x が書いた値を更新後に読み取れる** | — | — | ☐ | ☐ |
| **Secure：復元の後、`get` がエラーを投げ、null を返さない** | — | — | ☐ | ☐ |
| **SQLite：値の書き込みと読み戻し（ラッパーの形）** | ☐ | ☐ | ☐ | ☐ |
| **SQLite：TTL の期限が過ぎると null を返す** | ☐ | ☐ | ☐ | ☐ |
| **SQLite：複数のストアの分離** | ☐ | ☐ | ☐ | ☐ |
| **SQLite：size(true) の形** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem：isAvailable** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem：set / get** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem：keys / remove** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem：size** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem：clear** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem：Documents ディレクトリにファイルが見える** | ☐ | ☐ | ☐ | ☐ |

---

## 5. トラブルシューティング {#5-troubleshooting}

### プラグインが登録されておらず、どの呼び出しも `undefined` を返す {#plugin-not-registered--every-call-returns-undefined}

`StrataStoragePlugin.m` の `CAP_PLUGIN` マクロにメソッドがないか、ファイルがネイティブのターゲットにコンパイルされていないと、JavaScript の層はすべてのネイティブの呼び出しから `undefined` を受け取ります。次を確かめてください。

1. `ios/Plugin/StrataStoragePlugin.m` を開き、呼んでいるメソッドが `CAP_PLUGIN(StrataStoragePlugin, "StrataStorage", ...)` のブロックにあることを確かめます。完全な一覧は次のとおりです。
   ```
   isAvailable, get, set, remove, clear, keys, size, query, cleanupExpired,
   getUserDefaults, setUserDefaults, getKeychain, setKeychain
   ```
   ファイルシステムの操作は、共通の `get/set/remove/clear/keys/size` メソッドに `storage: 'filesystem'` を付けて行います。CAP_PLUGIN に別の項目は要りません。
2. もう一度 `npx cap sync ios` を実行して、更新した `.m` ファイルを Xcode のプロジェクトにコピーし直し、ビルドを消去（**Product > Clean Build Folder**、⇧⌘K）してからビルドし直します。

### iOS：`pod install` が失敗する、またはプラグインが見つからない {#ios-pod-install-fails-or-plugin-not-found}

- `cap sync` の後、`ios/App/Podfile`（CocoaPods を使うプロジェクト）に `strata-storage` があることを確かめます。なければ、`node_modules/strata-storage/StrataStorage.podspec` があり、正しい内容かを確かめてください。
- リポジトリのキャッシュが古いときは、`pod repo update` を実行してから、もう一度 `pod install` を実行します。
- SPM の場合：Xcode のパッケージ一覧にあるローカルのファイル参照が、正しい `strata-storage` のディレクトリを指していることを確かめます。`yarn build` を実行し直した後は、**File > Packages > Reset Package Caches** で SPM のキャッシュを消す必要があるかもしれません。

### Android：`secure` で `isAvailable()` が `false` を返す {#android-isavailable-returns-false-for-secure}

Strata Storage 5.x には API 26 以降が必要です。アプリの統合後の最小 SDK を確かめ、API 26 以降のエミュレーターのイメージを使ってください。

アプリがまだ API 37 未満でコンパイルしているなら、Android の設定を更新して、もう一度同期します。

```groovy
// android/app/build.gradle
android {
    compileSdkVersion 37
    defaultConfig {
        minSdkVersion 26
    }
}
```

### Android：「この端末にはない」キーで `StorageReadError` が出る {#android-storagereaderror-for-a-key-that-is-not-on-this-device}

アプリのデータがバックアップから戻っていますが、Android は、それを暗号化した鍵を決してバックアップしません。その値を読み取ることは、もうできません。安全な保存先を消去し、もう一度ログインしてもらってください。

```typescript
await storage.clear({ storage: 'secure' });
```

### SQLite の複数のストア：どちらのストアも同じ値を返す {#sqlite-multi-store-both-stores-return-the-same-value}

ネイティブの `get`/`set`/`clear`/`keys` の処理は、JS のオプションのオブジェクトから `database` と `table` を受け取ります。それでも 2 つのストアが重なるなら、ネイティブの処理で Capacitor の呼び出しオプションをそのままログに出し、引数が届いているかを確かめてください。Android では Java の処理の `call.getString("database")`、iOS では Swift の処理の `call.getString("database")` です。`nil` が返るなら、JS のアダプターが引数を渡していません。

### Filesystem：`isAvailable()` が `false` を返す {#filesystem-isavailable-returns-false}

`FilesystemAdapter.isAvailable()` は、プラグインを通して `StrataStorage.isAvailable({ storage: 'filesystem' })` を呼びます。ネイティブの処理は `'filesystem'` の場合を明示して扱い、`{ available: true }` を返す必要があります。`filesystem` の分岐がなければ、エラーになるか `false` を返します。ネイティブの振り分けの表が、4 種類の保存先をすべて扱っていることを確かめてください。

### Xcode：実行時に `StrataStoragePlugin` クラスが見つからない {#xcode-stratastorageplugin-class-not-found-at-runtime}

派生データを消去します。Xcode で **Product > Clean Build Folder**（⇧⌘K）を実行し、`~/Library/Developer/Xcode/DerivedData` を削除してから、ビルドし直してください。それでもクラスが見つからないときは、`StrataStoragePlugin.swift` がターゲットの **Compile Sources** ビルドフェーズに入っていることを確かめます。

