---
description: "Strata Storage の質問と答え：対応する実行環境、initialize() を呼ぶべきか、保存できる値と量、暗号化の既定、端末、移行。"
---

# よくある質問

## Strata Storage は何を提供しますか？ {#what-does-strata-storage-provide}

ブラウザーと Capacitor のアダプターを、1 つのキーと値の API で使えるようにします。データがいつまで残るか、どのプラットフォームで使えるかは、選んだアダプターによって決まります。コアのパッケージに実行時の依存はありません。React、Vue、Angular、Firebase、Capacitor との連携には、任意のピア依存があります。

## どの実行環境に対応していますか？ {#which-runtimes-are-supported}

標準のブラウザー用インスタンスは、メモリ、localStorage、sessionStorage、IndexedDB、Cookie、そして Cache を使って JSON の値を保存するアダプターを登録します。Capacitor の iOS と Android のアプリでは、Preferences、Secure、SQLite、Filesystem のアダプターを登録できます。React Native は、ネイティブアダプターの対応する実行環境ではありません。Node や SSR のコードでは、ブラウザーや Capacitor のグローバルがあると考えないでください。

## `initialize()` を呼ぶ必要はありますか？ {#do-i-call-initialize}

`defineStorage()` と、`strata-storage/default` にある `storage` は、標準のウェブアダプターを登録し、最初に使うときに初期化します。手動の `new Strata()` のインスタンスでは、初期化や操作の前にアダプターの登録が必要です。

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('draft', 'First pass');
```

## どんな値を保存できますか？ {#what-values-can-i-store}

JSON にできる文字列、数値、真偽値、配列、普通のオブジェクト、`null` を使ってください。`undefined`、関数、シンボル、循環参照には対応していません。`Date` は JSON の文字列になります。`Date` が必要なら、アプリの側で作り直してください。

## どれだけ保存できますか？ {#how-much-fits}

パッケージ全体で決まった 1 つの上限はありません。ブラウザーの方針、閲覧モード、データの大きさ、端末の空き容量が上限に影響し、ネイティブの保存先にもそれぞれの制約があります。メモリアダプターには `maxSize` を設定できますが、その量の RAM を確保するものではありません。書き込みの失敗に対処し、プラットフォームごとに代表的な値で試してください。

## データは既定で暗号化されますか？ {#is-data-encrypted-by-default}

いいえ。値を暗号化するには、インスタンスで暗号化を設定し、書き込みの流れの中で暗号化のパスワードを渡します。暗号化がオンでないインスタンスで書き込みごとに `encrypt: true` を付けても、暗号化の処理は用意されません。ブラウザーの JavaScript に、固定のパスワードを決して入れないでください。ネイティブの安全なストレージは、Capacitor での登録の後、iOS Keychain または Android Keystore の暗号化を使います。Strata に、生体認証を必須にする項目はありません。[暗号化ガイド](../guides/features/encryption.md)をご覧ください。

## 1 回の書き込みは、すべての端末に届きますか？ {#does-one-write-appear-on-every-device}

いいえ。ブラウザー、iOS、Android のアダプターは、値をローカルに保存します。ブラウザーのタブ間の同期は、対応する変更を別のタブに知らせますが、端末をまたぐアカウントを作ったり、同時の書き込みを調停したりはしません。Firebase は任意の連携で、準備と認証は別に必要です。

## ラッパーのキーやタグを検索できますか？ {#can-i-query-wrapper-keys-or-tags}

`query()` が調べるのは、復元したそれぞれの値のフィールドです。ストレージのキーや Strata のラッパーのメタデータは、フィールドとして扱いません。値に `{ tags: ['work'], score: 80 }` が入っているなら、使える条件は次のとおりです。

```typescript
const matches = await storage.query({
  tags: { $in: ['work'] },
  score: { $gte: 80 },
});
```

キーの名前で絞り込みたいときは、`keys('prefix')` か `keys(/^prefix/)` を使ってください。

## 既存のデータはどう移行しますか？ {#how-do-i-migrate-existing-data}

Strata のキーの接頭辞とアダプターの変更については、[移行ガイド](../migration.md)に沿って進めてください。別のライブラリからの移行には、古いデータを読む自分のコードと、読み取り、書き込み、読み戻しを試した移し方が必要です。このガイドは、すべてのライブラリの分を用意しているわけではありません。

## どこから始めればよいですか？ {#where-do-i-start}

パッケージをインストールし、[クイックスタート](../quick-start.md)を実行してから、[アダプター](../api/adapters/README.md)を選んでください。ネイティブアプリでは、[実機での検証](../guides/platforms/device-verification.md)に沿って確かめてください。
