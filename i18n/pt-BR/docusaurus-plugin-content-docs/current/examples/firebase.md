---
description: "Strata Storage com Firebase: um perfil entre dispositivos no Firestore, um contador no Realtime Database, criptografia antes do envio e ativação segura."
---

# Exemplos de sincronização com Firebase

Exemplos prontos para copiar que sincronizam o Strata Storage pelo **Firebase** (Cloud Firestore ou Realtime Database). Veja no [guia do Firebase](../guides/platforms/firebase.md) a referência completa da configuração.

Instale a dependência peer opcional com `yarn add firebase`.

## Firestore: perfil entre dispositivos {#firestore-cross-device-profile}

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

## Realtime Database: contador compartilhado {#realtime-database-shared-counter}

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

## Criptografar antes de sair do dispositivo {#encrypt-before-it-leaves-the-device}

Os adaptadores Firebase guardam os valores como estão, a menos que a criptografia esteja ativada na instância Strata. Configure a criptografia antes da primeira gravação e passe uma senha em cada operação criptografada:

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

## Ativação protegida {#guarded-enable}

```typescript
import { enableFirebaseSync, isFirebaseAvailable } from 'strata-storage/firebase';

if (await isFirebaseAvailable()) {
  await enableFirebaseSync(storage, config);
} else {
  console.warn('Install the optional `firebase` dependency to enable cloud sync.');
}
```

## Veja também {#see-also}

- [Guia do Firebase](../guides/platforms/firebase.md)
- [Exemplos de sincronização](./cross-tab-sync.md)
- [Guia de criptografia](../guides/features/encryption.md)
