---
title: "原生存储真机验证"
topics: [capacitor, ios, android, testing]
description: "在已安装的 iOS 或 Android 应用上验证 Strata Storage 的原生适配器：在 Capacitor 9 上设置宿主应用、同步，以及写入、读取和重启检查。"
---

# 在真机上检查原生存储

> **适用对象：** 包的作者（或有 Xcode 和 Android Studio 的贡献者）。
>
> **目的：** 质量检查（类型检查 + 构建 + lint）覆盖 JS/TS 层，但到不了原生桥接。iOS Swift 或 Android Java 代码的每次变更，都必须在模拟器或真机上手动验证。这份指南给出确切的步骤和预期结果，避免遗漏。
>
> **涵盖 5.x：** Capacitor 9 宿主应用，Android API 26 或更高版本、compile SDK 37，或 iOS 16 或更高版本。

---

## 目录 {#contents}

1. [为什么原生验证不能自动化](#1-why-native-verification-cannot-be-automated)
2. [设置宿主应用](#2-host-app-setup)
3. [测试矩阵](#3-test-matrix)
   - [3.1 Preferences（UserDefaults / SharedPreferences）](#31-preferences-userdefaults--sharedpreferences)
   - [3.2 Secure（Keychain / Android Keystore）](#32-secure-keychain--android-keystore)
   - [3.3 SQLite](#33-sqlite)
   - [3.4 Filesystem](#34-filesystem)
   - [3.5 每种存储类型的 `isAvailable`](#35-isavailable-per-storage-type)
4. [预期与实际对照清单](#4-expected-vs-actual-checklist)
5. [故障排查](#5-troubleshooting)

---

## 1. 为什么原生验证不能自动化 {#1-why-native-verification-cannot-be-automated}

Capacitor 桥接会把 JavaScript 的每次调用序列化，传给在 `StrataStoragePlugin.m` 中注册的原生方法。在任何网页/Node 环境中，`isCapacitor()` 都返回 `false`，每次 `StrataStorage.*` 调用都会转到网页后备；离开真机或模拟器，就无法启动 iOS 或 Android 运行环境。

这意味着有四件事在真机之外无法验证：

- **SQLite 多存储**：`database`/`table` 值不同的两个 `SqliteAdapter` 实例，是否在磁盘上产生物理上分开的数据表。
- **读回的值的形状**：原生 `get` 返回的是完整的 `StorageValue` 包装（带有 `created`、`updated`、`expires`、`tags`、`metadata`），还是只有里面的值。
- **`size(true)`**：原生端是否填写了 `detailed.keys / values / metadata` 字节明细。
- **文件系统**：在两个平台上，读写是否真的落在应用的 documents 目录中。

`StrataStoragePlugin.m` 中的 CAP_PLUGIN 宏是注册的地方：如果列表中缺少某个方法，JS 对它的每次调用都会悄悄返回 `undefined`。每当某个方法似乎不可用时，请先检查这份列表。

---

## 2. 设置宿主应用 {#2-host-app-setup}

你需要一个把 `strata-storage` 列为本地依赖的 Capacitor 应用。首选是 `example-apps/demo-app/` 中的演示应用。如果更想用全新的临时应用，下面的步骤会从零创建一个。

### 2.1 创建（或复用）Capacitor 宿主应用 {#21-create-or-reuse-a-capacitor-host-app}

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

### 2.2 指向本地构建的 strata-storage {#22-point-to-your-local-build-of-strata-storage}

先构建这个包，再使用 `file:` 引用，让宿主应用看到你的原生源代码本身。

```bash
# From the strata-storage root
yarn build

# In your host app's package.json, add:
# "strata-storage": "file:../../"   (adjust the relative path)
yarn install
```

### 2.3 添加原生平台（已存在则跳过） {#23-add-native-platforms-skip-if-they-already-exist}

```bash
npx cap add ios
npx cap add android
```

### 2.4 同步 {#24-sync}

每次重新构建 `strata-storage` 或改动任何原生文件之后，都必须运行同步。

```bash
npx cap sync ios
npx cap sync android
```

`cap sync` 会把构建好的 JS 打包文件和原生插件复制到 Xcode 和 Gradle 项目中。它不会安装 CocoaPods。

### 2.5 iOS：CocoaPods / SPM {#25-ios--cocoapods--spm}

```bash
cd ios/App
pod install
cd ../..
```

如果项目使用 Swift Package Manager 而不是 CocoaPods，请在 Xcode 中打开 `ios/App/App.xcodeproj`，进入 **File > Packages > Resolve Package Versions**，等待解析完成。

使用 CocoaPods 时，请打开 workspace，绝不要打开 `.xcodeproj`：

```bash
npx cap open ios
# or, with CocoaPods: open ios/App/App.xcworkspace
```

在 Xcode 工具栏中选择模拟器或已连接的设备，然后按 **Run**（⌘R）。

### 2.6 Android：Gradle 同步 {#26-android--gradle-sync}

```bash
npx cap open android
```

Android Studio 会打开。等待 **Gradle sync** 完成（底部有进度条）。如果同步失败，请使用 **Build > Sync Project with Gradle Files**，并在 **Build** 输出面板中查看错误。

在设备下拉列表中选择模拟器或已连接的设备，然后按 **Run**（绿色三角形）。

### 2.7 把测试脚本接入应用 {#27-plumbing-the-test-script-into-the-app}

最简单的办法是在宿主应用中加一个按钮，调用 `runStorageTests()` 函数，并把结果输出到可见的 `<pre>` 元素或原生日志。§3 中的代码是各自独立的异步函数，可以从那个按钮调用。完成测试矩阵时，请用 `console.log`（在 Xcode 的设备控制台和 `adb logcat` 中可见）记录通过或失败的输出。

---

## 3. 测试矩阵 {#3-test-matrix}

所有代码都使用 `strata-storage` 中的 `defineStorage()`。请在测试文件顶部导入它：

```typescript
import { defineStorage } from 'strata-storage';
import { PreferencesAdapter } from 'strata-storage/capacitor';
import { SecureAdapter } from 'strata-storage/capacitor';
import { SqliteAdapter } from 'strata-storage/capacitor';
import { FilesystemAdapter } from 'strata-storage/capacitor';
```

每一节都是独立的。你可以按任何顺序单独运行。

---

### 3.1 Preferences（UserDefaults / SharedPreferences） {#31-preferences-userdefaults--sharedpreferences}

**原生存储：** iOS 上是 `NSUserDefaults`，Android 上是 `SharedPreferences`。数据在应用重启后仍会保留，但不加密。不要在这里存放令牌或凭据。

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

**预期结果：**

| 步骤 | 预期 |
|------|----------|
| `set` 之后的 `get` | 返回 `'hello-native'`（字符串，不是 null） |
| `keys` | 数组包含写入的两个键 |
| `remove` 之后的 `keys` | `pref_key_a` 不存在；其他键仍在 |
| `clear` 之后的 `keys` | 空数组 `[]` |

**持久性检查：** 完全停止应用（iOS 上滑动关闭，Android 上强制停止），重新打开，并在调用 `clear` 之前调用 `storage.get('pref_test_key', { storage: 'preferences' })`。它必须仍然返回 `'hello-native'`。

---

### 3.2 Secure（Keychain / Android Keystore） {#32-secure-keychain--android-keystore}

**原生存储：** iOS Keychain（`SecItemAdd`/`SecItemCopyMatching`）；Android 使用 AES-256-GCM，密钥在 Android Keystore 中生成。你的应用不提供任何密钥。

**Android 说明：** Strata Storage 5.x 以 API 37 编译。如果 Gradle 同步失败，请先检查宿主应用的 Capacitor 9 工具链和 compile SDK，再在 Android Studio 中重试 **File > Sync Project with Gradle Files**。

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

**应用重启后的持久性：** 这是 Secure 适配器最重要的特性。调用 `set` 之后，强制退出应用并重新打开。然后：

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

**预期结果：**

| 步骤 | 预期 |
|------|----------|
| `set` 之后的 `get` | 返回完全相同的机密字符串 |
| `keys` | 包含 `'secure_token'` |
| `remove` 之后的 `get` | 返回 `null` |
| 应用重启之后的 `get` | 返回完全相同的机密字符串（Keychain / Android Keystore 在重启后仍保留） |

#### 3.2b Android：从 4.x 升级 {#32b-android-upgrading-from-4x}

4.x 把安全值保存在 Jetpack 的 `EncryptedSharedPreferences` 中。5.x 把它们保存在自己的文件中，用 Android Keystore 中的密钥加密，并在第一次读取时移动每个旧值。

1. 安装使用 `strata-storage@4.0.1` 的宿主应用构建，用上面的代码写入 `secure_token`。
2. 在它上面安装使用 5.x 的构建。中间不要卸载，因为卸载会删除数据。
3. 读取 `secure_token`。它必须返回同样的机密。
4. 强制停止应用，重新打开，再读一次。这时值来自新文件。

#### 3.2c Android：从备份恢复之后 {#32c-android-after-a-restore}

备份可以恢复加密的文件，但绝不会恢复它的密钥。请在恢复后的安装中读取一个安全值：`get()` 必须以 `StorageReadError`（`code: 'STORAGE_READ_FAILED'`）拒绝。如果这里返回 `null`，就表示“什么都没存”，而这并不是事实。

---

### 3.3 SQLite {#33-sqlite}

有四件事需要验证：(a) 完整的 `StorageValue` 包装在写入并读回后保持不变，(b) 过了期限后 TTL 过期返回 null，(c) `database`/`table` 不同的两个适配器实例不共享数据，(d) `size(true)` 返回 `detailed` 明细。

#### 3.3a 带标签、TTL 和元数据写入并读回 {#33a-value-round-trip-with-tags-ttl-and-metadata}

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

**验证的内容：** 原生 `get` 处理程序返回完整的 `StorageValue<T>` 对象，而不是列中的原始字节。JS 适配器使用 `result.value as StorageValue<T>`；如果原生端只返回里面的值，上面所有的形状检查都会失败。

#### 3.3b TTL 过期 {#33b-ttl-expiry}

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

#### 3.3c 多存储隔离 {#33c-multi-store-isolation}

这是多存储约定的核心：`database` 或 `table` 参数不同的两个 `SqliteAdapter` 实例，必须对应到分开的物理数据表，绝不能让数据互相混入。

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

**验证的内容：** 原生处理程序使用收到的 `database` 和 `table`，所以 `alpha.db` 和 `beta.db` 在磁盘上是不同的文件。如果忽略它们，两个存储都会返回最后写入的值。

#### 3.3d `size(true)` 的形状 {#33d-sizetrue-shape}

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

**`info` 的预期形状：**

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

确切的字节数会随设备和行内容而不同；重要的是三个 `detailed` 字段都存在，而且不为负数。

---

### 3.4 Filesystem {#34-filesystem}

**原生存储：** 每个键一个 JSON 文件，写在应用沙盒存储的专用子目录下：

- iOS：`<NSDocumentsDirectory>/strata_storage/<sanitised-key>.json`
- Android：`<Context.getFilesDir()>/strata_storage/<sanitised-key>.json`

完整的 `StorageValue` 包装序列化为 JSON，作为文件内容写入。`keys()` 列出目录。`size()` 计算文件大小的总和。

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

**验证物理文件（可选，但推荐）：**

在 iOS 模拟器上，可以通过 Xcode 的 Device & Simulators 窗口确认文件确实存在：**Window > Devices and Simulators**，选择模拟器，点击应用旁边的设置图标，选择 **Download Container**。解压 `.xcappdata`，查找 `AppData/Documents/strata_storage/fs_doc.json`。

在 Android 模拟器上，请使用 Android Studio 的 **Device File Explorer**（右下角面板），进入 `data/data/<your.app.id>/files/strata_storage/`。`set` 成功之后，应该能在那里看到 `fs_doc.json`。

---

### 3.5 每种存储类型的 `isAvailable` {#35-isavailable-per-storage-type}

运行完整的测试矩阵之前，请对每个适配器调用 `isAvailable()`，确认插件桥接已连接。如果其中任何一个意外返回 `false`，见 §5 故障排查。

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

**各平台的预期结果：**

| 存储类型 | iOS 模拟器 | iOS 真机 | Android 模拟器 | Android 真机 |
|---|:---:|:---:|:---:|:---:|
| `preferences` | `true` | `true` | `true` | `true` |
| `secure` | `true` | `true` | `true` | `true` |
| `sqlite` | `true` | `true` | `true` | `true` |
| `filesystem` | `true` | `true` | `true` | `true` |

在网页（非 Capacitor）平台上，`isAvailable()` 有意返回 `false`，因为检查由 `isCapacitor()` 把关。在浏览器标签页中运行这些测试，始终会返回 `false`。

---

## 4. 预期与实际对照清单 {#4-expected-vs-actual-checklist}

打印或复制这张表。在每个平台上完成测试矩阵时，逐格打勾。当所有 `console.assert` 调用都通过，并且日志输出 `PASS <section>` 时，这一格就算通过。

| 测试 | iOS 模拟器 | iOS 真机 | Android 模拟器 | Android 真机 |
|---|:---:|:---:|:---:|:---:|
| **isAvailable：preferences** | ☐ | ☐ | ☐ | ☐ |
| **isAvailable：secure** | ☐ | ☐ | ☐ | ☐ |
| **isAvailable：sqlite** | ☐ | ☐ | ☐ | ☐ |
| **isAvailable：filesystem** | ☐ | ☐ | ☐ | ☐ |
| **Preferences：set / get** | ☐ | ☐ | ☐ | ☐ |
| **Preferences：keys** | ☐ | ☐ | ☐ | ☐ |
| **Preferences：remove** | ☐ | ☐ | ☐ | ☐ |
| **Preferences：clear** | ☐ | ☐ | ☐ | ☐ |
| **Preferences：重启后仍保留** | ☐ | ☐ | ☐ | ☐ |
| **Secure：set / get** | ☐ | ☐ | ☐ | ☐ |
| **Secure：remove** | ☐ | ☐ | ☐ | ☐ |
| **Secure：重启后仍保留** | ☐ | ☐ | ☐ | ☐ |
| **Secure：4.x 写入的值在升级后可以读取** | — | — | ☐ | ☐ |
| **Secure：从备份恢复之后，`get` 抛出错误，不返回 null** | — | — | ☐ | ☐ |
| **SQLite：值写入并读回（包装的形状）** | ☐ | ☐ | ☐ | ☐ |
| **SQLite：TTL 过期返回 null** | ☐ | ☐ | ☐ | ☐ |
| **SQLite：多存储隔离** | ☐ | ☐ | ☐ | ☐ |
| **SQLite：size(true) 的形状** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem：isAvailable** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem：set / get** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem：keys / remove** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem：size** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem：clear** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem：文件在 Documents 目录中可见** | ☐ | ☐ | ☐ | ☐ |

---

## 5. 故障排查 {#5-troubleshooting}

### 插件没有注册：每次调用都返回 `undefined` {#plugin-not-registered--every-call-returns-undefined}

当 `StrataStoragePlugin.m` 中的 `CAP_PLUGIN` 宏缺少某个方法，或该文件没有编译进原生目标时，JavaScript 层的所有原生调用都会得到 `undefined`。请检查：

1. 打开 `ios/Plugin/StrataStoragePlugin.m`，确认你调用的方法出现在 `CAP_PLUGIN(StrataStoragePlugin, "StrataStorage", ...)` 块中。完整列表应该是：
   ```
   isAvailable, get, set, remove, clear, keys, size, query, cleanupExpired,
   getUserDefaults, setUserDefaults, getKeychain, setKeychain
   ```
   文件系统操作通过通用的 `get/set/remove/clear/keys/size` 方法和 `storage: 'filesystem'` 进行，不需要单独的 CAP_PLUGIN 条目。
2. 再次运行 `npx cap sync ios`，强制把更新后的 `.m` 文件复制到 Xcode 项目，然后清理构建（**Product > Clean Build Folder**，⇧⌘K）并重新构建。

### iOS：`pod install` 失败或找不到插件 {#ios-pod-install-fails-or-plugin-not-found}

- 确认 `cap sync` 之后 `strata-storage` 出现在 `ios/App/Podfile` 中（使用 CocoaPods 的项目）。如果没有，请检查 `node_modules/strata-storage/StrataStorage.podspec` 是否存在且有效。
- 如果仓库缓存已过时，请运行 `pod repo update`，再运行一次 `pod install`。
- 使用 SPM 时：确认 Xcode 包列表中的本地文件引用指向正确的 `strata-storage` 目录。重新运行 `yarn build` 之后，可能需要通过 **File > Packages > Reset Package Caches** 重置 SPM 缓存。

### Android：`secure` 的 `isAvailable()` 返回 `false` {#android-isavailable-returns-false-for-secure}

Strata Storage 5.x 需要 API 26 或更高版本。请确认宿主应用合并后的最低 SDK，并使用 API 26+ 的模拟器镜像。

如果宿主应用仍以低于 API 37 的版本编译，请更新它的 Android 配置并再次同步：

```groovy
// android/app/build.gradle
android {
    compileSdkVersion 37
    defaultConfig {
        minSdkVersion 26
    }
}
```

### Android：读取“不在此设备上”的键时出现 `StorageReadError` {#android-storagereaderror-for-a-key-that-is-not-on-this-device}

应用的数据是从备份恢复的，而 Android 从不备份加密它的密钥。那些值再也无法读取。请清空安全存储，并请用户重新登录一次：

```typescript
await storage.clear({ storage: 'secure' });
```

### SQLite 多存储：两个存储返回同一个值 {#sqlite-multi-store-both-stores-return-the-same-value}

原生的 `get`/`set`/`clear`/`keys` 处理程序从 JS 选项对象接收 `database` 和 `table`。如果两个存储仍然冲突，请在原生处理程序中记录 Capacitor 调用的原始选项，确认参数已经送达。在 Android 上是 Java 处理程序中的 `call.getString("database")`；在 iOS 上是 Swift 处理程序中的 `call.getString("database")`。返回 `nil` 表示 JS 适配器没有传递该参数。

### Filesystem：`isAvailable()` 返回 `false` {#filesystem-isavailable-returns-false}

`FilesystemAdapter.isAvailable()` 通过插件调用 `StrataStorage.isAvailable({ storage: 'filesystem' })`。原生处理程序必须明确处理 `'filesystem'` 这种情况，并返回 `{ available: true }`。如果没有 `filesystem` 分支，就会落到错误处理或返回 `false`。请确认原生的分派表涵盖全部四种存储类型。

### Xcode：运行时找不到 `StrataStoragePlugin` 类 {#xcode-stratastorageplugin-class-not-found-at-runtime}

清理派生数据：在 Xcode 中进入 **Product > Clean Build Folder**（⇧⌘K），删除 `~/Library/Developer/Xcode/DerivedData`，然后重新构建。如果仍然找不到这个类，请确认 `StrataStoragePlugin.swift` 已包含在目标的 **Compile Sources** 构建阶段中。

