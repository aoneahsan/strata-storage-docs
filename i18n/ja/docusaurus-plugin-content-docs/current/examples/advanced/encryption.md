---
description: "Strata Storage の暗号化のサンプル：インスタンスで AES-GCM をオンにし、必要なキーだけを暗号化し、実行時にパスワードを扱う方法と、よい使い方。"
---

# 高度な暗号化のサンプル

Strata の暗号化マネージャーが動くのは、インスタンスに `encryption.enabled: true` があるときだけです。その設定のないインスタンスで `encrypt: true` を指定しても、暗号化はオンになりません。ここのサンプルは、非同期の API と、呼び出すアプリが渡すパスワードを使います。

## 基本の暗号化 {#basic-encryption}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ encryption: { enabled: true } });
const password = await askUserForPassword();

await storage.set('private-draft', { text: 'First draft' }, {
  encryptionPassword: password,
});
const draft = await storage.get<{ text: string }>('private-draft', {
  encryptionPassword: password,
});
```

本物のパスワードをソースコードに書いたり、暗号文のそばに保存したりしないでください。

## 設定オプション {#configuration-options}

```typescript
const storage = defineStorage({
  encryption: {
    enabled: true,
    algorithm: 'AES-GCM',
    keyLength: 256,
    iterations: 600_000,
    saltLength: 16,
  },
});
```

パッケージは、暗号化した書き込みごとに新しいソルトと IV を作ります。`keySize` や `salt` の直接指定は設定オプションにありません。後で読むために同じパスワードを使ってください。復号に必要なソルトと反復回数は、各レコードに入っています。

## プラットフォームごとの暗号化 {#platform-specific-encryption}

Web Crypto の暗号化は、設定した Strata のインスタンスを通して動きます。Capacitor アプリでは、登録したうえでネイティブの `secure` アダプターを使うこともできます。

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage();
await registerCapacitorAdapters(storage);
await storage.set('session_token', token, { storage: 'secure' });
```

ネイティブの動作は、iOS と Android の実機で検証する必要があります。この API は、生体認証の画面や、呼び出しごとのキーチェーンのアクセス条件を提供しません。

## 選んで暗号化する {#selective-encryption}

```typescript
const storage = defineStorage({ encryption: { enabled: true } });

await storage.set('theme', 'dark', { encrypt: false });
await storage.set('private-draft', draft, {
  encrypt: true,
  encryptionPassword: password,
});
```

設定したインスタンスは、既定ですべての書き込みを暗号化します。意図して平文にする値には `encrypt: false` が必要です。

## 鍵の管理 {#key-management}

暗号化した値を読むには、もう一度パスワードを渡す必要があります。アプリがパスワードを失うと、Strata はその値を復号できません。パスワードの回復はアカウントやユーザー側の流れに任せてください。パッケージに、鍵を預かるサービスはありません。

```typescript
try {
  const draft = await storage.get('private-draft', {
    encryptionPassword: password,
  });
  // Use draft only after the read succeeds.
} catch {
  // Show a local recovery path without logging the password or value.
}
```

## 実践的な例 {#real-world-examples}

非公開の下書きには、十分な空きのある保存先と、適切な期限を選んでください。

```typescript
await storage.set('draft:123', draft, {
  storage: 'indexedDB',
  encrypt: true,
  encryptionPassword: password,
  ttl: 86_400_000,
});
```

ローカルの暗号化があるからといって、カード番号やサーバーの認証の秘密の値を保存しないでください。そうした処理は、それを受け持つサービスに任せます。

## ベストプラクティス {#best-practices}

- 最初に暗号化して書き込む前に、インスタンスで暗号化をオンにする。
- 非同期の API を使う。同期の読み書きでは暗号化も復号もできません。
- パスワードはパッケージの外で渡し、守る。
- 対象のすべてのプラットフォームで、書き込みと読み取りの往復を確かめる。
- 端末に置く認証情報には、ネイティブの経路を試してから、ネイティブの `secure` アダプターを使う。

## 関連項目 {#see-also}

- [暗号化ガイド](../../guides/features/encryption.md)
- [暗号化 API](../../api/features/encryption.md)
- [基本の暗号化のサンプル](../encryption.md)
