---
description: "Strata Storage с Firebase: профиль для нескольких устройств в Firestore, общий счётчик в Realtime Database, шифрование до отправки и безопасное включение."
---

# Примеры синхронизации с Firebase

Готовые примеры синхронизации Strata Storage через **Firebase** (Cloud Firestore или Realtime Database). Полный справочник по настройке — в [руководстве по Firebase](../guides/platforms/firebase.md).

Установите необязательную peer-зависимость: `yarn add firebase`.

## Firestore: профиль на нескольких устройствах {#firestore-cross-device-profile}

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

## Realtime Database: общий счётчик {#realtime-database-shared-counter}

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

## Шифрование до отправки с устройства {#encrypt-before-it-leaves-the-device}

Адаптеры Firebase хранят значения как есть, если на экземпляре Strata не включено шифрование. Настройте его до первой записи и передавайте пароль в каждую зашифрованную операцию:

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

## Включение с проверкой {#guarded-enable}

```typescript
import { enableFirebaseSync, isFirebaseAvailable } from 'strata-storage/firebase';

if (await isFirebaseAvailable()) {
  await enableFirebaseSync(storage, config);
} else {
  console.warn('Install the optional `firebase` dependency to enable cloud sync.');
}
```

## Смотрите также {#see-also}

- [Руководство по Firebase](../guides/platforms/firebase.md)
- [Примеры синхронизации](./cross-tab-sync.md)
- [Руководство по шифрованию](../guides/features/encryption.md)
