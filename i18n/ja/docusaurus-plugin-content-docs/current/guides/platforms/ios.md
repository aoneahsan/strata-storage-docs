---
title: "iOS プラットフォームのガイド"
topics: [ios, capacitor]
description: "iOS での Strata Storage：Capacitor プラグインのインストールと準備、UserDefaults、Keychain、SQLite、ファイルの選び方、実機での読み取りの確認。"
---

# iOS プラットフォームのガイド

Strata Storage の Capacitor プラグインは、iOS で `preferences`（UserDefaults）、`secure`（Keychain）、`sqlite`、`filesystem` のアダプターを提供します。

Strata Storage 5.x は Capacitor 9 と iOS 16 以降に対応しています。

## インストール {#installation}

```bash
yarn add strata-storage
yarn cap sync ios
```

## ネイティブの準備 {#native-setup}

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: ['sqlite', 'preferences', 'memory'],
});
await registerCapacitorAdapters(storage);

await storage.set('theme', 'dark', { storage: 'preferences' });
await storage.set('draft:1', { title: 'First draft' }, { storage: 'sqlite' });
await storage.set('session_token', token, {
  storage: 'secure',
  ttl: 3_600_000,
});
```

この補助関数がネイティブのアダプターを登録するのは、Capacitor アプリの中だけです。準備の済んだ `storage` のインスタンスを、アプリ全体で使ってください。

## 保存先の選び方 {#storage-choices}

| アダプター | 用途 | 制限 |
|---|---|---|
| `preferences` | アプリの小さな設定 | 暗号化されません。`StrataConfig` に iCloud 同期のオプションはありません |
| `secure` | 取り扱いに注意が要るキーと値のデータ | `StorageOptions` に、生体認証の画面や Keychain のアクセス条件のオプションはありません |
| `sqlite` | 構造化した、より大きなキーと値のデータ | 最上位の `Strata` に、アトミックな `transaction()` API はありません |
| `filesystem` | ファイルに置く JSON の値 | ディレクトリはネイティブのアダプターが固定 |

Capacitor プラグインの定義には、より低い階層の Keychain と UserDefaults のメソッドが含まれています。ただし `Strata` のアダプターのオプションに、App Groups、生体認証の必須化、iCloud 同期、呼び出しごとのディレクトリはありません。アプリにそうした動作が必要なら、別に検証したネイティブの連携を使ってください。

## 検証 {#verification}

[ネイティブの検証項目](./device-verification.md)を、シミュレーターまたは端末で実行してください。アプリを強制終了して起動し直した後に値を確かめ、それから各アダプターが使うネイティブの保存先の経路を確かめます。ブラウザーのテストでは、Keychain、UserDefaults、SQLite、ファイルシステムにデータが残ることを証明できません。

## 関連項目 {#see-also}

- [Capacitor ガイド](./capacitor.md)
- [SQLite アダプター](../../api/adapters/capacitor/sqlite.md)
- [Secure アダプター](../../api/adapters/capacitor/secure.md)
