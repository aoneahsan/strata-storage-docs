---
title: "@aparajita/capacitor-secure-storage から"
sidebar_label: "@aparajita/capacitor-secure-storage から"
description: "SecureStorage の呼び出しを Strata Storage の secure アダプターに置き換え、JSON の値をコピーする方法と、iCloud キーチェーン同期のために移らないほうがよい場合。"
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# @aparajita/capacitor-secure-storage からの移行

iCloud キーチェーンの同期や、項目ごとのキーチェーンのアクセス設定を使っているなら、今のままにしてください。Strata の `secure` アダプターにはどちらもなく、コピーしても引き継がれません。それらが不要で、安全な保存先がアプリの使う複数の保存先の 1 つなら、移る意味があります。

## 保存先を名前で指定する安全な呼び出し {#secure-calls-with-the-store-named}

| @aparajita/capacitor-secure-storage | Strata Storage |
|---|---|
| `SecureStorage.set(key, data)` | `storage.set(key, data, { storage: 'secure' })` |
| `SecureStorage.get(key)` | `storage.get(key, { storage: 'secure' })` |
| `SecureStorage.remove(key)` | `storage.remove(key, { storage: 'secure' })` |
| `SecureStorage.keys()` | `storage.keys(undefined, { storage: 'secure' })` |
| `SecureStorage.clear()` | `storage.clear({ storage: 'secure' })` |
| `SecureStorage.setKeyPrefix(prefix)` | 呼び出しごとの `{ namespace }` |

どちらも JSON 形式のデータを受け取るので、値の形を変える必要はありません。

## 端末上でコピーする {#copy-on-the-device}

```ts
import { SecureStorage } from '@aparajita/capacitor-secure-storage';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

export const storage = defineStorage();

export async function moveSecrets(): Promise<void> {
  await registerCapacitorAdapters(storage);
  if (await storage.get<boolean>('moved:aparajita', { storage: 'secure' })) return;
  for (const key of await SecureStorage.keys()) {
    const value = await SecureStorage.get(key);
    if (value !== null) await storage.set(key, value, { storage: 'secure' });
  }
  await storage.set('moved:aparajita', true, { storage: 'secure' });
}
```

古いプラグインでキーの接頭辞や同期のオプションを設定していたなら、これを実行する前に同じものを設定してください。`keys()` が一覧にするのは、今の接頭辞のものだけです。

## ウェブの場合 {#on-the-web}

プラグインの README は、本番のウェブでは使わないようにと書いています。Strata の `secure` アダプターもネイティブ専用です。ウェブ版では、ブラウザーの保存先を選んで[暗号化](../guides/features/encryption.md)をオンにしてください。暗号化にはどこかから渡すパスワードが必要で、バンドルに入れて配ったパスワードは何も守りません。ここは設計として決める必要があります。

後のリリースで古い項目を消す前に、移した値を[それぞれの端末](../guides/platforms/device-verification.md)で確かめてください。

## README と npm の記載内容 {#what-the-readme-and-npm-entry-say}

2026 年 12 月 24 日に、プラグインの README と npm の記載で確認しました。「確認したページに記載なし」とある行は、そのページがどちらとも書いていなかったものです。[@aparajita/capacitor-secure-storage をご自身で確認](https://github.com/aparajita/capacitor-secure-storage)するか、[並べて比較したページ](https://stratastorage.aoneahsan.com/compare/aparajita-capacitor-secure-storage)をご覧ください。

| 保存先または機能 | @aparajita/capacitor-secure-storage | Strata Storage |
|---|---|---|
| localStorage | 一部。ウェブではデバッグ専用に、暗号化せず localStorage に保存。README は本番のウェブで使わないようにと記載（[出典](https://github.com/aparajita/capacitor-secure-storage/blob/main/README.md)、2026 年 12 月 24 日） | はい |
| IndexedDB | 確認したページに記載なし | はい |
| sessionStorage | 確認したページに記載なし | はい |
| Cookie | 確認したページに記載なし | はい |
| 保存先としての URL パラメーター | 確認したページに記載なし | はい |
| iOS キーチェーン | はい（[出典](https://github.com/aparajita/capacitor-secure-storage/blob/main/README.md)、2026 年 12 月 24 日） | はい |
| Android の安全なストレージ（Keystore 使用） | はい（[出典](https://github.com/aparajita/capacitor-secure-storage/blob/main/README.md)、2026 年 12 月 24 日） | はい |
| ネイティブの設定ストレージ（UserDefaults / SharedPreferences） | 確認したページに記載なし | はい |
| ウェブとネイティブの保存先を 1 つの API で | 一部。安全な保存先だけの 1 つの API（[出典](https://github.com/aparajita/capacitor-secure-storage/blob/main/README.md)、2026 年 12 月 24 日） | はい |
| 実行時の依存なし | はい。9.0.0 から @capacitor/core はピア依存（[出典](https://registry.npmjs.org/@aparajita/capacitor-secure-storage/latest)、2026 年 12 月 24 日） | はい |

| パッケージの情報 | @aparajita/capacitor-secure-storage | Strata Storage |
|---|---|---|
| ライセンス | MIT（[出典](https://registry.npmjs.org/@aparajita/capacitor-secure-storage/latest)） | MIT（[出典](https://registry.npmjs.org/strata-storage/latest)） |
| npm のバージョン | 9.0.0 | 5.0.0 |
| バンドルサイズ | gzip 後 1,684 バイト、圧縮（minify）後 5,023 バイト、バージョン 9.0.0、2026 年 12 月 24 日。JavaScript 側のみで、ネイティブコードは含みません | gzip 後 23,101 バイト、圧縮（minify）後 83,615 バイト、バージョン 5.0.0、2026 年 12 月 24 日 |
| 週間ダウンロード数 | 677,217、2026 年 12 月 16 日～2026 年 12 月 22 日（[出典](https://api.npmjs.org/downloads/point/last-week/@aparajita/capacitor-secure-storage)） | 220、2026 年 12 月 16 日～2026 年 12 月 22 日（[出典](https://api.npmjs.org/downloads/point/last-week/strata-storage)） |

どちらのサイズも、2026 年 12 月 24 日に私たちが測りました。esbuild 0.28.2 で、メインの入り口全体を minify し、ピア依存を除いて gzip した結果です。
