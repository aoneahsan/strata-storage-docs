---
title: "Strata Storage 故障排查"
topics: [troubleshooting, capacitor]
description: "解决 Strata Storage 的问题：安装和 peer 警告，运行时错误，浏览器、iOS 和 Android 上的问题，调用缓慢，数据丢失以及 TypeScript 错误。"
---

# 故障排查

使用 Strata Storage 时的常见问题和解决办法。

## 目录 {#table-of-contents}

- [安装问题](#installation-issues)
- [运行时错误](#runtime-errors)
- [特定平台的问题](#platform-specific-issues)
- [性能问题](#performance-issues)
- [数据持久化问题](#data-persistence-issues)
- [TypeScript 问题](#typescript-issues)

## 安装问题 {#installation-issues}

### 找不到包 {#package-not-found}

**问题**：`npm install strata-storage` 失败，提示找不到包。

**解决办法**：
```bash
# Clear npm cache
npm cache clean --force

# Try installing again
npm install strata-storage

# Or use specific version
npm install strata-storage@latest
```

### peer 依赖警告 {#peer-dependency-warnings}

**问题**：出现缺少 peer 依赖的警告。

**解决办法**：peer 依赖是可选的，只安装你需要的：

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

### 安装时的构建错误 {#build-errors-during-installation}

**问题**：iOS/Android 上原生模块构建出错。

**解决办法**：
```bash
# iOS: Update CocoaPods
cd ios && pod update && cd ..

# Android: Clean gradle cache
cd android && ./gradlew clean && cd ..

# Sync Capacitor
npx cap sync
```

## 运行时错误 {#runtime-errors}

### "Storage not initialized" {#storage-not-initialized}

**问题**：手动创建的 `Strata` 实例没有注册适配器，或者请求的适配器不可用。

**解决办法**：标准的网页适配器请用 `defineStorage()`，它会在用到时初始化：

```typescript
import { defineStorage } from 'strata-storage';
const storage = defineStorage();

await storage.set('key', 'value');
```

### 控制台出现 "Failed to get key … is not valid JSON" {#failed-to-get-key--is-not-valid-json-in-the-console}

**症状。** 每次加载页面都会出现以下一条或多条：

```
[strata-storage] Failed to get key _cltk from sessionStorage: SyntaxError: Unexpected token 's', "ts3hsf" is not valid JSON
[strata-storage] Failed to get key logger-level from localStorage: SyntaxError: Unexpected token 'w', "warn" is not valid JSON
```

**已在 2.9.0 中修复，请升级。** `yarn up strata-storage`（或 `npm i strata-storage@latest`）。不需要改代码，也不需要迁移：你的键都留在原处。

**当时发生了什么。** `localStorage` 和 `sessionStorage` 由同源的所有脚本共用，而网页适配器的键前缀在 3.0.0 之前是空的，所以适配器按名称判断时会匹配同源的每一个键，包括第三方的键。它随后把每个值当作 JSON 解析，并以 `error` 级别报告失败。`_cltk` 是 Microsoft Clarity 的会话键；触发它的通常是统计脚本，而不是你的代码。把日志接到 Sentry 的用户，每次清理、每个外来键都会收到一条报告。

还有两个后果，也由同一个修复解决：`keys()` 会返回库从未写过的键，而 TTL 清理可能会**删除**一个外来键，只因为它的 JSON 里恰好带有已过期的 `expires`。

**2.9.0 之后**，只有当存储的值是 `StorageValue` 包装时，适配器才把这个键当作自己的。外来的键会被安静地跳过：值不是我们的，说明键属于别人，而不是出了错。想看看跳过了什么：

```typescript
import { setLogLevel } from 'strata-storage';
setLogLevel('debug');
// [strata-storage] sessionStorage: skipping key "_cltk" — value is not readable as
// sessionStorage data (not written by this adapter).
```

**如果暂时无法升级**，可以提高日志级别，把 `error` 输出压下去（`setLogLevel('silent')`，注意这也会隐藏真正的错误），或者直接创建 `Strata`，只注册你要用的适配器。在 2.9.0 上，两者都不需要。

### "Operation 'subscribe' is not supported by indexedDB adapter" {#operation-subscribe-is-not-supported-by-indexeddb-adapter}

**症状。** 不带选项的 `storage.subscribe(cb)` 会抛出错误，往往让应用无法启动：

```
NotSupportedError: Operation 'subscribe' is not supported by indexedDB adapter
```

**已在 2.9.0 中修复，请升级。** 不限范围的形式会作用于所有已注册的适配器，而 `indexedDB`、`cookies` 和 `cache` 无法发出变更事件，所以文档中“监听所有适配器”的写法在任何默认实例上都会失败。现在会跳过无法观察的存储，你得到的监听器只连接能发出事件的那些。

**2.9.0 之前的变通写法**（现在仍然有效，而且只关心一个存储时更精确）：

```typescript
storage.subscribe(cb, { storage: 'localStorage' });
```

### QuotaExceededError {#quotaexceedederror}

**问题**：超出了浏览器的存储配额。

**解决办法**：`localStorage` 和 `sessionStorage` 每个源大约能放 5 MB。把较大的值放进 IndexedDB，并在重试之前删除已过期的内容：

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

**问题**：加密或解密失败。

**解决办法**：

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

**问题**：请求的存储适配器不可用。

**解决办法**：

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

## 特定平台的问题 {#platform-specific-issues}

### 网页浏览器的问题 {#web-browser-issues}

#### 隐私/无痕模式 {#privateincognito-mode}

**问题**：存储在隐私浏览模式下不工作。

**解决办法**：用 memory 适配器作为后备：

```typescript
const storage = defineStorage({
  defaultStorages: ['localStorage', 'indexedDB', 'memory']
});
```

#### Safari 禁用了 localStorage {#safari-localstorage-disabled}

**问题**：Safari 的隐私设置禁用了 localStorage。

**解决办法**：自动回退已经内置，也可以手动配置：

```typescript
const storage = defineStorage({
  defaultStorages: ['indexedDB', 'memory'] // Skip localStorage
});
```

#### 跨源问题 {#cross-origin-issues}

**问题**：无法从另一个源访问存储。

**解决办法**：浏览器会把每个源的存储分开。请用 `postMessage` 传递值，指明要发送到的源，并检查收到的内容来自哪个源：

```typescript
// In the iframe
window.parent.postMessage({ theme: 'dark' }, 'https://app.example.com');

// In the parent
window.addEventListener('message', async (event) => {
  if (event.origin !== 'https://widget.example.com') return;
  await storage.set('theme', event.data.theme);
});
```

### iOS 的问题 {#ios-issues}

#### 重启后读取 Keychain 失败 {#keychain-read-fails-after-a-restart}

**问题**：`secure` 适配器在 iOS 上抛出 `StorageReadError`。

**解决办法**：设备重启之后，要先解锁一次，Keychain 中的条目才能读取。如果你的应用在后台运行，请等它回到前台后再试。不要把这个错误当作“什么都没存”。Strata 不会请求 Face ID 权限，所以 `Info.plist` 不需要为它添加条目。

#### 更新应用后数据丢失 {#data-lost-after-app-update}

**问题**：更新应用后数据消失。

**解决办法**：存放在 WebView 自身存储中的值可能会被系统清除。在原生应用中，必须长期保留的内容请放进原生适配器：

```typescript
await storage.set('key', 'value', { storage: 'preferences' });
```

#### 无法打开 SQLite 数据库 {#sqlite-database-cant-be-opened}

**问题**：无法创建或访问 SQLite 数据库。

**解决办法**：Strata 在应用的 documents 目录中创建数据库，所以没有路径需要设置。运行 `npx cap sync`，重新构建应用，并查看错误中的原生消息。

### Android 的问题 {#android-issues}

#### SharedPreferences 加密失败 {#sharedpreferences-encryption-fails}

**问题**：`secure` 适配器抛出错误。

**解决办法**：Strata Storage 5.x 需要 Android API 26 或更高版本。检查已安装应用的 Android 版本和合并后的 `minSdk`，再查看 secure 适配器给出的原生异常。不要改用未加密的适配器重试敏感数据。

如果 `StorageReadError` 说数据是用“不在此设备上”的密钥加密的，说明应用的数据是从备份恢复的；Android 从不备份密钥。调用 `await storage.clear({ storage: 'secure' })`，然后请用户重新登录。

#### SQLite 数据库被锁定 {#sqlite-database-locked}

**问题**：出现数据库被锁定的错误。

**解决办法**：只创建一个实例，在需要的地方导入它：

```typescript
// storage.ts
export const storage = defineStorage();
```

## 性能问题 {#performance-issues}

### 写入缓慢 {#slow-writes}

**问题**：写入数据很慢。

**解决办法**：把互不依赖的写入一起发起，并对较小的值关闭压缩：

```typescript
await Promise.all([
  storage.set('key1', 'value1'),
  storage.set('key2', 'value2'),
  storage.set('key3', 'value3')
]);

await storage.set('small', 'value', { compress: false });
```

### 读取缓慢 {#slow-reads}

**问题**：读取数据很慢。

**解决办法**：把互不依赖的键一起读取，并把经常读取的值保留在应用自己的状态中。查询会读出存储中的每条记录，所以知道键时请用 `get()`：

```typescript
const values = await Promise.all(
  ['key1', 'key2', 'key3'].map((key) => storage.get(key))
);
```

### 内存占用高 {#high-memory-usage}

**问题**：应用占用内存过多。

**解决办法**：给 memory 适配器设置字节上限，并把较大的值放进 IndexedDB 或 SQLite：

```typescript
const storage = defineStorage({
  adapters: { memory: { maxSize: 5 * 1024 * 1024 } }
});

await storage.set('large', bigData, { storage: 'indexedDB' });
```

## 数据持久化问题 {#data-persistence-issues}

### 数据没有保留下来 {#data-not-persisting}

**问题**：重新加载页面后数据消失。

**解决办法**：

```typescript
// Don't use sessionStorage or memory for persistent data
await storage.set('key', 'value', {
  storage: 'localStorage' // Persists across sessions
});

// Or use default (picks best persistent storage)
await storage.set('key', 'value');
```

### 更新浏览器后数据丢失 {#data-lost-after-browser-update}

**问题**：浏览器更新清除了存储。

**解决办法**：使用多个存储位置：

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

### TTL 没有让数据过期 {#ttl-not-expiring-data}

**问题**：TTL 过后数据没有自动删除。

**解决办法**：确认已开启 TTL 清理：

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

## TypeScript 问题 {#typescript-issues}

### 类型错误 {#type-errors}

**问题**：TypeScript 类型错误。

**解决办法**：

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

### 缺少类型定义 {#missing-type-definitions}

**问题**：导入错误或缺少类型。

**解决办法**：

```typescript
// Ensure types are imported correctly
import { defineStorage, type StrataConfig } from 'strata-storage';

// Or use namespace imports
import * as StrataStorage from 'strata-storage';
const storage = StrataStorage.defineStorage();
```

### 框架集成的类型 {#framework-integration-types}

**问题**：React/Vue/Angular 中的类型错误。

**解决办法**：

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

## 问题仍未解决？ {#still-having-issues}

如果仍有问题：

1. **查看常见问题**：[常见问题](./faq.md)
2. **浏览文档**：[文档](https://stratastorage-docs.aoneahsan.com)
3. **开启调试模式**：
   ```typescript
   const storage = defineStorage({
     debug: { enabled: true, verbosity: 'verbose' }
   });
   ```
4. **联系我们**：[报告问题](https://stratastorage.aoneahsan.com/contact)

提交问题时，请附上：
- Strata Storage 的版本
- 平台（网页/iOS/Android）
- 浏览器或系统版本
- 能重现问题的最少代码
- 错误消息和堆栈跟踪
- 你已经试过的办法

## 获取帮助 {#getting-help}

- **联系 / 报告问题**：[stratastorage.aoneahsan.com/contact](https://stratastorage.aoneahsan.com/contact)
- **文档**：[stratastorage-docs.aoneahsan.com](https://stratastorage-docs.aoneahsan.com)
- **电子邮件**：aoneahsan@gmail.com
