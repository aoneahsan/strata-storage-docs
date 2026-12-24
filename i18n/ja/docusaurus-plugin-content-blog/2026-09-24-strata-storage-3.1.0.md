---
slug: strata-storage-3-1-0
title: "Strata Storage 3.1.0"
date: 2026-09-24
description: "Strata Storage 3.1.0 は importRawSync を加えます。ほかのものが書いた localStorage や sessionStorage の項目を 1 つ、Strata の形式に取り込みます。同じリリースの修正も紹介します。"
---

importRawSync は、ほかのものが書いた localStorage や sessionStorage の項目を 1 つ取り込みます。sessionStorage のキーには、また接頭辞が付きます（ISSUE-13）。

<!-- truncate -->

## 追加 {#added}

- **`importRawSync(rawKey, key, options)`**：正確な物理的なキーで指定した、ほかのものが書いた `localStorage` / `sessionStorage` の項目を 1 つだけ strata のキーに取り込み、元を削除します。このライブラリ以外が書いたデータ（strata を使う前の zustand のストア、直接の `setItem`）のための移行手段で、自動の経路はこうしたデータを意図して取り込みません。生の文字列はそのまま保たれます。`key` に既存の値があればそちらが優先され、何も移りません。ZTools の 22 個の zustand のストアを strata に移す作業で見つかりました。

## 修正 {#fixed}

- **`sessionStorage` のキーに接頭辞が付いていませんでした**（ISSUE-13）。3.0.0 のドキュメントは、両方のウェブの領域を `strata:` の下に書くと説明していましたが、`SessionStorageAdapter` のコンストラクターは接頭辞の既定値を `''` にして、共有の既定値を上書きしていました。今は `DEFAULT_WEB_KEY_PREFIX` を使います。接頭辞のない既存のラッパーのキーは、読み取り時に自動で移ります。

これまでの変更は[変更履歴](/reference/changelog)に、インストールは `yarn add strata-storage@3.1.0` で。

シグネチャ、戻り値、`null` を返す場合は、[`importRawSync()` のリファレンス](/api/core/strata#importrawsync)にあります。
