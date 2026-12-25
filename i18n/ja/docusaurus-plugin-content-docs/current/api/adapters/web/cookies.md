---
description: "Strata Storage の Cookie アダプターで、機密でない小さな値をブラウザーの Cookie に保存。Cookie が少量のデータに向く理由は、すべてのリクエストに付いて送られるからです。"
---

# Cookie アダプター

機密でない小さな値を、ブラウザーの Cookie に保存します。

:::info 共有のストレージ領域
このアダプターは、初期状態で Cookie 名に `strata_` の接頭辞を付けます。一覧に出し、消去するのは、Strata のストレージ用ラッパーで書かれた値だけです。[キーの所有](../../../configuration.md#key-ownership)をご覧ください。
:::

## セットアップ {#setup}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  adapters: { cookies: { secure: true, sameSite: 'lax' } },
});

await storage.set('language', 'en', {
  storage: 'cookies',
  ttl: 86_400_000,
});
const language = await storage.get<string>('language', { storage: 'cookies' });
```

`StrataConfig.adapters.cookies` は `secure` と `sameSite`（`'strict'`、`'lax'`、`'none'`）を受け取ります。これらはインスタンスの設定で、`set()` や `get()` に渡すオプションではありません。Cookie の大きさはブラウザーが制限します。このアダプターは Cookie 1 つあたり 4 KB の上限を報告します。

ドメインやパスを設定するには、`CookieAdapter` を直接作成して登録してください。

```typescript
import { Strata, CookieAdapter } from 'strata-storage';

const storage = new Strata({ defaultStorages: ['cookies'] });
storage.registerAdapter(new CookieAdapter('strata_', {
  domain: '.example.com',
  path: '/',
  secure: true,
  sameSite: 'lax',
}));
await storage.initialize();
```

JavaScript が書いた Cookie は `HttpOnly` にできないため、このアダプターでセッションの秘密情報を保存しないでください。サーバーに `HttpOnly` のセッション Cookie が必要なら、サーバー自身が `Set-Cookie` ヘッダーを送る必要があります。

## 関連項目 {#see-also}

- [ストレージアダプター](../README.md)
- [設定](../../../configuration.md)
- [ユーザー認証のサンプル](../../../examples/user-auth.md)
