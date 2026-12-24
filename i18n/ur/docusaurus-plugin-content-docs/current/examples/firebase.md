---
description: "Firebase کے ساتھ Strata Storage: Firestore میں کئی ڈیوائسز کی پروفائل، Realtime Database میں مشترکہ گنتی، بھیجنے سے پہلے انکرپشن اور احتیاط سے آن کرنا۔"
---

# Firebase سنک کی مثالیں

Strata Storage کو **Firebase** (Cloud Firestore یا Realtime Database) کے ذریعے سنک کرنے کی مثالیں، جنہیں آپ سیدھا کاپی کر سکتے ہیں۔ کنفیگریشن کا پورا حوالہ [Firebase گائیڈ](../guides/platforms/firebase.md) میں ہے۔

اختیاری peer ڈیپنڈنسی `yarn add firebase` سے انسٹال کریں۔

## Firestore: کئی ڈیوائسز پر ایک پروفائل {#firestore-cross-device-profile}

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

## Realtime Database: مشترکہ گنتی {#realtime-database-shared-counter}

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

## ڈیوائس سے نکلنے سے پہلے انکرپٹ کریں {#encrypt-before-it-leaves-the-device}

Strata انسٹنس پر انکرپشن آن نہ ہو تو Firebase اڈاپٹرز ویلیوز جوں کی توں رکھتے ہیں۔ پہلی لکھائی سے پہلے انکرپشن کنفیگر کریں، پھر ہر انکرپٹڈ کام پر پاس ورڈ دیں:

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

## احتیاط سے آن کرنا {#guarded-enable}

```typescript
import { enableFirebaseSync, isFirebaseAvailable } from 'strata-storage/firebase';

if (await isFirebaseAvailable()) {
  await enableFirebaseSync(storage, config);
} else {
  console.warn('Install the optional `firebase` dependency to enable cloud sync.');
}
```

## یہ بھی دیکھیں {#see-also}

- [Firebase گائیڈ](../guides/platforms/firebase.md)
- [سنک کی مثالیں](./cross-tab-sync.md)
- [انکرپشن گائیڈ](../guides/features/encryption.md)
