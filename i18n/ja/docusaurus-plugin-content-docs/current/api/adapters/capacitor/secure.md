---
description: "Strata Storage の secure アダプターで、機密の値を iOS Keychain または Android Keystore の暗号化で保存：セットアップ、設定、制限。"
---

# Secure Storage アダプター

Capacitor アプリで、Strata Storage のネイティブの secure アダプターを使って機密の値を保存します。

## セットアップ {#setup}

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage();
await registerCapacitorAdapters(storage);

await storage.set('session_token', token, {
  storage: 'secure',
  ttl: 3_600_000,
});
const savedToken = await storage.get<string>('session_token', { storage: 'secure' });
await storage.remove('session_token', { storage: 'secure' });
```

最初のネイティブ操作の前に `registerCapacitorAdapters` を呼び出してください。ブラウザーで動いているときは、ネイティブアダプターを登録しません。

## 設定と制限 {#configuration-and-limits}

`StrataConfig.adapters.secure` は真偽値を受け取ります。操作ごとの `StorageOptions` は、`storage`、`ttl`、`encrypt` など、Strata に共通のオプションに対応します。Keychain のアクセス条件、生体認証の要求、認証の画面は用意して**いません**。生体認証による確認の流れを、このアダプターに頼らないでください。

保存した値は認証情報として扱ってください。キーの範囲をアプリに限り、適切なら短い TTL を使い、ログアウト時に削除します。ネイティブの動作と永続性には、iOS と Android の実機での検証が必要です。[実機での検証ガイド](../../../guides/platforms/device-verification.md)をご覧ください。

## 関連項目 {#see-also}

- [Capacitor プラットフォームガイド](../../../guides/platforms/capacitor.md)
- [暗号化ガイド](../../../guides/features/encryption.md)
