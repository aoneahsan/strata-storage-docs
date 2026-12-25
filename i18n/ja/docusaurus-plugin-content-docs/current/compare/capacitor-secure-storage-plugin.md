---
title: "capacitor-secure-storage-plugin から"
sidebar_label: "capacitor-secure-storage-plugin から"
description: "SecureStoragePlugin の呼び出しを Strata Storage の secure アダプターに置き換え、秘密の値を端末上でコピーする方法と、そのアダプターの制限。"
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# capacitor-secure-storage-plugin からの移行

このプラグインの仕事は 1 つ、文字列の秘密の値をキーチェーンと Keystore を使う設定ストレージに保存することです。アプリが保存するのがそれだけなら、使い続けてください。安全な保存先がほかの保存先と並び、すべてを同じ呼び方にしたくなったら切り替えどきです。

## `{ value }` をほどく {#unwrapping--value-}

| capacitor-secure-storage-plugin | Strata Storage |
|---|---|
| `SecureStoragePlugin.set({ key, value })` | `storage.set(key, value, { storage: 'secure' })` |
| `SecureStoragePlugin.get({ key })` は `{ value }` を返す | `storage.get(key, { storage: 'secure' })` は値を返す |
| `SecureStoragePlugin.remove({ key })` | `storage.remove(key, { storage: 'secure' })` |
| `SecureStoragePlugin.keys()` は `{ value }` を返す | `storage.keys(undefined, { storage: 'secure' })` は配列を返す |
| `SecureStoragePlugin.clear()` | `storage.clear({ storage: 'secure' })` |

こちらでは、存在しないキーの `get()` は `null` を返します。プラグインのリジェクトを捕まえてキーがないことを判定しているなら、その確認を変えてください。

## 端末上でコピーする {#copy-on-the-device}

```ts
import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

export const storage = defineStorage();

export async function moveSecrets(): Promise<void> {
  await registerCapacitorAdapters(storage);
  if (await storage.get<boolean>('moved:secure-plugin', { storage: 'secure' })) return;
  const { value: keys } = await SecureStoragePlugin.keys();
  for (const key of keys) {
    const { value } = await SecureStoragePlugin.get({ key });
    await storage.set(key, value, { storage: 'secure' });
  }
  await storage.set('moved:secure-plugin', true, { storage: 'secure' });
}
```

コピーを試すときに、これらの値をログに出さないでください。インストール後に `npx cap sync` を実行しないと、ネイティブモジュールがプロジェクトに届きません。

## 先に読んでおきたい制限 {#limits-to-read-first}

`secure` アダプターは、キーチェーンのアクセス条件、生体認証の必須化、認証の画面を提供しません（[secure アダプター](../api/adapters/capacitor/secure.md)）。また、ネイティブ専用です。ブラウザーでの実行では試せないので、[それぞれの端末](../guides/platforms/device-verification.md)で読み取りを確かめ、その後のリリースで初めて `SecureStoragePlugin.clear()` を使ってプラグインの項目を消してください。

## README から見たプラグイン {#the-plugin-per-its-readme}

2026 年 12 月 24 日の README と npm の記載によります。5 つの行は「確認したページに記載なし」です。プラグインのページが触れていないだけで、できるかどうかは分かりません。[capacitor-secure-storage-plugin をご自身で確認](https://github.com/martinkasa/capacitor-secure-storage-plugin)するか、[並べて比較したページ](https://stratastorage.aoneahsan.com/compare/capacitor-secure-storage-plugin)をご覧ください。

| 保存先または機能 | capacitor-secure-storage-plugin | Strata Storage |
|---|---|---|
| localStorage | 一部。ウェブでは値を base64 にして localStorage に保存。README はブラウザーに安全なストレージはないと記載（[出典](https://github.com/martinkasa/capacitor-secure-storage-plugin/blob/master/README.md)、2026 年 12 月 24 日） | はい |
| IndexedDB | 確認したページに記載なし | はい |
| sessionStorage | 確認したページに記載なし | はい |
| Cookie | 確認したページに記載なし | はい |
| 保存先としての URL パラメーター | 確認したページに記載なし | はい |
| iOS キーチェーン | はい（[出典](https://github.com/martinkasa/capacitor-secure-storage-plugin/blob/master/README.md)、2026 年 12 月 24 日） | はい |
| Android の安全なストレージ（Keystore 使用） | はい（[出典](https://github.com/martinkasa/capacitor-secure-storage-plugin/blob/master/README.md)、2026 年 12 月 24 日） | はい |
| ネイティブの設定ストレージ（UserDefaults / SharedPreferences） | 確認したページに記載なし | はい |
| ウェブとネイティブの保存先を 1 つの API で | 一部。安全な保存先だけの 1 つの API で、文字列の値のみ（[出典](https://github.com/martinkasa/capacitor-secure-storage-plugin/blob/master/README.md)、2026 年 12 月 24 日） | はい |
| 実行時の依存なし | はい。@capacitor/core はピア依存（[出典](https://registry.npmjs.org/capacitor-secure-storage-plugin/latest)、2026 年 12 月 24 日） | はい |

| パッケージの情報 | capacitor-secure-storage-plugin | Strata Storage |
|---|---|---|
| ライセンス | MIT（[出典](https://registry.npmjs.org/capacitor-secure-storage-plugin/latest)） | MIT（[出典](https://registry.npmjs.org/strata-storage/latest)） |
| npm のバージョン | 0.15.0 | 5.0.1 |
| バンドルサイズ | gzip 後 657 バイト、圧縮（minify）後 1,424 バイト、バージョン 0.15.0、2026 年 12 月 24 日。JavaScript 側のみで、ネイティブコードは含みません | gzip 後 23,285 バイト、圧縮（minify）後 83,954 バイト、バージョン 5.0.1、2026 年 12 月 25 日 |
| 週間ダウンロード数 | 360,708、2026 年 12 月 16 日～2026 年 12 月 22 日（[出典](https://api.npmjs.org/downloads/point/last-week/capacitor-secure-storage-plugin)） | 220、2026 年 12 月 16 日～2026 年 12 月 22 日（[出典](https://api.npmjs.org/downloads/point/last-week/strata-storage)） |

どちらのサイズも、2026 年 12 月 24 日に私たちが測りました。esbuild 0.28.2 で、メインの入り口全体を minify し、ピア依存を除いて gzip した結果です。
