---
description: "Cloud Firestore または Realtime Database で、端末やユーザーをまたいで Strata Storage を同期する：インストール、クイックスタート、FirebaseSyncConfig、動作と注意点。"
---

# Firebase 同期のガイド

**Firebase**（**Cloud Firestore** または **Realtime Database**）で、端末やユーザーをまたいで Strata Storage を同期します。Firebase は**任意のピア依存**です。`enableFirebaseSync` を呼んだときにだけ動的に読み込まれるので、使わなければバンドルには何も加わりません。コアのパッケージが実行時の依存を持たないことも変わりません。

## インストール {#installation}

```bash
# the package itself
yarn add strata-storage

# Firebase is an OPTIONAL peer dependency — install it only if you use this feature
yarn add firebase
```

Firebase の補助関数は、専用の入り口からインポートします。

```typescript
import { enableFirebaseSync, isFirebaseAvailable } from 'strata-storage/firebase';
```

## クイックスタート（Firestore） {#quick-start-firestore}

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

## クイックスタート（Realtime Database） {#quick-start-realtime-database}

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

**両方**を同時にオンにすることもできます（`firestore: true, realtimeDatabase: true`）。それぞれが自分のアダプター（`firestore` / `realtime`）を登録します。

## 設定：`FirebaseSyncConfig` {#configuration--firebasesyncconfig}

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

`enableFirebaseSync` は、Firebase アプリがまだ初期化されていなければ初期化し、求められたアダプターを `registerAdapter` で `Strata` のインスタンスに登録します。`{ storage: 'firestore' }` や `{ storage: 'realtime' }` で明示して指定するか、`defaultStorages` の順番に加えてください。

## アダプターの動作 {#how-the-adapters-behave}

| | `firestore` | `realtime` |
|---|---|---|
| 永続性 | ✅ リモート | ✅ リモート |
| 変更の監視（`subscribe`） | ✅ `onSnapshot` を使用 | ✅ `onValue` を使用 |
| クエリ | ✅ | ❌ |
| 保存の構造 | `collectionName` の中で、キーごとに 1 つのドキュメント | `strata-storage/<key>` |
| `size()` | `{ total: 0, count: 0 }` を返す（計算しない） | おおよその推定 |

リモートの変更は、`subscribe(...)` のコールバックに `source: 'remote'` として届くので、ローカルの書き込みと区別できます。

## 使えるかどうかを確かめる {#checking-availability}

```typescript
import { isFirebaseAvailable } from 'strata-storage/firebase';

if (await isFirebaseAvailable()) {
  await enableFirebaseSync(storage, config);
}
```

`isFirebaseAvailable()` が `true` に解決されるのは、任意の依存である `firebase` をインポートできるときだけです。

## 注意点とよい使い方 {#caveats--best-practices}

- **これらのアダプターに保存したデータを、Strata は暗号化しません**（`encrypted: false`）。データはそのまま Firebase に保存されます。機密性が必要なら、[暗号化機能](../features/encryption.md)と組み合わせる（端末の外に出る前に値を暗号化する）か、Firebase のセキュリティルールでアクセスを制御するか、その両方を行ってください。
- **Firebase プロジェクトを守る**には、Auth とセキュリティルールを使ってください。Strata は認証も認可も管理しません。
- `firestore.size()` は仮の値（`{ total: 0, count: 0 }`）を返すだけです。容量の枠の計算には使わないでください。
- 料金と割り当てを決めるのは Strata ではなく Firebase です。それに合わせて読み書きの仕方を設計してください。

## 関連項目 {#see-also}

- [Firebase のサンプル](../../examples/firebase.md)
- [同期の機能](../features/sync.md)
- [暗号化ガイド](../features/encryption.md)
