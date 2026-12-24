---
title: "Android プラットフォームのガイド"
topics: [android, capacitor]
description: "Android での Strata Storage：Capacitor プラグインのインストールと準備、preferences、secure、sqlite、filesystem の選び方、実機での読み取りの確認。"
---

# Android プラットフォームのガイド

Strata Storage の Capacitor プラグインは、Android で `preferences`（SharedPreferences）、`secure`（暗号化した設定ストレージ）、`sqlite`、`filesystem` のアダプターを提供します。

## インストール {#installation}

```bash
yarn add strata-storage
yarn cap sync android
```

Strata Storage 5.x は Capacitor 9 に対応しています。Android ライブラリは API 37 でコンパイルされ、API 26 以降が必要です。`secure` アダプターは、Android Keystore に置いた鍵を使い、AES-256-GCM で暗号化します。4.x が書いた値は、それぞれ最初に読み取るときに新しいファイルへ移ります。利用側の R8 ルールはライブラリに含まれています。ターゲット SDK を選ぶのはアプリ側です。リリースの前に、統合後の設定を確かめてください。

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
await storage.set('token', token, { storage: 'secure' });
```

ネイティブのアダプターは、動いている Capacitor の Android アプリの中で使います。Filesystem アダプターはアプリの内部ディレクトリを使うので、この API に外部ストレージ全体への権限は要りません。これらの操作のために、`MANAGE_EXTERNAL_STORAGE` や従来の読み書きの権限を加えないでください。

## 保存先の選び方 {#storage-choices}

| アダプター | 用途 | 制限 |
|---|---|---|
| `preferences` | アプリの小さな設定 | 暗号化されません |
| `secure` | 取り扱いに注意が要るキーと値のデータ | `StorageOptions` に生体認証の画面のオプションはありません |
| `sqlite` | 構造化した、より大きなキーと値のデータ | 最上位の `Strata` に、アトミックな `transaction()` API はありません |
| `filesystem` | キーごとに 1 つのファイルに置く JSON の値 | 呼び出しごとのディレクトリのオプションはありません |

`adapters.preferences` と `adapters.secure` の設定は真偽値です。`directory`、`allowBackup`、`keyAlias`、`userAuthenticationRequired` のような呼び出しごとのオプションは、公開の TypeScript API にはありません。Android のバックアップの方針は、Strata の `set()` のオプションではなく、アプリのネイティブの設定で決めてください。

## 検証 {#verification}

パッケージを同期した後、[ネイティブの検証項目](./device-verification.md)を実行してください。読み書き、強制停止の後のデータの残り方、SQLite のストアの分離、ファイルを使う操作を、実機またはエミュレーターで確かめます。ウェブブラウザーでは、ネイティブブリッジは試されません。

## 関連項目 {#see-also}

- [Capacitor ガイド](./capacitor.md)
- [SQLite アダプター](../../api/adapters/capacitor/sqlite.md)
- [Secure アダプター](../../api/adapters/capacitor/secure.md)
