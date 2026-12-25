---
title: "unstorage から Strata Storage への移行"
sidebar_label: "unstorage から"
description: "クライアントのコードで unstorage の getItem と setItem を Strata Storage の呼び出しに置き換え、ドライバーをアダプターに対応づける方法と、サーバー用ドライバーのために残るべき場合。"
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# unstorage からの移行

同じコードがサーバーやエッジの実行環境でも動くなら、または Redis、S3、Cloudflare KV をつないでいるなら、unstorage を使い続けてください。Strata にサーバー用のドライバーはなく、目指してもいません。Strata が向くのは、保存がすべて端末の中で完結し、キーチェーン、Android Keystore の暗号化、SQLite、Cookie、URL を使いたい場合です。

## 名前はほとんど同じ {#mostly-the-same-names}

| unstorage | Strata Storage |
|---|---|
| `store.setItem(key, value)` | `storage.set(key, value)` |
| `store.getItem(key)` | `storage.get(key)` |
| `store.hasItem(key)` | `storage.has(key)` |
| `store.removeItem(key)` | `storage.remove(key)` |
| `store.getKeys()` | `storage.keys()` |
| `store.clear()` | `storage.clear()` |
| `store.watch(callback)` | `storage.subscribe(callback)` |
| `driver: localStorageDriver()` | `{ storage: 'localStorage' }` |
| `driver: indexedDbDriver()` | `{ storage: 'indexedDB' }` |
| `store.mount('prefs', driver)` | 必要な呼び出しに `{ storage: 'preferences' }` |

パスにドライバーをつなぐ代わりに、呼び出しでアダプターの名前を指定するか、`defaultStorages` で順番を一度だけ設定します。

## ドライバーをまたいでコピーする {#copying-across-drivers}

```ts
import { createStorage } from 'unstorage';
import localStorageDriver from 'unstorage/drivers/localstorage';
import { DEFAULT_WEB_KEY_PREFIX, defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['localStorage', 'memory'] });

export async function moveFromUnstorage(): Promise<void> {
  if (await storage.get<boolean>('moved:unstorage')) return;
  const old = createStorage({ driver: localStorageDriver({}) });
  for (const key of await old.getKeys()) {
    if (!key.startsWith(DEFAULT_WEB_KEY_PREFIX)) await storage.set(key, await old.getItem(key));
  }
  await storage.set('moved:unstorage', true);
}
```

接頭辞を確かめることで、両方のライブラリが `localStorage` を共有していても、Strata 自身の項目をコピーせずに済みます。unstorage は区切りを `:` にそろえるため、`a/b` と書いたキーは `a:b` として出てきます。そのキーを手で組み立てているコードは直してください。

古いドライバーに `base` を設定していたなら、同じものを設定してください。しないと、自分の領域の外のキーまで一覧に出ます。消す前に、実際のキーを読み戻してください。

## ドキュメントにある unstorage のドライバー {#unstorages-drivers-as-documented}

2026 年 12 月 24 日に、ドライバーの一覧、ガイド、npm の記載を読みました。4 つの行はそれらのページで扱われていないため、そう書いてあります。書かれていないというだけで、できないという判定ではありません。[unstorage をご自身で確認](https://unstorage.unjs.io)するか、[並べて比較したページ](https://stratastorage.aoneahsan.com/compare/unstorage)で両方をご覧ください。

| 保存先または機能 | unstorage | Strata Storage |
|---|---|---|
| localStorage | はい（[出典](https://unstorage.unjs.io/drivers)、2026 年 12 月 24 日） | はい |
| IndexedDB | はい。idb-keyval を通して（[出典](https://unstorage.unjs.io/drivers)、2026 年 12 月 24 日） | はい |
| sessionStorage | はい（[出典](https://unstorage.unjs.io/drivers)、2026 年 12 月 24 日） | はい |
| Cookie | 確認したページに記載なし | はい |
| 保存先としての URL パラメーター | 確認したページに記載なし | はい |
| iOS キーチェーン | 確認したページに記載なし | はい |
| Android の安全なストレージ（Keystore 使用） | 確認したページに記載なし | はい |
| ネイティブの設定ストレージ（UserDefaults / SharedPreferences） | はい。@capacitor/preferences を別にインストールする必要あり（[出典](https://unstorage.unjs.io/drivers/capacitor-preferences)、2026 年 12 月 24 日） | はい |
| ウェブとネイティブの保存先を 1 つの API で | はい。ドライバーを 1 つのストレージインスタンスにつなぎます。ネイティブのドライバーは設定ストレージのみ（[出典](https://unstorage.unjs.io/guide)、2026 年 12 月 24 日） | はい |
| 実行時の依存なし | はい。dependencies フィールドなし。各ドライバーが使うパッケージは自分でインストールします（[出典](https://registry.npmjs.org/unstorage/latest)、2026 年 12 月 24 日） | はい |

| パッケージの情報 | unstorage | Strata Storage |
|---|---|---|
| ライセンス | MIT（[出典](https://registry.npmjs.org/unstorage/latest)） | MIT（[出典](https://registry.npmjs.org/strata-storage/latest)） |
| npm のバージョン | 2.0.0-beta.0。2026 年 12 月 24 日の時点で、レジストリの latest タグは 2.0.0-beta.0 を指していました | 5.0.1 |
| バンドルサイズ | gzip 後 5,594 バイト、圧縮（minify）後 18,101 バイト、バージョン 2.0.0-beta.0、2026 年 12 月 24 日 | gzip 後 23,285 バイト、圧縮（minify）後 83,954 バイト、バージョン 5.0.1、2026 年 12 月 25 日 |
| 週間ダウンロード数 | 30,061,634、2026 年 12 月 16 日～2026 年 12 月 22 日（[出典](https://api.npmjs.org/downloads/point/last-week/unstorage)） | 220、2026 年 12 月 16 日～2026 年 12 月 22 日（[出典](https://api.npmjs.org/downloads/point/last-week/strata-storage)） |

どちらのサイズも、2026 年 12 月 24 日に私たちが測りました。esbuild 0.28.2 で、メインの入り口全体を minify し、ピア依存を除いて gzip した結果です。
