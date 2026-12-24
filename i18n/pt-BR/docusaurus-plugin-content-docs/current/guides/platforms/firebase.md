---
description: "Sincronize o Strata Storage entre dispositivos e usuários com Cloud Firestore ou Realtime Database: instalação, exemplos, FirebaseSyncConfig e cuidados."
---

# Guia de sincronização com Firebase

Sincronize o Strata Storage entre dispositivos e usuários com o **Firebase**: **Cloud Firestore** ou **Realtime Database**. O Firebase é uma **dependência peer opcional**: só é carregado, dinamicamente, quando você chama `enableFirebaseSync`; não acrescenta nada ao seu bundle se você não o usa. O pacote principal mantém a garantia de zero dependências de execução.

## Instalação {#installation}

```bash
# the package itself
yarn add strata-storage

# Firebase is an OPTIONAL peer dependency — install it only if you use this feature
yarn add firebase
```

Importe as funções do Firebase do ponto de entrada próprio:

```typescript
import { enableFirebaseSync, isFirebaseAvailable } from 'strata-storage/firebase';
```

## Início rápido (Firestore) {#quick-start-firestore}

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

## Início rápido (Realtime Database) {#quick-start-realtime-database}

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

Você pode ativar **os dois** ao mesmo tempo (`firestore: true, realtimeDatabase: true`); cada um registra o próprio adaptador (`firestore` / `realtime`).

## Configuração: `FirebaseSyncConfig` {#configuration--firebasesyncconfig}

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

`enableFirebaseSync` inicializa o app Firebase se ele ainda não estiver inicializado e depois registra o(s) adaptador(es) pedido(s) na sua instância `Strata` por `registerAdapter`. Use-os explicitamente com `{ storage: 'firestore' }` ou `{ storage: 'realtime' }`, ou adicione-os à ordem `defaultStorages`.

## Como os adaptadores se comportam {#how-the-adapters-behave}

| | `firestore` | `realtime` |
|---|---|---|
| Persistência | ✅ remoto | ✅ remoto |
| Observável (`subscribe`) | ✅ por `onSnapshot` | ✅ por `onValue` |
| Consultável | ✅ | ❌ |
| Organização dos dados | um documento por chave em `collectionName` | `strata-storage/<key>` |
| `size()` | retorna `{ total: 0, count: 0 }` (não calculado) | estimativa aproximada |

As mudanças remotas chegam pelo callback de `subscribe(...)` com `source: 'remote'`; assim você as distingue das gravações locais.

## Verificar a disponibilidade {#checking-availability}

```typescript
import { isFirebaseAvailable } from 'strata-storage/firebase';

if (await isFirebaseAvailable()) {
  await enableFirebaseSync(storage, config);
}
```

`isFirebaseAvailable()` só resolve para `true` quando a dependência opcional `firebase` pode ser importada.

## Cuidados e boas práticas {#caveats--best-practices}

- **O Strata não criptografa em repouso o que estes adaptadores guardam** (`encrypted: false`). Os dados ficam no Firebase como estão. Se você precisa de confidencialidade, combine com o [recurso de criptografia](../features/encryption.md) (criptografe os valores antes que saiam do dispositivo) e use as Security Rules do Firebase para controlar o acesso.
- **Proteja o seu projeto Firebase** com Auth + Security Rules; o Strata não cuida da autenticação nem da autorização.
- `firestore.size()` retorna um valor fixo (`{ total: 0, count: 0 }`); não conte com ele para calcular cotas.
- Preços e cotas são definidos pelo Firebase, não pelo Strata; planeje suas leituras e gravações de acordo.

## Veja também {#see-also}

- [Exemplos com Firebase](../../examples/firebase.md)
- [Sincronização](../features/sync.md)
- [Guia de criptografia](../features/encryption.md)
