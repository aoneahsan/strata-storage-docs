---
title: "@capacitor-community/sqlite から移行する"
sidebar_label: "@capacitor-community/sqlite から"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "@capacitor-community/sqlite のデータベースが実はキーと値の表だった場合に：SQL の呼び出しと Strata Storage での置き換え、表のコピー、移らないほうがよい場合。"
---

# @capacitor-community/sqlite からの移行

このプラグインを使うアプリの多くは、そのまま使い続けるべきです。SQL、結合、SQLCipher、Electron への対応がありますが、Strata の `sqlite` アダプターにはどれもありません。SQL を書くこともできません。このガイドは、データベースが結局キーと値の表 1 つだった場合のためのものです。

## SQL 文と、キーと値での置き換え {#sql-statements-and-their-key-value-stand-ins}

| @capacitor-community/sqlite | Strata Storage |
|---|---|
| `db.run('INSERT OR REPLACE ...', [key, value])` | `storage.set(key, value, { storage: 'sqlite' })` |
| `db.query('SELECT value ... WHERE key = ?', [key])` | `storage.get(key, { storage: 'sqlite' })` |
| `db.run('DELETE ... WHERE key = ?', [key])` | `storage.remove(key, { storage: 'sqlite' })` |
| `db.query('SELECT key ...')` | `storage.keys(undefined, { storage: 'sqlite' })` |
| `db.query('SELECT ... WHERE field = ?')` | `storage.query({ field }, { storage: 'sqlite' })`（すべての値を走査） |

## 表をコピーする {#copy-the-table}

`kv` という名前の表に、JSON を入れたテキスト列 `key` と `value` があるものとします。SQL はご自身の表に合わせて変えてください。

```ts
import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

export const storage = defineStorage();

export async function moveKeyValueTable(): Promise<void> {
  await registerCapacitorAdapters(storage);
  if (await storage.get<boolean>('moved:sqlite', { storage: 'sqlite' })) return;
  const sqlite = new SQLiteConnection(CapacitorSQLite);
  const db = await sqlite.createConnection('app', false, 'no-encryption', 1, false);
  await db.open();
  const { values = [] } = await db.query('SELECT key, value FROM kv');
  for (const row of values as { key: string; value: string }[]) {
    await storage.set(row.key, JSON.parse(row.value), { storage: 'sqlite' });
  }
  await sqlite.closeConnection('app', false);
  await storage.set('moved:sqlite', true, { storage: 'sqlite' });
}
```

Strata は自分のデータベース（別の名前を設定しなければ `strata_storage`）に書き込むので、古いファイルは削除するまでそのまま残ります。古いデータベースが SQLCipher で暗号化されているなら、対応するモードとパスフレーズで開き、移した先で値をどう守るかを先に決めてください。Strata の[暗号化](../guides/features/encryption.md)は SQLCipher ではありません。何が保存されるかは [sqlite アダプター](../api/adapters/capacitor/sqlite.md)をご覧ください。

プラグインを外す前に、移したキーを[それぞれの端末](../guides/platforms/device-verification.md)で読み取ってください。

## プラグインのページの要点 {#the-plugins-pages-briefly}

2026 年 12 月 24 日に、プラグインのページと npm の記載を確認しました。比較している機能について書かれているのは 1 点、jeep-sqlite に依存することだけです。ウェブの保存先、URL、キーチェーン、Android の安全なストレージ、ネイティブの設定ストレージ、ウェブとネイティブ共通の API には触れていないため、表にはその行だけを載せています。残りは「いいえ」ではなく、答えがないものとしてお読みください。[@capacitor-community/sqlite をご自身で確認](https://github.com/capacitor-community/sqlite)するか、[並べて比較したページ](https://stratastorage.aoneahsan.com/compare/capacitor-community-sqlite)をご覧ください。

| 保存先または機能 | @capacitor-community/sqlite | Strata Storage |
|---|---|---|
| 実行時の依存なし | いいえ。jeep-sqlite に依存（[出典](https://registry.npmjs.org/@capacitor-community/sqlite/latest)、2026 年 12 月 24 日） | はい |

| パッケージの情報 | @capacitor-community/sqlite | Strata Storage |
|---|---|---|
| ライセンス | MIT（[出典](https://registry.npmjs.org/@capacitor-community/sqlite/latest)） | MIT（[出典](https://registry.npmjs.org/strata-storage/latest)） |
| npm のバージョン | 9.0.0 | 5.0.1 |
| バンドルサイズ | gzip 後 3,776 バイト、圧縮（minify）後 23,530 バイト、バージョン 9.0.0、2026 年 12 月 24 日。JavaScript 側のみで、ネイティブコードは含みません | gzip 後 23,285 バイト、圧縮（minify）後 83,954 バイト、バージョン 5.0.1、2026 年 12 月 25 日 |
| 週間ダウンロード数 | 344,870、2026 年 12 月 16 日～2026 年 12 月 22 日（[出典](https://api.npmjs.org/downloads/point/last-week/@capacitor-community/sqlite)） | 220、2026 年 12 月 16 日～2026 年 12 月 22 日（[出典](https://api.npmjs.org/downloads/point/last-week/strata-storage)） |

どちらのサイズも、2026 年 12 月 24 日に私たちが測りました。esbuild 0.28.2 で、メインの入り口全体を minify し、ピア依存を除いて gzip した結果です。
