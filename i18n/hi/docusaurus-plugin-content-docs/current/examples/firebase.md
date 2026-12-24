---
description: "Firebase के साथ Strata Storage: Firestore में कई डिवाइस पर दिखने वाली प्रोफ़ाइल, Realtime Database में साझा काउंटर, भेजने से पहले एन्क्रिप्शन, और सुरक्षित ढंग से चालू करना।"
---

# Firebase सिंक के उदाहरण

**Firebase** (Cloud Firestore या Realtime Database) के ज़रिए Strata Storage को सिंक करने के ऐसे उदाहरण जिन्हें कॉपी करके इस्तेमाल किया जा सके। कॉन्फ़िगरेशन का पूरा रेफ़रेंस [Firebase गाइड](../guides/platforms/firebase.md) में है।

वैकल्पिक peer dependency `yarn add firebase` से इंस्टॉल करें।

## Firestore: कई डिवाइस पर एक प्रोफ़ाइल {#firestore-cross-device-profile}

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

## Realtime Database: साझा काउंटर {#realtime-database-shared-counter}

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

## डिवाइस से निकलने से पहले एन्क्रिप्ट करें {#encrypt-before-it-leaves-the-device}

Strata इंस्टेंस पर एन्क्रिप्शन चालू न हो, तो Firebase अडैप्टर वैल्यू जैसी है वैसी ही रखते हैं। पहली लिखाई से पहले एन्क्रिप्शन कॉन्फ़िगर करें, फिर एन्क्रिप्शन वाले हर काम पर पासवर्ड दें:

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

## जाँच के बाद चालू करना {#guarded-enable}

```typescript
import { enableFirebaseSync, isFirebaseAvailable } from 'strata-storage/firebase';

if (await isFirebaseAvailable()) {
  await enableFirebaseSync(storage, config);
} else {
  console.warn('Install the optional `firebase` dependency to enable cloud sync.');
}
```

## यह भी देखें {#see-also}

- [Firebase गाइड](../guides/platforms/firebase.md)
- [सिंक के उदाहरण](./cross-tab-sync.md)
- [एन्क्रिप्शन गाइड](../guides/features/encryption.md)
