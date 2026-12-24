---
description: "Sincroniza Strata Storage entre dispositivos con Cloud Firestore o Realtime Database: instalación, inicio rápido, FirebaseSyncConfig y advertencias."
---

# Guía de sincronización con Firebase

Sincroniza Strata Storage entre dispositivos y usuarios con **Firebase**, ya sea **Cloud Firestore** o **Realtime Database**. Firebase es una **dependencia peer opcional**: se carga de forma dinámica solo cuando llamas a `enableFirebaseSync`, así que no agrega nada a tu bundle si no la usas. El paquete principal sigue sin dependencias de ejecución.

## Instalación {#installation}

```bash
# the package itself
yarn add strata-storage

# Firebase is an OPTIONAL peer dependency — install it only if you use this feature
yarn add firebase
```

Importa las utilidades de Firebase desde su propia entrada:

```typescript
import { enableFirebaseSync, isFirebaseAvailable } from 'strata-storage/firebase';
```

## Inicio rápido (Firestore) {#quick-start-firestore}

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

## Inicio rápido (Realtime Database) {#quick-start-realtime-database}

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

Puedes activar **ambos** a la vez (`firestore: true, realtimeDatabase: true`); cada uno registra su propio adaptador (`firestore` / `realtime`).

## Configuración: `FirebaseSyncConfig` {#configuration--firebasesyncconfig}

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

`enableFirebaseSync` inicializa la app de Firebase si todavía no lo está y luego registra los adaptadores pedidos en tu instancia de `Strata` con `registerAdapter`. Apunta a ellos de forma explícita con `{ storage: 'firestore' }` o `{ storage: 'realtime' }`, o agrégalos al orden de tu `defaultStorages`.

## Cómo se comportan los adaptadores {#how-the-adapters-behave}

| | `firestore` | `realtime` |
|---|---|---|
| Persistencia | ✅ remota | ✅ remota |
| Observable (`subscribe`) | ✅ mediante `onSnapshot` | ✅ mediante `onValue` |
| Consultable | ✅ | ❌ |
| Organización de los datos | un documento por clave en `collectionName` | `strata-storage/<key>` |
| `size()` | devuelve `{ total: 0, count: 0 }` (no se calcula) | estimación aproximada |

Los cambios remotos llegan a tu callback de `subscribe(...)` con `source: 'remote'`, así que puedes distinguirlos de las escrituras locales.

## Comprobar la disponibilidad {#checking-availability}

```typescript
import { isFirebaseAvailable } from 'strata-storage/firebase';

if (await isFirebaseAvailable()) {
  await enableFirebaseSync(storage, config);
}
```

`isFirebaseAvailable()` se resuelve en `true` solo cuando se puede importar la dependencia opcional `firebase`.

## Advertencias y buenas prácticas {#caveats--best-practices}

- **Strata no cifra en reposo lo que guardan estos adaptadores** (`encrypted: false`). Los datos se guardan en Firebase tal cual. Si necesitas confidencialidad, combínalo con la [función de cifrado](../features/encryption.md) (cifra los valores antes de que salgan del dispositivo), usa las reglas de seguridad de Firebase para controlar el acceso, o ambas cosas.
- **Protege tu proyecto de Firebase** con Auth y reglas de seguridad: Strata no gestiona la autenticación ni la autorización.
- `firestore.size()` no calcula nada (`{ total: 0, count: 0 }`); no lo uses para calcular cuotas.
- Los precios y las cuotas los fija Firebase, no Strata: diseña tus lecturas y escrituras teniéndolo en cuenta.

## Ver también {#see-also}

- [Ejemplos de Firebase](../../examples/firebase.md)
- [Función de sincronización](../features/sync.md)
- [Guía de cifrado](../features/encryption.md)
