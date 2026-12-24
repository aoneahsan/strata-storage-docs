---
slug: strata-storage-5-0-0
title: "Strata Storage 5.0.0"
description: "データに届かない、または暗号化されていないのに、Strata が何も知らせずに動き続けていた場合への修正が 5 つあります。4 つはコードから見える動作を変えるため、メジャーリリースです。"
date: 2026-12-24
authors:
  - name: Strata Storage team
    title: Contributors to the package
---

## Strata Storage 5.0.0 の変更点 {#what-changed-in-strata-storage-500}

データに届かない、または暗号化されていないのに、Strata が何も知らせずに動き続けていた場合への修正が 5 つあります。そのうち 4 つはコードから見える動作を変えるため、メジャーリリースとしました。

<!-- truncate -->

### 破壊的変更 {#breaking}

- **読み取りに失敗するとエラーを投げます。** 4 つのネイティブの保存先、`localStorage`、`sessionStorage`、Cache API の `get()` は、これまで、何も保存されていないときも、読み取りに失敗したときも `null` を返していました。今は、失敗すると新しい `StorageReadError`（`code: 'STORAGE_READ_FAILED'`）でリジェクトされ、`null` は何も保存されていないことを意味します。`null` を「ログアウト済み」として扱っているなら、鍵の保管場所がロックされていただけでユーザーをログアウトさせることがなくなります。
- **`secure` は、暗号化されていない保存先に決して切り替わりません。** `defaultStorages: ['secure', 'localStorage']` でネイティブのアダプターが登録されていないとき、4.x は値を `localStorage` に書き込んでいました。5.0 はエラーを投げます。ブラウザーでだけ許すには `allowInsecureFallback: 'web'` を、どこでも許すには `true` を設定してください。一覧にあるほかの保存先が登録されていない場合は、これまでどおり飛ばし、コンソールに警告を 1 回出します。
- **すぐ使える `storage` は `strata-storage/default` に移りました。** `ensureInitialized` と既定のエクスポートも一緒です。`strata-storage` をインポートしても、もうインスタンスは作られません。小さなエクスポートを 1 つ取り込むときの大きさは、gzip 後 20.4 kB から 0.3 kB に減りました。`defineStorage()` を呼ぶアプリは、これまでどおりウェブのアダプターを含み、0.9 kB 増えます。
- **`strata-storage/capacitor` は、自分で `@capacitor/core` をインポートします。** 以前は `window.Capacitor` でプラグインを探していましたが、これはアプリが `@capacitor/core` を読み込んだ後でなければ動きません。それより前だと、すべてのネイティブの保存先が、使えないと報告したままになっていました。
- **プラグインのブラウザー版は、`secure` を提供しなくなりました。** 以前は、その値を暗号化せずに IndexedDB に置いていました。

### 変更 {#changed}

- **Android の暗号化は、Android Keystore に置いた鍵を使います**（項目には AES-256-GCM、その名前には HMAC-SHA256）。Jetpack の非推奨の `EncryptedSharedPreferences` に代わるものです。4.x が書いた値は、それぞれ最初に読み取るときに新しいファイルへ移り、古いコピーは、新しいものがディスクに書かれた後にだけ消えます。Gradle の非推奨の通知は出なくなりました。自分のネイティブのコードが古いファイルを直接開いているなら、代わりに Strata を通して値を読み取ってください。
- ネイティブのエラーは、メッセージに原因を含みます。
- 開発用の依存とデモアプリを、今のリリースに更新しました。

### 修正 {#fixed}

- IndexedDB の接続や Cache が別のタブに閉じられても、次の呼び出しで開き直します。以前は、ページを再読み込みするまで失敗していました。
- iOS：ストレージのクラスで、Objective-C が表せないメソッドに `@objc` を付けないようにしました。Swift コンパイラーが拒むためです。このリリースの iOS のソースは、まだコンパイルして確かめていません。ビルドでエラーが出たら、issue を立ててください。
- Android と iOS は、SQLite の壊れた行やファイルを、存在しないものとして扱わずに報告します。

### 非推奨 {#deprecated}

- **4.x は終了し、新しいリリースはもうありません。** 5.x を使ってください。[移行の手順](https://stratastorage-docs.aoneahsan.com/migration/#from-4x-to-50)に沿って進めてください。

```bash
yarn add strata-storage@5.0.0
```

リリースの記録は、[完全な変更履歴](https://stratastorage-docs.aoneahsan.com/reference/changelog/)をご覧ください。
