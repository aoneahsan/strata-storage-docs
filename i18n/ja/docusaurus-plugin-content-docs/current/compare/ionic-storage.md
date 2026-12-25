---
title: "@ionic/storage から移行する"
sidebar_label: "@ionic/storage から"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "@ionic/storage から Strata Storage へ：create() を除いて 1 対 1 で対応する呼び出し、既存のキーのコピー、ネイティブの保存先と暗号化の比較。"
---

# @ionic/storage からの移行

`@ionic/storage` は localForage の上にあり、同じキーと値の形なので、呼び出しは 1 対 1 で対応します。Ionic の Angular モジュールを使い、Ionic Secure Storage を使う予定なら、そのままで問題ありません。ドライバーを追加せずに、暗号化とネイティブの保存先を 1 つのパッケージで使いたいなら、Strata のほうが合っています。

## `create()` を除いて 1 対 1 {#one-to-one-apart-from-create}

| @ionic/storage | Strata Storage |
|---|---|
| `await store.create()` | 不要：インスタンスは最初に使うときに始まります |
| `store.set(key, value)` | `storage.set(key, value)` |
| `store.get(key)` | `storage.get(key)` |
| `store.remove(key)` | `storage.remove(key)` |
| `store.keys()` | `storage.keys()` |
| `store.clear()` | `storage.clear()` |
| `store.forEach(fn)` | `keys()` と `get()` をループで |
| `store.length()` | `(await storage.keys()).length` |
| `defineDriver(CordovaSQLiteDriver)` | `registerCapacitorAdapters(storage)` |

## 既存のキーをコピーする {#copy-the-existing-keys}

```ts
import { Storage } from '@ionic/storage';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'localStorage', 'memory'] });

export async function moveFromIonicStorage(): Promise<void> {
  if (await storage.get<boolean>('moved:ionic-storage')) return;
  const old = new Storage();
  await old.create();
  for (const key of await old.keys()) {
    await storage.set(key, await old.get(key));
  }
  await storage.set('moved:ionic-storage', true);
}
```

`name`、`storeName`、`driverOrder` を独自に設定していたなら、同じオプションを `new Storage()` に渡してください。渡さないと空のストアを開き、何もコピーされません。古いデータは端末にあるので、端末のアプリの中で実行してください。

## ネイティブの保存先と暗号化 {#native-stores-and-encryption}

ネイティブのビルドでは、アダプターを登録し、呼び出しごとに `sqlite`、`preferences`、`secure` を選びます（[Capacitor の設定](../migration.md#capacitor-setup)）。暗号化はパッケージに含まれ、初期状態ではオフです。インスタンスの `encryption` 設定にパスワードを入れ、`set()` に `{ encrypt: true }` を付けます（[暗号化ガイド](../guides/features/encryption.md)）。Ionic Secure Storage とは形式が違うため、そちらで暗号化したものは、先にその製品で読み取る必要があります。

## @ionic/storage の README から {#read-from-ionicstorages-readme}

2026 年 12 月 24 日に読んだ内容です。README と npm の記載が扱うのは、localStorage、IndexedDB、ドライバーを使う API、localforage への依存です。sessionStorage、Cookie、URL、キーチェーン、Android の安全なストレージ、ネイティブの設定ストレージには触れていないため、その行は省いています。[@ionic/storage をご自身で確認](https://github.com/ionic-team/ionic-storage)するか、[並べて比較したページ](https://stratastorage.aoneahsan.com/compare/ionic-storage)で比べてください。

| 保存先または機能 | @ionic/storage | Strata Storage |
|---|---|---|
| localStorage | はい（[出典](https://github.com/ionic-team/ionic-storage/blob/main/README.md)、2026 年 12 月 24 日） | はい |
| IndexedDB | はい（[出典](https://github.com/ionic-team/ionic-storage/blob/main/README.md)、2026 年 12 月 24 日） | はい |
| ウェブとネイティブの保存先を 1 つの API で | 一部。ドライバーの順番を持つ 1 つの API。ネイティブの SQLite には、別にインストールする Cordova ドライバーか Ionic Secure Storage が必要（[出典](https://github.com/ionic-team/ionic-storage/blob/main/README.md)、2026 年 12 月 24 日） | はい |
| 実行時の依存なし | いいえ。localforage に依存（[出典](https://registry.npmjs.org/@ionic/storage/latest)、2026 年 12 月 24 日） | はい |

| パッケージの情報 | @ionic/storage | Strata Storage |
|---|---|---|
| ライセンス | MIT（[出典](https://registry.npmjs.org/@ionic/storage/latest)） | MIT（[出典](https://registry.npmjs.org/strata-storage/latest)） |
| npm のバージョン | 4.0.0 | 5.0.1 |
| バンドルサイズ | gzip 後 10,394 バイト、圧縮（minify）後 31,983 バイト、バージョン 4.0.0、2026 年 12 月 24 日 | gzip 後 23,285 バイト、圧縮（minify）後 83,954 バイト、バージョン 5.0.1、2026 年 12 月 25 日 |
| 週間ダウンロード数 | 149,004、2026 年 12 月 16 日～2026 年 12 月 22 日（[出典](https://api.npmjs.org/downloads/point/last-week/@ionic/storage)） | 220、2026 年 12 月 16 日～2026 年 12 月 22 日（[出典](https://api.npmjs.org/downloads/point/last-week/strata-storage)） |

どちらのサイズも、2026 年 12 月 24 日に私たちが測りました。esbuild 0.28.2 で、メインの入り口全体を minify し、ピア依存を除いて gzip した結果です。
