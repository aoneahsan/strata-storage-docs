---
description: "Firebase と組み合わせる Strata Storage：Firestore での端末をまたぐプロフィール、Realtime Database での共有カウンター、送信前の暗号化、確認してからの有効化。"
---

# Firebase 同期のサンプル

**Firebase**（Cloud Firestore または Realtime Database）を通して Strata Storage を同期する、そのままコピーして使えるサンプルです。設定の完全なリファレンスは [Firebase ガイド](../guides/platforms/firebase.md)をご覧ください。

任意のピア依存を `yarn add firebase` でインストールします。

## Firestore：端末をまたぐプロフィール {#firestore-cross-device-profile}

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

## Realtime Database：共有カウンター {#realtime-database-shared-counter}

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

## 端末の外に出る前に暗号化する {#encrypt-before-it-leaves-the-device}

Strata のインスタンスで暗号化をオンにしない限り、Firebase のアダプターは値をそのまま保存します。最初の書き込みより前に暗号化を設定し、暗号化する操作ごとにパスワードを渡してください。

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

## 確認してから有効にする {#guarded-enable}

```typescript
import { enableFirebaseSync, isFirebaseAvailable } from 'strata-storage/firebase';

if (await isFirebaseAvailable()) {
  await enableFirebaseSync(storage, config);
} else {
  console.warn('Install the optional `firebase` dependency to enable cloud sync.');
}
```

## 関連項目 {#see-also}

- [Firebase ガイド](../guides/platforms/firebase.md)
- [同期のサンプル](./cross-tab-sync.md)
- [暗号化ガイド](../guides/features/encryption.md)
