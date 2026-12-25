---
title: "localForage から Strata Storage への移行"
sidebar_label: "localForage から"
description: "localForage の getItem と setItem を Strata Storage の呼び出しに置き換え、IndexedDB にある値をコピーし、古いストアを消す前に確かめる方法。"
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# localForage からの移行

localForage も Strata Storage も、IndexedDB の上で非同期のキーと値の呼び出しを使えます。アプリがブラウザーでしか動かず、localForage に満足しているなら、移る理由はありません。同じコードを Capacitor でも配るときや、`sessionStorage`、Cookie、URL も同じ呼び出しで使いたいときに、移る価値が出てきます。

## localForage の呼び出しと新しい名前 {#localforage-calls-renamed}

| localForage | Strata Storage |
|---|---|
| `localforage.setItem(key, value)` | `storage.set(key, value)` |
| `localforage.getItem(key)` | `storage.get(key)` |
| `localforage.removeItem(key)` | `storage.remove(key)` |
| `localforage.keys()` | `storage.keys()` |
| `localforage.clear()` | `storage.clear()` |
| `localforage.config({ driver })` | `defineStorage({ defaultStorages })` |

`iterate()` はありません。`keys()` と `get()` をループで呼ぶか、値のフィールドで絞り込むなら [`query()`](../guides/features/queries.md) を使ってください。

## 既存の値を引き継ぐ {#carry-existing-values-over}

2 つのライブラリはデータベースを共有しません。Strata の IndexedDB アダプターは自分のデータベース（`dbName` を設定しなければ `StrataStorage`）を開くので、既存の値は一度コピーする必要があります。移したキーを何かが読む前に、起動時に実行してください。

```ts
import localforage from 'localforage';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'localStorage', 'memory'] });

export async function moveFromLocalForage(): Promise<void> {
  if (await storage.get<boolean>('moved:localforage')) return;
  for (const key of await localforage.keys()) {
    await storage.set(key, await localforage.getItem(key));
  }
  await storage.set('moved:localforage', true);
}
```

フラグは最後に書きます。途中でタブが閉じられても、残りを飛ばさず、次の起動時にコピーをやり直せます。

## 古いストアを消す前に {#before-you-clear-the-old-store}

実際のキーをいくつか `storage.get()` で読み戻してください。`Blob` の値があるなら、それも 1 つ読みます。IndexedDB には入りますが、フォールバック先の `localStorage` には入りません。問題がなければ、後のリリースで `await localforage.clear()` を入れます。こうすれば、ロールバックしてもデータが見つかります。

ネイティブの保存先を加えるのは別の手順です。[Capacitor の設定](../migration.md#capacitor-setup)を参照し、[実機](../guides/platforms/device-verification.md)で読み取りを確かめてください。

## localForage のページの記載 {#what-localforages-pages-say}

2026 年 12 月 24 日に、localForage の README と npm の記載を読みました。どちらも sessionStorage、Cookie、URL、iOS キーチェーン、Android の安全なストレージ、ネイティブの設定ストレージに触れていないため、その行は省いています。Strata にはそれぞれのアダプターがあります。書かれていないことは、できないことの証明ではありません。[localForage をご自身で確認](https://github.com/localForage/localForage)するか、[並べて比較したページ](https://stratastorage.aoneahsan.com/compare/localforage)で比べてください。

| 保存先または機能 | localForage | Strata Storage |
|---|---|---|
| localStorage | はい（[出典](https://github.com/localForage/localForage/blob/master/README.md)、2026 年 12 月 24 日） | はい |
| IndexedDB | はい（[出典](https://github.com/localForage/localForage/blob/master/README.md)、2026 年 12 月 24 日） | はい |
| ウェブとネイティブの保存先を 1 つの API で | いいえ。README はブラウザーで動くように設計されていると記載し、ネイティブの保存先の説明はありません（[出典](https://github.com/localForage/localForage/blob/master/README.md)、2026 年 12 月 24 日） | はい |
| 実行時の依存なし | いいえ。lie に依存（[出典](https://registry.npmjs.org/localforage/latest)、2026 年 12 月 24 日） | はい |

| パッケージの情報 | localForage | Strata Storage |
|---|---|---|
| ライセンス | Apache-2.0（[出典](https://registry.npmjs.org/localforage/latest)） | MIT（[出典](https://registry.npmjs.org/strata-storage/latest)） |
| npm のバージョン | 1.10.0 | 5.0.1 |
| バンドルサイズ | gzip 後 9,904 バイト、圧縮（minify）後 30,559 バイト、バージョン 1.10.0、2026 年 12 月 24 日 | gzip 後 23,285 バイト、圧縮（minify）後 83,954 バイト、バージョン 5.0.1、2026 年 12 月 25 日 |
| 週間ダウンロード数 | 10,120,037、2026 年 12 月 16 日～2026 年 12 月 22 日（[出典](https://api.npmjs.org/downloads/point/last-week/localforage)） | 220、2026 年 12 月 16 日～2026 年 12 月 22 日（[出典](https://api.npmjs.org/downloads/point/last-week/strata-storage)） |

どちらのサイズも、2026 年 12 月 24 日に私たちが測りました。esbuild 0.28.2 で、メインの入り口全体を minify し、ピア依存を除いて gzip した結果です。
