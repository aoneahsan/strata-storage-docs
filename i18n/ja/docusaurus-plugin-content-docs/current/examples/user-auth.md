---
description: "セッションの認証情報と認可はサーバーが受け持ち、ログインの UI の状態だけを Strata Storage に置く：基本の流れ、セッションの状態、よい使い方。"
---

# ユーザー認証のサンプル

Strata Storage が保持するのは、クライアント側のキーと値のデータです。ユーザーの認証、セッションの発行、サーバーでの認可は行いません。それらはアプリの側で行う必要があります。ブラウザーのアプリでは、セッションの認証情報をサーバーが発行する `HttpOnly` の Cookie に置いてください。この Cookie は、JavaScript からも Strata の Cookie アダプターからも作れません。

## 基本の認証の流れ {#basic-authentication-flow}

次のエンドポイントは、サンプルのアプリ側のもので、Strata Storage のものではありません。サーバーは認証情報を検証し、セッションの Cookie を設定または消去し、秘密を含まないアカウントのデータだけをブラウザーに返します。

```typescript
import { defineStorage } from 'strata-storage';

const uiStorage = defineStorage({
  namespace: 'account-ui',
  defaultStorages: ['sessionStorage', 'memory'],
});

async function signIn(email: string, password: string) {
  const response = await fetch('/api/session', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!response.ok) throw new Error('Sign-in failed');

  const account = await response.json();
  await uiStorage.set('lastAccountView', account.defaultView, {
    storage: 'sessionStorage',
  });
  return account;
}

async function signOut() {
  const response = await fetch('/api/session', {
    method: 'DELETE',
    credentials: 'include',
  });
  if (!response.ok) throw new Error('Sign-out failed');
  await uiStorage.clear({ storage: 'sessionStorage' });
}
```

UI の設定は使いやすさのための値で、ログインしている証明ではありません。起動時にサーバーのセッションを読み、保護するサーバーの経路のすべてでアクセスを確認してください。

## セッションの状態 {#session-state}

```typescript
async function loadAccount() {
  const response = await fetch('/api/session', {
    credentials: 'include',
  });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error('Could not load the session');
  return response.json();
}
```

ローカルの認証情報を Capacitor のネイティブの保存先に置くなら、先にネイティブのアダプターを登録し、`secure` の読み取り経路を端末で確かめてください。`secure` アダプターはサーバーの認証システムではなく、`StorageOptions` に生体認証を必須にする項目はありません。

## セキュリティのよい使い方 {#security-best-practices}

- ログイン、ログアウト、ロール、アカウントの削除は、サーバーが決めるようにする。
- 暗号化できるからというだけで、アクセストークンやリフレッシュトークンを `localStorage`、`sessionStorage`、JavaScript で書いた Cookie に保存しない。
- Strata の値をサーバーに送るときは、信用できない入力として扱う。
- サーバーがログアウトを確認した後、アカウントの一時的な UI のデータを消去する。
- 期限切れと復旧は、アプリの実際のセッション API で試す。

## 関連項目 {#see-also}

- [セッションの状態のパターン](../guides/patterns/sessions.md)
- [secure アダプター](../api/adapters/capacitor/secure.md)
- [暗号化ガイド](../guides/features/encryption.md)
