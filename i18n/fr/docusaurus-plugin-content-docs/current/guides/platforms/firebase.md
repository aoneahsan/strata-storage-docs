---
description: "Synchronisez Strata Storage entre appareils avec Cloud Firestore ou Realtime Database : installation, démarrage, FirebaseSyncConfig, comportement, limites."
---

# Guide de la synchronisation Firebase

Synchronisez Strata Storage entre appareils et utilisateurs avec **Firebase** : **Cloud Firestore** ou **Realtime Database**. Firebase est une **dépendance peer facultative** : il n’est chargé, dynamiquement, que quand vous appelez `enableFirebaseSync`, et n’ajoute donc rien à votre bundle si vous ne l’utilisez pas. Le paquet principal garde sa garantie de zéro dépendance d’exécution.

## Installation {#installation}

```bash
# the package itself
yarn add strata-storage

# Firebase is an OPTIONAL peer dependency — install it only if you use this feature
yarn add firebase
```

Importez les fonctions Firebase depuis leur point d’entrée dédié :

```typescript
import { enableFirebaseSync, isFirebaseAvailable } from 'strata-storage/firebase';
```

## Démarrage rapide (Firestore) {#quick-start-firestore}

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

## Démarrage rapide (Realtime Database) {#quick-start-realtime-database}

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

Vous pouvez activer **les deux** à la fois (`firestore: true, realtimeDatabase: true`) ; chacun enregistre son propre adaptateur (`firestore` / `realtime`).

## Configuration : `FirebaseSyncConfig` {#configuration--firebasesyncconfig}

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

`enableFirebaseSync` initialise l’application Firebase si elle ne l’est pas déjà, puis enregistre les adaptateurs demandés sur votre instance `Strata` avec `registerAdapter`. Visez-les explicitement avec `{ storage: 'firestore' }` ou `{ storage: 'realtime' }`, ou ajoutez-les à l’ordre de `defaultStorages`.

## Le comportement des adaptateurs {#how-the-adapters-behave}

| | `firestore` | `realtime` |
|---|---|---|
| Persistance | ✅ distant | ✅ distant |
| Observable (`subscribe`) | ✅ par `onSnapshot` | ✅ par `onValue` |
| Interrogeable | ✅ | ❌ |
| Organisation du stockage | un document par clé dans `collectionName` | `strata-storage/<key>` |
| `size()` | renvoie `{ total: 0, count: 0 }` (non calculé) | estimation grossière |

Les changements distants arrivent dans votre fonction `subscribe(...)` avec `source: 'remote'`, ce qui permet de les distinguer des écritures locales.

## Vérifier la disponibilité {#checking-availability}

```typescript
import { isFirebaseAvailable } from 'strata-storage/firebase';

if (await isFirebaseAvailable()) {
  await enableFirebaseSync(storage, config);
}
```

`isFirebaseAvailable()` donne `true` seulement si la dépendance facultative `firebase` peut être importée.

## Mises en garde et bonnes pratiques {#caveats--best-practices}

- **Strata ne chiffre pas au repos les données de ces adaptateurs** (`encrypted: false`). Elles sont stockées telles quelles dans Firebase. S’il vous faut de la confidentialité, combinez avec le [chiffrement](../features/encryption.md) (chiffrez les valeurs avant qu’elles quittent l’appareil) et/ou appuyez-vous sur les règles de sécurité Firebase pour le contrôle d’accès.
- **Protégez votre projet Firebase** avec Auth + les règles de sécurité : Strata ne gère ni l’authentification ni les autorisations.
- `firestore.size()` est une réponse vide (`{ total: 0, count: 0 }`) ; ne l’utilisez pas pour calculer un quota.
- Les prix et quotas dépendent de Firebase, pas de Strata : concevez vos lectures et écritures en conséquence.

## Voir aussi {#see-also}

- [Exemples Firebase](../../examples/firebase.md)
- [Synchronisation](../features/sync.md)
- [Guide du chiffrement](../features/encryption.md)
