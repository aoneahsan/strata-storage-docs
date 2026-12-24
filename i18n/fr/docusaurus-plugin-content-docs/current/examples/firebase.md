---
description: "Strata Storage avec Firebase : un profil multi-appareils dans Firestore, un compteur partagé dans Realtime Database, et le chiffrement avant l’envoi."
---

# Exemples de synchronisation Firebase

Des exemples prêts à copier pour synchroniser Strata Storage par **Firebase** (Cloud Firestore ou Realtime Database). Voir le [guide Firebase](../guides/platforms/firebase.md) pour la référence complète de la configuration.

Installez la dépendance peer facultative avec `yarn add firebase`.

## Firestore : un profil sur plusieurs appareils {#firestore-cross-device-profile}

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

## Realtime Database : un compteur partagé {#realtime-database-shared-counter}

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

## Chiffrer avant de quitter l’appareil {#encrypt-before-it-leaves-the-device}

Les adaptateurs Firebase stockent les valeurs telles quelles, sauf si le chiffrement est activé sur l’instance Strata. Configurez le chiffrement avant la première écriture, puis passez un mot de passe à chaque opération chiffrée :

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

## Activation protégée {#guarded-enable}

```typescript
import { enableFirebaseSync, isFirebaseAvailable } from 'strata-storage/firebase';

if (await isFirebaseAvailable()) {
  await enableFirebaseSync(storage, config);
} else {
  console.warn('Install the optional `firebase` dependency to enable cloud sync.');
}
```

## Voir aussi {#see-also}

- [Guide Firebase](../guides/platforms/firebase.md)
- [Exemples de synchronisation](./cross-tab-sync.md)
- [Guide du chiffrement](../guides/features/encryption.md)
