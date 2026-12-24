---
description: "Strata Storage con Firebase: un perfil en varios dispositivos con Firestore, un contador en Realtime Database, cifrado antes de subir y activación protegida."
---

# Ejemplos de sincronización con Firebase

Ejemplos listos para copiar que sincronizan Strata Storage mediante **Firebase** (Cloud Firestore o Realtime Database). Consulta la [guía de Firebase](../guides/platforms/firebase.md) para ver la referencia de configuración completa.

Instala la dependencia peer opcional con `yarn add firebase`.

## Firestore: un perfil en varios dispositivos {#firestore-cross-device-profile}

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

## Realtime Database: un contador compartido {#realtime-database-shared-counter}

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

## Cifrar antes de que salga del dispositivo {#encrypt-before-it-leaves-the-device}

Los adaptadores de Firebase guardan los valores tal cual, salvo que el cifrado esté activado en la instancia de Strata. Configura el cifrado antes de la primera escritura y luego pasa una contraseña en cada operación cifrada:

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

## Activación protegida {#guarded-enable}

```typescript
import { enableFirebaseSync, isFirebaseAvailable } from 'strata-storage/firebase';

if (await isFirebaseAvailable()) {
  await enableFirebaseSync(storage, config);
} else {
  console.warn('Install the optional `firebase` dependency to enable cloud sync.');
}
```

## Ver también {#see-also}

- [Guía de Firebase](../guides/platforms/firebase.md)
- [Ejemplos de sincronización](./cross-tab-sync.md)
- [Guía de cifrado](../guides/features/encryption.md)
