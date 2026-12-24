---
title: "Strata Storage への移行"
sidebar_label: "概要"
description: "localForage、Dexie.js、@capacitor/preferences と、ほか 9 つのストレージライブラリから Strata Storage へ移るための手順と、日付付きの事実。"
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# Strata Storage への移行

下の各ガイドは、ライブラリの呼び出しを `storage.set()` などに対応づけ、今あるデータのコピー方法を示し、移るべきでない場合も書いています。もっと狭い用途なら、元のライブラリのほうがよい選択であることも少なくありません。

手順はどれも同じです。古いライブラリの隣に Strata をインストールし、フラグの下で一度だけコピーし、実際のキーを読み戻し、後のリリースで古いライブラリを外します。こうすれば、ロールバックしてもデータが見つかります。

| ライブラリ | どんなものか | 最終確認日 |
|---|---|---|
| [localForage](./localforage.md) | ブラウザー向けの非同期のキーと値のストア。IndexedDB または WebSQL に書き込み、localStorage に切り替わります。API は localStorage に似ています。 | 2026 年 12 月 24 日 |
| [idb-keyval](./idb-keyval.md) | IndexedDB の上の、Promise を使うとても小さなキーと値のストア。get、set、del と、いくつかの一括処理の関数があります。 | 2026 年 12 月 24 日 |
| [Dexie.js](./dexie.md) | スキーマ、クエリ、一括操作を備えた IndexedDB のラッパーライブラリ。Dexie Cloud という有料の同期サービスも選べます。 | 2026 年 12 月 24 日 |
| [store2](./store2.md) | localStorage と sessionStorage の小さなラッパー。JSON の処理、namespace、ページを開いている間だけの領域を加えます。 | 2026 年 12 月 24 日 |
| [@capacitor/preferences](./capacitor-preferences.md) | 文字列の小さなキーと値のストアのための、Capacitor の公式プラグイン。iOS では UserDefaults、Android では SharedPreferences、ウェブでは localStorage を使います。 | 2026 年 12 月 24 日 |
| [capacitor-secure-storage-plugin](./capacitor-secure-storage-plugin.md) | 文字列の秘密の値を iOS キーチェーンと、Keystore を使う Android の SharedPreferences に保存する、コミュニティの Capacitor プラグイン。 | 2026 年 12 月 24 日 |
| [@aparajita/capacitor-secure-storage](./aparajita-capacitor-secure-storage.md) | iOS キーチェーン（iCloud キーチェーンの同期は任意）と、Android では Android KeyStore の鍵で AES-GCM 暗号化したアプリのファイルにキーと値を安全に保存する、Capacitor 9 のプラグイン。 | 2026 年 12 月 24 日 |
| [@capacitor-community/sqlite](./capacitor-community-sqlite.md) | ネイティブと Electron の SQLite データベースのための、コミュニティの Capacitor プラグイン。ネイティブでは SQLCipher の暗号化、ウェブでは jeep-sqlite による層があります。 | 2026 年 12 月 24 日 |
| [@ionic/storage](./ionic-storage.md) | localForage の上に作られた、Ionic のキーと値のストレージ。IndexedDB と localStorage はそのまま、SQLite は追加のドライバーで、暗号化は Ionic Secure Storage で使えます。 | 2026 年 12 月 24 日 |
| [idb](./idb.md) | IndexedDB の API を Promise と使いやすさの改善でなぞった、新しいブラウザー向けの小さなライブラリ。 | 2026 年 12 月 24 日 |
| [unstorage](./unstorage.md) | UnJS の、どこでも使えるキーと値の層。メモリ、ファイルシステム、ブラウザーのストレージ、Capacitor Preferences、データベース、クラウドのオブジェクトストアのドライバーをつなげます。 | 2026 年 12 月 24 日 |
| [js-cookie](./js-cookie.md) | Cookie とその属性を読み書き、削除するための、クライアント側の小さな JavaScript API。 | 2026 年 12 月 24 日 |

各ガイドの事実は、そのライブラリ自身のページと npm レジストリから取り、それぞれに出典と日付を添えています。メインサイトの[比較ページ](https://stratastorage.aoneahsan.com/compare)では、同じ事実を並べて見られます。
