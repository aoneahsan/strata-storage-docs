---
description: "Strata Storage مع Firebase: ملف شخصي عبر الأجهزة في Firestore، وعداد مشترك في Realtime Database، والتشفير قبل الرفع، وتفعيل محمي."
---

# أمثلة المزامنة عبر Firebase

أمثلة جاهزة للنسخ لمزامنة Strata Storage عبر **Firebase** ‏(Cloud Firestore أو Realtime Database). مرجع الإعدادات الكامل في [دليل Firebase](../guides/platforms/firebase.md).

تُثبَّت الاعتمادية النظيرة الاختيارية بـ `yarn add firebase`.

## ‏Firestore: ملف شخصي عبر الأجهزة {#firestore-cross-device-profile}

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

## ‏Realtime Database: عداد مشترك {#realtime-database-shared-counter}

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

## التشفير قبل مغادرة الجهاز {#encrypt-before-it-leaves-the-device}

تخزّن محوّلات Firebase القيم كما هي ما لم يُفعَّل التشفير على مثيل Strata. يُضبط التشفير قبل أول كتابة، ثم تُمرر كلمة مرور لكل عملية مشفّرة:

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

## تفعيل محمي {#guarded-enable}

```typescript
import { enableFirebaseSync, isFirebaseAvailable } from 'strata-storage/firebase';

if (await isFirebaseAvailable()) {
  await enableFirebaseSync(storage, config);
} else {
  console.warn('Install the optional `firebase` dependency to enable cloud sync.');
}
```

## انظر أيضًا {#see-also}

- [دليل Firebase](../guides/platforms/firebase.md)
- [أمثلة المزامنة](./cross-tab-sync.md)
- [دليل التشفير](../guides/features/encryption.md)
