---
description: "Web Crypto で Strata Storage の値を暗号化する：インスタンスで暗号化をオンにし、パスワードを呼び出しごと、またはインスタンスに渡し、必要なものだけを暗号化する。"
---

# 暗号化のサンプル

Strata は、値の暗号化に Web Crypto を使います。暗号化をオンにしてインスタンスを作り、操作ごと、またはインスタンスにパスワードを渡してください。ただの `defineStorage()` で作ったインスタンスでは、後の `set()` に `encrypt: true` を渡しても、暗号化マネージャーは初期化されません。

## 基本の暗号化 {#basic-encryption}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ encryption: { enabled: true } });
const password = await askUserForPassword();

await storage.set('private-draft', { text: 'A draft' }, {
  encryptionPassword: password,
});
const draft = await storage.get<{ text: string }>('private-draft', {
  encryptionPassword: password,
});
```

値を復号するには、同じパスワードがもう一度必要です。コードに直接書いたり、暗号化したデータのそばに保存したりしないでください。

## 全体の暗号化 {#global-encryption}

```typescript
const storage = defineStorage({
  encryption: { enabled: true, password },
});

await storage.set('private-draft', { text: 'A draft' });
const draft = await storage.get('private-draft');
```

設定したパスワードは、そのインスタンスの暗号化の操作に使われます。呼び出す側のアプリで守ってください。

## 選んで暗号化する {#selective-encryption}

```typescript
const storage = defineStorage({ encryption: { enabled: true } });

await storage.set('theme', 'dark', { encrypt: false });
await storage.set('private-draft', draft, {
  encrypt: true,
  encryptionPassword: password,
});

const savedTheme = await storage.get('theme');
const savedDraft = await storage.get('private-draft', {
  encryptionPassword: password,
});
```

全体で暗号化をオンにしたときは、意図して平文にする書き込みのそれぞれに `encrypt: false` を付けます。

## パスワードの管理 {#password-management}

ロックの解除は、アプリ側の手順として用意します。確認用の値がないことを、解除の成功として扱わないでください。たとえば、ユーザーが最初にパスワードを決めた後に目印の値を作り、以後の解除ではその目印を必須にします。

```typescript
const storage = defineStorage({ encryption: { enabled: true } });

async function createPassword(password: string): Promise<void> {
  await storage.set('_verification', 'ready', { encryptionPassword: password });
}

async function unlock(password: string): Promise<boolean> {
  try {
    return await storage.get<string>('_verification', {
      encryptionPassword: password,
    }) === 'ready';
  } catch {
    return false;
  }
}
```

これは、渡されたパスワードで目印を復号できるかを確かめるものです。ローカルで動くサンプルで、アカウントの認証システムではありません。

## 鍵の導出 {#key-derivation}

Strata は、渡されたパスワードから PBKDF2 で暗号鍵を導出します。`encryption` の設定は `iterations`、`saltLength`、`keyLength`、`algorithm` を受け付けます。暗号化する書き込みごとに新しいソルトを作るので、アプリの側でパスワードをハッシュ化する必要はありません。

```typescript
const storage = defineStorage({
  encryption: {
    enabled: true,
    iterations: 600_000,
    saltLength: 16,
    keyLength: 256,
    algorithm: 'AES-GCM',
  },
});
```

## ファイルを暗号化して保存する {#encrypted-file-storage}

`File` は、ブラウザーのオブジェクトのままでは保存されません。書き込む前にバイト列をシリアライズできる値に変換し、選んだアダプターの容量の枠に収まる大きさにしてください。

```typescript
const bytes = new Uint8Array(await file.arrayBuffer());
await storage.set(`file:${file.name}`, Array.from(bytes), {
  storage: 'indexedDB',
  encrypt: true,
  encryptionPassword: password,
});
```

## フォームのデータを守る {#secure-form-data}

```typescript
async function saveDraft(formId: string, value: unknown, password: string) {
  await storage.set(`form:${formId}`, value, {
    encrypt: true,
    encryptionPassword: password,
    ttl: 3_600_000,
  });
}
```

後で読めるようにパスワードを用意しておき、ユーザーが下書きを破棄したら削除してください。

## 関連項目 {#see-also}

- [暗号化ガイド](../guides/features/encryption.md)
- [暗号化 API](../api/features/encryption.md)
