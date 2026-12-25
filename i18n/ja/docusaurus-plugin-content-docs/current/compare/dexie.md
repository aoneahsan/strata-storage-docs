---
title: "Dexie.js から Strata Storage への移行"
sidebar_label: "Dexie.js から"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "Dexie.js のデータベースを Strata Storage のキーと値のデータにできる場合：表の呼び出しとキーの対応、1 つの表のコピーと読み戻し、Dexie に残るほうがよい場合。"
---

# Dexie.js からの移行

Dexie.js はデータベースです。バージョン付きのスキーマ、インデックス、一括書き込み、ライブクエリがあります。Strata Storage はキーと値の層です。クエリがインデックスに頼っていたり、表に何千、何万もの行があったりするなら、Dexie を使い続けてください。`storage.query()` はインデックスを使わず、保存先のすべてのキーを読んで復元します。このガイドが向くのはもっと小さな場合、つまり Dexie に入っているのが設定、下書き、キャッシュで、ネイティブの保存先も必要なときです。

## 表の呼び出しからキーへ {#from-table-calls-to-keys}

| Dexie.js | Strata Storage |
|---|---|
| `db.table('drafts').put(row)` | `storage.set('draft:' + row.id, row)` |
| `db.table('drafts').get(id)` | `storage.get('draft:' + id)` |
| `db.table('drafts').delete(id)` | `storage.remove('draft:' + id)` |
| `db.table('drafts').where(...)` | `storage.query({ type: 'draft', ... })` |
| `liveQuery(...)` | `storage.subscribe(callback)` |
| `db.version(n).stores(...)` | 相当するものなし：スキーマがありません |

クエリが照合するのは保存した値のフィールドで、キーやタグではありません。そのため、値ごとに `type` フィールドを持たせて、1 種類のレコードを選びます（[クエリのガイド](../guides/features/queries.md)）。

## 1 つの表をコピーする {#copy-one-table}

```ts
import Dexie from 'dexie';
import { defineStorage } from 'strata-storage';

interface Draft {
  id: number;
  title: string;
  updatedAt: number;
}

const db = new Dexie('app');
db.version(1).stores({ drafts: 'id,updatedAt' });

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'memory'] });

export async function moveDrafts(): Promise<void> {
  if (await storage.get<boolean>('moved:dexie-drafts')) return;
  const rows = await db.table<Draft, number>('drafts').toArray();
  for (const row of rows) {
    await storage.set(`draft:${row.id}`, { ...row, type: 'draft' }, { tags: ['drafts'] });
  }
  await storage.set('moved:dexie-drafts', true);
}
```

## 読み戻す {#reading-it-back}

```ts
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ defaultStorages: ['indexedDB', 'memory'] });
const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

const recent = await storage.query<{ title: string }>({ type: 'draft', updatedAt: { $gt: weekAgo } });
console.log(recent.map(({ key, value }) => `${key}: ${value.title}`));

await storage.clear({ tags: ['drafts'] });
```

結果はインデックスで並んでいないので、自分で並べ替えてください。Dexie のコードを消す前に、実際に近いデータ量でクエリの時間を測ってください。

## Dexie.js 自身のページから {#dexiejs-from-its-own-pages}

2026 年 12 月 24 日の時点で、Dexie の README と npm の記載から確認できるのは、IndexedDB と、実行時の依存がないことです。localStorage、sessionStorage、Cookie、URL、キーチェーン、Android の安全なストレージ、ネイティブの設定ストレージ、ウェブとネイティブ共通の API には触れていないため、その行は載せていません。ページに書かれていないことは、ライブラリにないことと同じではありません。[Dexie.js をご自身で確認](https://dexie.org)するか、[並べて比較したページ](https://stratastorage.aoneahsan.com/compare/dexie)をご覧ください。

| 保存先または機能 | Dexie.js | Strata Storage |
|---|---|---|
| IndexedDB | はい（[出典](https://github.com/dexie/Dexie.js/blob/master/README.md)、2026 年 12 月 24 日） | はい |
| 実行時の依存なし | はい（[出典](https://registry.npmjs.org/dexie/latest)、2026 年 12 月 24 日） | はい |

| パッケージの情報 | Dexie.js | Strata Storage |
|---|---|---|
| ライセンス | Apache-2.0（[出典](https://registry.npmjs.org/dexie/latest)） | MIT（[出典](https://registry.npmjs.org/strata-storage/latest)） |
| npm のバージョン | 4.4.7 | 5.0.1 |
| バンドルサイズ | gzip 後 32,804 バイト、圧縮（minify）後 100,611 バイト、バージョン 4.4.7、2026 年 12 月 24 日 | gzip 後 23,285 バイト、圧縮（minify）後 83,954 バイト、バージョン 5.0.1、2026 年 12 月 25 日 |
| 週間ダウンロード数 | 3,783,372、2026 年 12 月 16 日～2026 年 12 月 22 日（[出典](https://api.npmjs.org/downloads/point/last-week/dexie)） | 220、2026 年 12 月 16 日～2026 年 12 月 22 日（[出典](https://api.npmjs.org/downloads/point/last-week/strata-storage)） |

どちらのサイズも、2026 年 12 月 24 日に私たちが測りました。esbuild 0.28.2 で、メインの入り口全体を minify し、ピア依存を除いて gzip した結果です。
