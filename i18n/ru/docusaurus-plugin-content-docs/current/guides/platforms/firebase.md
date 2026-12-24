---
description: "Синхронизируйте Strata Storage между устройствами и пользователями через Cloud Firestore или Realtime Database: установка, FirebaseSyncConfig и ограничения."
---

# Руководство по синхронизации с Firebase

Синхронизируйте Strata Storage между устройствами и пользователями через **Firebase**: **Cloud Firestore** или **Realtime Database**. Firebase — **необязательная peer-зависимость**: он загружается динамически и только при вызове `enableFirebaseSync`, поэтому ничего не добавляет к бандлу, пока вы им не пользуетесь. У ядра пакета по-прежнему нет зависимостей во время выполнения.

## Установка {#installation}

```bash
# the package itself
yarn add strata-storage

# Firebase is an OPTIONAL peer dependency — install it only if you use this feature
yarn add firebase
```

Импортируйте функции Firebase из отдельной точки входа:

```typescript
import { enableFirebaseSync, isFirebaseAvailable } from 'strata-storage/firebase';
```

## Быстрый старт (Firestore) {#quick-start-firestore}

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

## Быстрый старт (Realtime Database) {#quick-start-realtime-database}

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

Можно включить **и то и другое** сразу (`firestore: true, realtimeDatabase: true`): каждый регистрирует свой адаптер (`firestore` / `realtime`).

## Конфигурация: `FirebaseSyncConfig` {#configuration--firebasesyncconfig}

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

`enableFirebaseSync` инициализирует приложение Firebase, если это ещё не сделано, а затем регистрирует запрошенные адаптеры в вашем экземпляре `Strata` через `registerAdapter`. Выбирайте их явно через `{ storage: 'firestore' }` или `{ storage: 'realtime' }` либо добавьте в порядок `defaultStorages`.

## Как ведут себя адаптеры {#how-the-adapters-behave}

| | `firestore` | `realtime` |
|---|---|---|
| Постоянство | ✅ удалённо | ✅ удалённо |
| Наблюдение (`subscribe`) | ✅ через `onSnapshot` | ✅ через `onValue` |
| Запросы | ✅ | ❌ |
| Структура хранения | по одному документу на ключ в `collectionName` | `strata-storage/<key>` |
| `size()` | возвращает `{ total: 0, count: 0 }` (не вычисляется) | грубая оценка |

Удалённые изменения приходят в колбэк `subscribe(...)` с `source: 'remote'`, поэтому их можно отличить от локальных записей.

## Проверка доступности {#checking-availability}

```typescript
import { isFirebaseAvailable } from 'strata-storage/firebase';

if (await isFirebaseAvailable()) {
  await enableFirebaseSync(storage, config);
}
```

`isFirebaseAvailable()` возвращает `true`, только когда необязательную зависимость `firebase` можно импортировать.

## Ограничения и рекомендации {#caveats--best-practices}

- **Strata не шифрует данные этих адаптеров при хранении** (`encrypted: false`). В Firebase данные лежат как есть. Если нужна конфиденциальность, добавьте [шифрование](../features/encryption.md) (шифруйте значения до отправки с устройства) и/или ограничивайте доступ через Firebase Security Rules.
- **Защитите проект Firebase** с помощью Auth и Security Rules: аутентификацией и правами доступа Strata не управляет.
- `firestore.size()` — заглушка (`{ total: 0, count: 0 }`); не рассчитывайте по ней квоту.
- Цены и квоты определяет Firebase, а не Strata; продумайте чтение и запись с учётом этого.

## Смотрите также {#see-also}

- [Примеры для Firebase](../../examples/firebase.md)
- [Синхронизация](../features/sync.md)
- [Руководство по шифрованию](../features/encryption.md)
