---
slug: strata-storage-3-1-2
title: "Strata Storage 3.1.2"
date: 2026-10-30
description: "Strata Storage 3.1.2 に API の変更はありません。インストール時のスクリプトをなくし、CLI を bin/ に移し、Android SDK のフォールバックは 36 になりました。その影響を説明します。"
---

API の変更はありません。インストール時のスクリプトをなくし、CLI を bin/ に移し、Android SDK のフォールバックは 36 になりました。

<!-- truncate -->

JavaScript と API に変更はありません。`dist/` は 3.1.1 のものと同等です。

## 削除 {#removed}

- **`postinstall` スクリプト。** パッケージをインストールしても、プロジェクトでは何も実行されなくなりました。以前表示していた準備の手順（Capacitor アプリの `npx cap sync` を含む）は、README のクイックスタートにあります。

## 変更 {#changed}

- **`npx strata-storage` の CLI を `scripts/` から `bin/` に移しました。** コマンドは変わりません。
- **Android：** フォールバックの `compileSdkVersion` と `targetSdkVersion`（アプリが設定していないときだけ使われます）は 36 になりました。アプリ自身の値がこれまでどおり優先されます。
- **ビルドと品質の確認：** 独自のビルドスクリプトを `tsc` と `tsc-alias` に置き換えました。`yarn gates` は、型チェック、lint、ビルドと、ビルド済みの `dist/` に対する Vitest のテスト（ストレージの持ち主の判定と、README のバージョンの行）を実行します。

これまでの変更は[変更履歴](/reference/changelog)に、インストールは `yarn add strata-storage@3.1.2` で。

パッケージと、任意の Capacitor アダプターの今のインストール手順は、[インストールのページ](/installation)にあります。
