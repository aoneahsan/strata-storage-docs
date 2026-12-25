---
title: "@capacitor/preferences から移行する"
sidebar_label: "@capacitor/preferences から"
description: "Capacitor Preferences の呼び出しを Strata Storage の preferences アダプターに置き換え、値の文字列化をやめ、既存のキーを端末上でコピーする方法。"
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# @capacitor/preferences からの移行

`@capacitor/preferences` は、文字列の値を UserDefaults、SharedPreferences、ウェブでは `localStorage` に保存します。文字列の設定がいくつかあるだけなら、これがいちばん簡単な選択で、Capacitor チームが保守しています。設定が複数の保存先の 1 つになったとき、または `JSON.stringify` を書くのにうんざりしたときが、切り替えどきです。

## `{ key }` で包まない設定の呼び出し {#preferences-calls-without-the--key--wrapper}

| @capacitor/preferences | Strata Storage |
|---|---|
| `Preferences.set({ key, value })` | `storage.set(key, value, { storage: 'preferences' })` |
| `Preferences.get({ key })` は `{ value }` を返す | `storage.get(key, { storage: 'preferences' })` は値を返す |
| `Preferences.remove({ key })` | `storage.remove(key, { storage: 'preferences' })` |
| `Preferences.keys()` は `{ keys }` を返す | `storage.keys(undefined, { storage: 'preferences' })` は配列を返す |
| `Preferences.clear()` | `storage.clear({ storage: 'preferences' })` |

値は文字列でなくてもかまいません。オブジェクトを入れれば、オブジェクトのまま戻ります。

## 準備とコピー {#setup-and-copy}

ネイティブのアダプターは実行時に登録します。パッケージのインストール後に `npx cap sync` も必要です。実行しないと、ネイティブモジュールが iOS と Android のプロジェクトに届きません。

```ts
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const target = Capacitor.isNativePlatform() ? 'preferences' : 'localStorage';

export const storage = defineStorage({ defaultStorages: [target, 'memory'] });

export async function moveFromPreferences(): Promise<void> {
  await registerCapacitorAdapters(storage);
  if (await storage.get<boolean>('moved:preferences')) return;
  const { keys } = await Preferences.keys();
  for (const key of keys) {
    const { value } = await Preferences.get({ key });
    if (value !== null) await storage.set(key, value);
  }
  await storage.set('moved:preferences', true);
}
```

これは、それぞれの値を元の文字列のままコピーします。JSON を保存していたなら、文字列化を引きずらないように、先に `JSON.parse` を呼んでください。

どちらも UserDefaults や SharedPreferences に入るとはいえ、古いキーと新しいキーが同じ項目だと思い込まないでください。コピーしてから、読み戻して確かめます。

## 端末で確かめる {#check-it-on-a-device}

ブラウザーでの実行で試されるのは `localStorage` で、ネイティブの経路ではありません。古いデータの入ったビルドをインストールし、新しいビルドに更新して、移したキーを iOS と Android の両方で読み取ってください（[実機での検証](../guides/platforms/device-verification.md)）。プラグインは後のリリースで外します。

## Capacitor のドキュメントの記載 {#what-the-capacitor-docs-say}

2026 年 12 月 24 日に、Capacitor のドキュメントのページと npm レジストリで確認しました。IndexedDB、sessionStorage、Cookie、URL、iOS キーチェーン、Android の安全なストレージには触れていないため、その行は省いています。[@capacitor/preferences をご自身で確認](https://capacitorjs.com/docs/apis/preferences)するか、[並べて比較したページ](https://stratastorage.aoneahsan.com/compare/capacitor-preferences)をご覧ください。

| 保存先または機能 | @capacitor/preferences | Strata Storage |
|---|---|---|
| localStorage | 一部。PWA として動くときのフォールバックで、直接は選べません（[出典](https://capacitorjs.com/docs/apis/preferences)、2026 年 12 月 24 日） | はい |
| ネイティブの設定ストレージ（UserDefaults / SharedPreferences） | はい（[出典](https://capacitorjs.com/docs/apis/preferences)、2026 年 12 月 24 日） | はい |
| ウェブとネイティブの保存先を 1 つの API で | 一部。プラットフォームごとに 1 つの保存先、文字列の値のみの 1 つの API。ローカルデータベースとしての使用は想定していないとページに記載（[出典](https://capacitorjs.com/docs/apis/preferences)、2026 年 12 月 24 日） | はい |
| 実行時の依存なし | はい。@capacitor/core はピア依存（[出典](https://registry.npmjs.org/@capacitor/preferences/latest)、2026 年 12 月 24 日） | はい |

| パッケージの情報 | @capacitor/preferences | Strata Storage |
|---|---|---|
| ライセンス | MIT（[出典](https://registry.npmjs.org/@capacitor/preferences/latest)） | MIT（[出典](https://registry.npmjs.org/strata-storage/latest)） |
| npm のバージョン | 9.0.3 | 5.0.1 |
| バンドルサイズ | gzip 後 807 バイト、圧縮（minify）後 1,641 バイト、バージョン 9.0.3、2026 年 12 月 24 日。JavaScript 側のみで、ネイティブコードは含みません | gzip 後 23,285 バイト、圧縮（minify）後 83,954 バイト、バージョン 5.0.1、2026 年 12 月 25 日 |
| 週間ダウンロード数 | 1,887,294、2026 年 12 月 16 日～2026 年 12 月 22 日（[出典](https://api.npmjs.org/downloads/point/last-week/@capacitor/preferences)） | 220、2026 年 12 月 16 日～2026 年 12 月 22 日（[出典](https://api.npmjs.org/downloads/point/last-week/strata-storage)） |

どちらのサイズも、2026 年 12 月 24 日に私たちが測りました。esbuild 0.28.2 で、メインの入り口全体を minify し、ピア依存を除いて gzip した結果です。
