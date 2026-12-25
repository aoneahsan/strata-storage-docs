---
title: "idb-keyval から Strata Storage への移行"
sidebar_label: "idb-keyval から"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "idb-keyval から Strata Storage へ：同じ get、set、del の動詞、既存の項目の引き継ぎ、期限と暗号化のために増えるサイズ。"
---

# idb-keyval からの移行

idb-keyval は Strata Storage よりずっと小さなライブラリです（数字は下にあります）。IndexedDB のキーと値だけで足りるなら、使い続けてください。移る理由になるのは、期限、暗号化、タブ間の同期を自分で書き足すことになる場合や、値をネイティブの保存先にも届けたい場合です。

## 動詞は同じ、オプションが 1 つ増える {#same-verbs-one-extra-option}

| idb-keyval | Strata Storage |
|---|---|
| `set(key, value)` | `storage.set(key, value, { storage: 'indexedDB' })` |
| `get(key)` | `storage.get(key, { storage: 'indexedDB' })` |
| `del(key)` | `storage.remove(key, { storage: 'indexedDB' })` |
| `keys()` | `storage.keys(undefined, { storage: 'indexedDB' })` |
| `clear()` | `storage.clear({ storage: 'indexedDB' })` |
| `createStore(db, store)` | `defineStorage({ adapters: { indexedDB: { dbName } } })` |

`defaultStorages: ['indexedDB']` を設定すれば、呼び出しごとに `storage` オプションを繰り返さずに済みます。`setMany`、`getMany`、`update` に直接相当するものはないので、`set()` と `get()` を繰り返してください。

## 既存の項目を引き継ぐ {#carry-existing-entries-over}

idb-keyval は、文字列のほか数値、日付、配列など、IndexedDB で有効なキーなら何でも受け付けます。Strata のキーは文字列なので、ほかの種類をどうするか決めてください。この例は、文字列はそのままにし、数値を文字列に変えます。

```ts
import { entries } from 'idb-keyval';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'memory'] });

export async function moveFromIdbKeyval(): Promise<void> {
  if (await storage.get<boolean>('moved:idb-keyval')) return;
  for (const [key, value] of await entries()) {
    if (typeof key === 'string' || typeof key === 'number') {
      await storage.set(String(key), value);
    }
  }
  await storage.set('moved:idb-keyval', true);
}
```

## 引き受けるもの {#what-you-take-on}

830 バイトが、もっと大きなパッケージに変わります。両方の測定値は下の表にあります。[TTL](../guides/features/ttl.md) や[暗号化](../guides/features/encryption.md)などの機能は求めるまでオフなので、ただの `set()` はこれまでどおりに動きます。

実際のキーを読み戻して確かめた後、後のリリースで idb-keyval の `clear()` を使って古いデータベースを消してください。

## README から見た idb-keyval {#idb-keyval-as-its-readme-puts-it}

2026 年 12 月 24 日に確認しました。idb-keyval の README は IndexedDB を扱い、npm の記載に依存はありません。localStorage、sessionStorage、Cookie、URL、ネイティブの保存先、ウェブとネイティブ共通の API には触れていないため、その 8 行は省いています。[idb-keyval をご自身で確認](https://github.com/jakearchibald/idb-keyval)してください。[並べて比較したページ](https://stratastorage.aoneahsan.com/compare/idb-keyval)には両方のライブラリをすべて載せています。

| 保存先または機能 | idb-keyval | Strata Storage |
|---|---|---|
| IndexedDB | はい（[出典](https://github.com/jakearchibald/idb-keyval/blob/main/README.md)、2026 年 12 月 24 日） | はい |
| 実行時の依存なし | はい（[出典](https://registry.npmjs.org/idb-keyval/latest)、2026 年 12 月 24 日） | はい |

| パッケージの情報 | idb-keyval | Strata Storage |
|---|---|---|
| ライセンス | Apache-2.0（[出典](https://registry.npmjs.org/idb-keyval/latest)） | MIT（[出典](https://registry.npmjs.org/strata-storage/latest)） |
| npm のバージョン | 6.3.0 | 5.0.1 |
| バンドルサイズ | gzip 後 830 バイト、圧縮（minify）後 2,085 バイト、バージョン 6.3.0、2026 年 12 月 24 日 | gzip 後 23,285 バイト、圧縮（minify）後 83,954 バイト、バージョン 5.0.1、2026 年 12 月 25 日 |
| 週間ダウンロード数 | 18,711,336、2026 年 12 月 16 日～2026 年 12 月 22 日（[出典](https://api.npmjs.org/downloads/point/last-week/idb-keyval)） | 220、2026 年 12 月 16 日～2026 年 12 月 22 日（[出典](https://api.npmjs.org/downloads/point/last-week/strata-storage)） |

どちらのサイズも、2026 年 12 月 24 日に私たちが測りました。esbuild 0.28.2 で、メインの入り口全体を minify し、ピア依存を除いて gzip した結果です。
