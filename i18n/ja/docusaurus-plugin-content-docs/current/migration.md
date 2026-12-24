---
title: "Strata Storage 移行ガイド"
sidebar_position: 9
topics: [migration, capacitor, web]
description: "今の Strata Storage の構成に更新する：ウェブの defineStorage()、自分で加える Capacitor アダプターの登録、既存のキーがどうなるか、確かめ方。"
---

# Strata Storage 移行ガイド

メインのパッケージは `Strata` クラスをエクスポートしていますが、`new Strata()` は**登録済みのアダプターがない**状態から始まります。標準のウェブの一式には `defineStorage()` を使うか、ストレージのメソッドを呼ぶ前にアダプターを明示して登録してください。ネイティブのアダプターは `strata-storage/capacitor` の入り口にあります。

## 4.x から 5.0 へ {#from-4x-to-50}

**4.x は終了し、新しいリリースはもうありません。** 5.x を使ってください。

**読み取りに失敗するとエラーを投げます。** 4 つのネイティブの保存先、`localStorage`、`sessionStorage`、Cache API の `get()` は、これまで、何も保存されていないときも、読み取りに失敗したときも `null` を返していました。今は、失敗すると新しい `StorageReadError`（`code: 'STORAGE_READ_FAILED'`）でリジェクトされ、`null` は何も保存されていないことを意味します。`null` を「ログアウト済み」として扱っているなら、鍵の保管場所がロックされていただけでユーザーをログアウトさせることがなくなります。

```typescript
import { StorageReadError } from 'strata-storage';

try {
  const session = await storage.get('session', { storage: 'secure' });
  if (session === null) showSignIn();
} catch (error) {
  if (error instanceof StorageReadError) retryLater();
  else throw error;
}
```

**`secure` は、暗号化されていない保存先に決して切り替わりません。** `defaultStorages: ['secure', 'localStorage']` でネイティブのアダプターが登録されていないとき、4.x は値を `localStorage` に書き込んでいました。5.0 はエラーを投げます。ブラウザーでだけ許すには `allowInsecureFallback: 'web'` を、どこでも許すには `true` を設定してください。一覧にあるほかの保存先が登録されていない場合は、これまでどおり飛ばし、コンソールに警告を 1 回出します。

```typescript
const storage = defineStorage({
  defaultStorages: ['secure', 'localStorage'],
  allowInsecureFallback: 'web',
});
await registerCapacitorAdapters(storage);
```

**すぐ使える `storage` は `strata-storage/default` に移りました。** `ensureInitialized` と既定のエクスポートも一緒です。`strata-storage` をインポートしても、もうインスタンスは作られません。小さなエクスポートを 1 つ取り込むときの大きさは、gzip 後 20.4 kB から 0.3 kB に減りました。`defineStorage()` を呼ぶアプリは、これまでどおりウェブのアダプターを含み、0.9 kB 増えます。

```diff
- import { storage } from 'strata-storage';
+ import { storage } from 'strata-storage/default';
```

**`strata-storage/capacitor` は、自分で `@capacitor/core` をインポートします。** 以前は `window.Capacitor` でプラグインを探していましたが、これはアプリが `@capacitor/core` を読み込んだ後でなければ動きません。それより前だと、すべてのネイティブの保存先が、使えないと報告したままになっていました。

**プラグインのブラウザー版は、`secure` を提供しなくなりました。** 以前は、その値を暗号化せずに IndexedDB に置いていました。

**Android の暗号化は、Android Keystore に置いた鍵を使います**（項目には AES-256-GCM、その名前には HMAC-SHA256）。Jetpack の非推奨の `EncryptedSharedPreferences` に代わるものです。4.x が書いた値は、それぞれ最初に読み取るときに新しいファイルへ移り、古いコピーは、新しいものがディスクに書かれた後にだけ消えます。Gradle の非推奨の通知は出なくなりました。自分のネイティブのコードが古いファイルを直接開いているなら、代わりに Strata を通して値を読み取ってください。

## ウェブの準備 {#web-setup}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await storage.set('draft', { title: 'First draft' });
const draft = await storage.get<{ title: string }>('draft');
```

この関数はウェブのアダプターを登録し、最初の操作のときに初期化します。`initialize()` を自分で呼ぶかどうかは任意です。手動の `new Strata()` では、使う前に `registerWebAdapters(storage)` か `storage.registerAdapter(...)` を呼ぶ必要があります。

## Capacitor の設定 {#capacitor-setup}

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
```

`registerCapacitorAdapters()` は、ネイティブの Capacitor プラットフォームで Preferences、SQLite、Secure、Filesystem を登録し、インスタンスを更新します。ブラウザーでは、ネイティブの登録は何も行いません。パッケージのルートではなく、Capacitor のサブパスからインポートしてください。

## 既存のキー {#existing-keys}

ウェブの `localStorage` と `sessionStorage` のアダプターは、物理的なキーに `strata:` の接頭辞を付けて書き込むようになりました。接頭辞のない、ライブラリ自身の古いラッパーは、読み取り時に取り込めます。Strata の読み込み前に外部のスクリプトが物理的なキーを直接読むなら、`keyPrefix: false` を設定し、更新の前にその読み手を試してください。持ち主の確認については[設定](./configuration.md#key-ownership)で説明しています。

## 移行を確かめる {#verify-the-migration}

1. 今のパッケージのエクスポートでビルドし、自分で書いた `new Strata()` のインスタンスのすべてで、アダプターが登録されているかを調べます。
2. 更新前からあるキーを読み取り、新しい値を書き込み、再読み込みして読み戻します。
3. iOS と Android では、ネイティブプロジェクトを同期し、[実機での検証のガイド](./guides/platforms/device-verification.md)に沿って確かめます。ブラウザーのテストでは、ネイティブの保存先にデータが残ることを証明できません。
