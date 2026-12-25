---
title: "idb から Strata Storage への移行"
sidebar_label: "idb から"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "idb の Promise で包んだ IndexedDB を Strata Storage のキーと値の呼び出しに置き換える場合：ストアとキーを 1 つの文字列に、オブジェクトストアのコピー、失うもの。"
---

# idb からの移行

idb は、Promise で使える IndexedDB です。オブジェクトストア、インデックス、カーソル、トランザクションは自分で扱います。Strata はそれらをすべて隠すので、意図して使っているなら移るべきではありません。向いているのは、`get` と `put` しか呼ばず、IndexedDB の用語で考えたくない場合や、値がほかの場所でも必要な場合です。

## ストアとキーが 1 つの文字列になる {#store-and-key-become-one-string}

| idb | Strata Storage |
|---|---|
| `db.put('drafts', value, key)` | `storage.set('drafts:' + key, value)` |
| `db.get('drafts', key)` | `storage.get('drafts:' + key)` |
| `db.delete('drafts', key)` | `storage.remove('drafts:' + key)` |
| `db.getAllKeys('drafts')` | `storage.keys(/^drafts:/)` |
| `db.getFromIndex(...)` | `storage.query({ field: value })`（インデックスなしの走査） |
| `db.transaction(...)` | 相当するものなし：それぞれの呼び出しは独立しています |
| `openDB` の `upgrade()` | 不要：バージョンを付けるスキーマがありません |

2 つの書き込みが両方成功するか両方失敗する必要があるなら、そのデータには idb を使い続けてください。キーに接頭辞を付けているのは、Strata には名前付きのオブジェクトストアがなく、アダプターごとにキーの空間が 1 つだからです。分けるもう 1 つの方法が [`namespace`](../configuration.md) です。

## 1 つのオブジェクトストアをコピーする {#copy-one-object-store}

```ts
import { openDB } from 'idb';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'memory'] });

export async function moveDrafts(): Promise<void> {
  if (await storage.get<boolean>('moved:idb-drafts')) return;
  const db = await openDB('app');
  for (const key of await db.getAllKeys('drafts')) {
    await storage.set(`drafts:${String(key)}`, await db.get('drafts', key));
  }
  db.close();
  await storage.set('moved:idb-drafts', true);
}
```

バージョンを渡さずに `openDB` を呼ぶと、データベースを今のまま開き、アップグレードは実行しません。Strata のデータベースは名前が違うので、元のものは、実際のキーを正しく読み戻せた後のリリースで idb の `deleteDB` を呼ぶまで、そのまま残ります。

## idb のドキュメントの記載 {#what-idb-documents}

2026 年 12 月 24 日に、idb の README と npm の記載を読みました。実行時の依存がない IndexedDB について書かれていて、それだけです。ほかのウェブの保存先、URL、ネイティブの保存先、ウェブとネイティブ共通の API は出てこないため、その行はこの表にありません。[idb をご自身で確認](https://github.com/jakearchibald/idb)するか、[並べて比較したページ](https://stratastorage.aoneahsan.com/compare/idb)で比べてください。

| 保存先または機能 | idb | Strata Storage |
|---|---|---|
| IndexedDB | はい（[出典](https://github.com/jakearchibald/idb/blob/main/README.md)、2026 年 12 月 24 日） | はい |
| 実行時の依存なし | はい（[出典](https://registry.npmjs.org/idb/latest)、2026 年 12 月 24 日） | はい |

| パッケージの情報 | idb | Strata Storage |
|---|---|---|
| ライセンス | ISC（[出典](https://registry.npmjs.org/idb/latest)） | MIT（[出典](https://registry.npmjs.org/strata-storage/latest)） |
| npm のバージョン | 8.0.4 | 5.0.1 |
| バンドルサイズ | gzip 後 1,488 バイト、圧縮（minify）後 3,599 バイト、バージョン 8.0.4、2026 年 12 月 24 日 | gzip 後 23,285 バイト、圧縮（minify）後 83,954 バイト、バージョン 5.0.1、2026 年 12 月 25 日 |
| 週間ダウンロード数 | 40,982,312、2026 年 12 月 16 日～2026 年 12 月 22 日（[出典](https://api.npmjs.org/downloads/point/last-week/idb)） | 220、2026 年 12 月 16 日～2026 年 12 月 22 日（[出典](https://api.npmjs.org/downloads/point/last-week/strata-storage)） |

どちらのサイズも、2026 年 12 月 24 日に私たちが測りました。esbuild 0.28.2 で、メインの入り口全体を minify し、ピア依存を除いて gzip した結果です。
