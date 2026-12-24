---
description: "用 Cloud Firestore 或 Realtime Database 在设备和用户之间同步 Strata Storage：安装、快速入门、FirebaseSyncConfig、行为和注意事项。"
---

# Firebase 同步指南

用 **Firebase**（**Cloud Firestore** 或 **Realtime Database**）在设备和用户之间同步 Strata Storage。Firebase 是**可选的 peer 依赖**：只有调用 `enableFirebaseSync` 时才会动态加载，所以不使用它就不会给打包文件增加任何内容。核心包仍然保证零运行时依赖。

## 安装 {#installation}

```bash
# the package itself
yarn add strata-storage

# Firebase is an OPTIONAL peer dependency — install it only if you use this feature
yarn add firebase
```

从专用的入口导入 Firebase 辅助函数：

```typescript
import { enableFirebaseSync, isFirebaseAvailable } from 'strata-storage/firebase';
```

## 快速入门（Firestore） {#quick-start-firestore}

```typescript
import { defineStorage } from 'strata-storage';
import { enableFirebaseSync } from 'strata-storage/firebase';

const storage = defineStorage();

await enableFirebaseSync(storage, {
  apiKey: 'YOUR_API_KEY',
  authDomain: 'your-app.firebaseapp.com',
  projectId: 'your-app',
  appId: 'YOUR_APP_ID',
  firestore: true,            // register the Firestore adapter
  collectionName: 'strata-storage', // optional (this is the default)
});

// Use it like any other store — writes go to Firestore, and onSnapshot pushes
// remote changes back into your subscribers.
await storage.set('profile', { name: 'Ada' }, { storage: 'firestore' });
const profile = await storage.get('profile', { storage: 'firestore' });
```

## 快速入门（Realtime Database） {#quick-start-realtime-database}

```typescript
await enableFirebaseSync(storage, {
  apiKey: 'YOUR_API_KEY',
  authDomain: 'your-app.firebaseapp.com',
  projectId: 'your-app',
  appId: 'YOUR_APP_ID',
  realtimeDatabase: true, // register the Realtime Database adapter
});

await storage.set('counter', 1, { storage: 'realtime' });
```

你可以**同时**开启两者（`firestore: true, realtimeDatabase: true`），它们各自注册自己的适配器（`firestore` / `realtime`）。

## 配置：`FirebaseSyncConfig` {#configuration--firebasesyncconfig}

```typescript
interface FirebaseSyncConfig {
  apiKey: string;            // required — Firebase web API key
  authDomain: string;        // required
  projectId: string;         // required
  appId: string;             // required
  storageBucket?: string;
  messagingSenderId?: string;
  realtimeDatabase?: boolean; // register the Realtime Database adapter
  firestore?: boolean;        // register the Firestore adapter
  collectionName?: string;    // Firestore collection only (default: 'strata-storage'); the RTDB root is always 'strata-storage'
  syncInterval?: number;
}
```

如果 Firebase 应用还没有初始化，`enableFirebaseSync` 会先初始化它，然后通过 `registerAdapter` 在你的 `Strata` 实例上注册所请求的适配器。请用 `{ storage: 'firestore' }` 或 `{ storage: 'realtime' }` 明确选择它们，或把它们加入 `defaultStorages` 的顺序。

## 适配器的行为 {#how-the-adapters-behave}

| | `firestore` | `realtime` |
|---|---|---|
| 持久性 | ✅ 远程 | ✅ 远程 |
| 可观察（`subscribe`） | ✅ 通过 `onSnapshot` | ✅ 通过 `onValue` |
| 可查询 | ✅ | ❌ |
| 存储布局 | 在 `collectionName` 中每个键一个文档 | `strata-storage/<key>` |
| `size()` | 返回 `{ total: 0, count: 0 }`（不计算） | 粗略估计 |

远程变更通过你的 `subscribe(...)` 回调送达，并带有 `source: 'remote'`，所以你可以把它们与本地写入区分开。

## 检查可用性 {#checking-availability}

```typescript
import { isFirebaseAvailable } from 'strata-storage/firebase';

if (await isFirebaseAvailable()) {
  await enableFirebaseSync(storage, config);
}
```

只有当可选的 `firebase` 依赖能够导入时，`isFirebaseAvailable()` 的结果才是 `true`。

## 注意事项和最佳实践 {#caveats--best-practices}

- **Strata 不会对这些适配器中存放的数据加密**（`encrypted: false`）。数据按原样存储在 Firebase 中。如果需要保密，请结合[加密功能](../features/encryption.md)（在值离开设备之前加密），和/或依靠 Firebase 安全规则控制访问。
- 用 Auth 和安全规则**保护你的 Firebase 项目**，Strata 不管理认证或授权。
- `firestore.size()` 只返回固定值（`{ total: 0, count: 0 }`），不要用它计算配额。
- 价格和配额由 Firebase 决定，而不是 Strata，请据此设计读写方式。

## 另请参阅 {#see-also}

- [Firebase 示例](../../examples/firebase.md)
- [同步功能](../features/sync.md)
- [加密指南](../features/encryption.md)
