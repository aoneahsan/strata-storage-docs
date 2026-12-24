---
description: "Strata Storage 与 Firebase：Firestore 中跨设备的用户资料、Realtime Database 中的共享计数器、上传之前加密，以及有保护地开启。"
---

# Firebase 同步示例

可以直接复制使用的示例，通过 **Firebase**（Cloud Firestore 或 Realtime Database）同步 Strata Storage。完整的配置参考见 [Firebase 指南](../guides/platforms/firebase.md)。

用 `yarn add firebase` 安装可选的 peer 依赖。

## Firestore：跨设备的用户资料 {#firestore-cross-device-profile}

```typescript
import { Strata, defineStorage } from 'strata-storage';
import { enableFirebaseSync } from 'strata-storage/firebase';

const storage = defineStorage();

await enableFirebaseSync(storage, {
  apiKey: 'YOUR_API_KEY',
  authDomain: 'your-app.firebaseapp.com',
  projectId: 'your-app',
  appId: 'YOUR_APP_ID',
  firestore: true,
});

// Write/read against Firestore
await storage.set('profile', { name: 'Ada', theme: 'dark' }, { storage: 'firestore' });
const profile = await storage.get('profile', { storage: 'firestore' });

// React to remote changes from other devices/users
const unsubscribe = storage.subscribe(
  (change) => {
    if (change.source === 'remote') {
      console.log('Remote update:', change.key, change.newValue);
    }
  },
  { storage: 'firestore' },
);

// later: unsubscribe();
```

## Realtime Database：共享计数器 {#realtime-database-shared-counter}

```typescript
import { Strata, defineStorage } from 'strata-storage';
import { enableFirebaseSync } from 'strata-storage/firebase';

const storage = defineStorage();

await enableFirebaseSync(storage, {
  apiKey: 'YOUR_API_KEY',
  authDomain: 'your-app.firebaseapp.com',
  projectId: 'your-app',
  appId: 'YOUR_APP_ID',
  realtimeDatabase: true,
});

await storage.set('counter', 0, { storage: 'realtime' });

storage.subscribe(
  (change) => console.log('counter is now', change.newValue),
  { storage: 'realtime' },
);
```

## 离开设备之前先加密 {#encrypt-before-it-leaves-the-device}

除非在 Strata 实例上开启加密，否则 Firebase 适配器会按原样存储值。请在第一次写入之前配置加密，然后为每次加密操作传入密码：

```typescript
const encryptedStorage = defineStorage({ encryption: { enabled: true } });
await enableFirebaseSync(encryptedStorage, {
  apiKey: 'YOUR_API_KEY',
  authDomain: 'your-app.firebaseapp.com',
  projectId: 'your-app',
  appId: 'YOUR_APP_ID',
  firestore: true,
});
await encryptedStorage.set('secret', sensitiveValue, {
  storage: 'firestore',
  encrypt: true,
  encryptionPassword: userProvidedPassword,
});
```

## 有保护地开启 {#guarded-enable}

```typescript
import { enableFirebaseSync, isFirebaseAvailable } from 'strata-storage/firebase';

if (await isFirebaseAvailable()) {
  await enableFirebaseSync(storage, config);
} else {
  console.warn('Install the optional `firebase` dependency to enable cloud sync.');
}
```

## 另请参阅 {#see-also}

- [Firebase 指南](../guides/platforms/firebase.md)
- [同步示例](./cross-tab-sync.md)
- [加密指南](../guides/features/encryption.md)
