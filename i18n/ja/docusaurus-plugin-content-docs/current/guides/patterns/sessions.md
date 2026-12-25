---
title: "セッションの状態のパターン"
topics: [session, ttl, web]
description: "クライアント側のセッションの状態を、タブごと、または再読み込みをまたいで Strata Storage に置き、ログアウト時に片付け、認証と認可はサーバーに任せる。"
---

# セッションの状態のパターン

Strata Storage は、ブラウザーのタブの中や、再読み込みをまたいで、**クライアント側の状態**を保持できます。サーバーの認証セッションの作成、検証、取り消し、同期は行いません。認証と認可はサーバーに置いてください。ブラウザーのセッションの認証情報が必要なら、サーバーで `HttpOnly` の Cookie を発行します。

## タブの中だけの状態 {#tab-scoped-state}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  namespace: 'checkout-draft',
  defaultStorages: ['sessionStorage', 'memory'],
});

await storage.set('step', 2, {
  storage: 'sessionStorage',
  ttl: 1_800_000,
});
const step = await storage.get<number>('step', {
  storage: 'sessionStorage',
});
```

`sessionStorage` は、同じタブなら再読み込みの後も残りますが、そのタブの中に限られます。タブを閉じた後も状態を残したいなら、`localStorage` か `indexedDB` を明示して選び、保存期間が長くなることを考えに入れてください。

## ログアウト時の片付け {#sign-out-cleanup}

```typescript
const keys = await storage.keys(/^draft:/, { storage: 'sessionStorage' });
for (const key of keys) {
  await storage.remove(key, { storage: 'sessionStorage' });
}
```

サーバーが認証セッションを終えた後、ログアウトの処理でアプリの状態を消去します。一致する項目がすべてこのインスタンスのものなら、`clear({ storage: 'sessionStorage', prefix: 'draft:' })` も使えます。

## ネイティブの状態 {#native-state}

Capacitor アプリでは、`registerCapacitorAdapters(storage)` を呼んだ後、取り扱いに注意が要るローカルの値に `secure` を選べます。公開の `StorageOptions` に、生体認証の画面や Keychain のアクセス条件のオプションはありません。対応している範囲は、[iOS](../platforms/ios.md) と [Android](../platforms/android.md) のガイドで説明しています。ネイティブの保存先に値が残ることは、実機で確かめてください。

## 関連項目 {#see-also}

- [TTL ガイド](../features/ttl.md)
- [同期のガイド](../features/sync.md)
- [ユーザー認証のサンプル](../../examples/user-auth.md)
- [ローカルのショッピングカート](../../examples/shopping-cart.md)
