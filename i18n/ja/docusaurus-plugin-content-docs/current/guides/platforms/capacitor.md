---
title: "Capacitor プラットフォームのガイド"
topics: [capacitor, ios, android]
description: "Capacitor アプリで Strata Storage を使う：strata-storage/capacitor からネイティブの preferences、sqlite、secure、filesystem アダプターを登録し、動作を試す。"
---

# Capacitor プラットフォームのガイド

Strata Storage のメインの入り口には、ウェブのアダプターが入っています。ネイティブの `preferences`、`sqlite`、`secure`、`filesystem` アダプターは、`strata-storage/capacitor` から自分で加えます。

Strata Storage 5.x は Capacitor 9 に対応しています。ネイティブのプラグインには、Android API 26 以降と iOS 16 以降が必要です。

## インストール {#installation}

```bash
yarn add strata-storage @capacitor/core
yarn cap sync
```

パッケージをインストールしたら、アプリのネイティブプロジェクトをビルドし、同期してください。ネイティブのプラグインは、Capacitor の iOS または Android アプリの中でだけ動きます。

## 基本の準備 {#basic-setup}

```typescript
import { Capacitor } from '@capacitor/core';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: Capacitor.isNativePlatform()
    ? ['sqlite', 'preferences', 'memory']
    : ['indexedDB', 'localStorage', 'memory'],
});
await registerCapacitorAdapters(storage);

await storage.set('draft', { title: 'First draft' });
const draft = await storage.get<{ title: string }>('draft');
```

`defineStorage()` はウェブのアダプターを登録します。`registerCapacitorAdapters()` は、ネイティブのプラットフォームではネイティブのアダプターを加えてインスタンスを更新し、ブラウザーでは何も登録せずに戻ります。最初のネイティブの操作より前に呼んでください。画面ごとに作らず、準備の済んだ 1 つのインスタンスをアプリ全体で使います。

## プラットフォームの判別 {#platform-detection}

```typescript
import { Capacitor } from '@capacitor/core';

const platform = Capacitor.getPlatform(); // 'web', 'ios' or 'android'
const native = Capacitor.isNativePlatform();
```

値の保存先に決まった条件があるときは、アダプターを明示して選びます。

```typescript
await storage.set('theme', 'dark', { storage: 'preferences' });
await storage.set('session_token', token, { storage: 'secure', ttl: 3_600_000 });
```

`storage` オプションは、登録済みのアダプターを選ぶものです。ブラウザーで `preferences` が使えるようになるわけではありません。共通のコードのために、`defaultStorages` にウェブのフォールバックを残し、明示したネイティブの経路はそれぞれ端末で試してください。

## ネイティブのアダプターの設定 {#native-adapter-configuration}

`StrataConfig.adapters.preferences` と `.secure` は真偽値を受け付けます。最上位の `StorageOptions` に、生体認証の画面、呼び出しごとのファイルシステムのディレクトリ、Android の設定ファイル名のオプションはありません。SQLite のデータベースを分けるには、`SqliteAdapter` のインスタンスを別々に作り、それぞれを専用の `Strata` インスタンスに登録してから `refreshAdapters()` を呼びます。[SQLite アダプターのリファレンス](../../api/adapters/capacitor/sqlite.md)をご覧ください。

## テスト {#testing}

iOS と Android の両方で、[実機での検証のガイド](./device-verification.md)に沿って確かめてください。ブラウザーでのテストで試されるのは、ウェブのアダプターとプラグインのフォールバックで、ネイティブの保存ではありません。ネイティブのコードを変えたら、テストの前に同期し、アプリをビルドし直してください。

## 関連項目 {#see-also}

- [Android ガイド](./android.md)
- [iOS ガイド](./ios.md)
- [ウェブガイド](./web.md)
- [複数の保存先のサンプル](../../examples/multi-storage.md)
