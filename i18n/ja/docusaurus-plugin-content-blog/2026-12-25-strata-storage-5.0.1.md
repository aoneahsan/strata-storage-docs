---
slug: strata-storage-5-0-1
title: "Strata Storage 5.0.1"
description: "暗号化した書き込みが、派生した鍵をすべてメモリに残すことはなくなりました。何の働きもなかった 6 つのオプションは非推奨になりました。"
date: 2026-12-25
authors:
  - name: Strata Storage team
    title: Contributors to the package
---

## Strata Storage 5.0.1 の変更点 {#what-changed-in-strata-storage-501}

暗号化キーのキャッシュに上限を設けました。[暗号化した書き込み](/guides/features/encryption/)は毎回新しいソルトを使うため、そのたびに派生した鍵が増え、ページを閉じるまでメモリに残っていました。今は新しい順に 100 個だけを残します。

<!-- truncate -->

[何の働きもなかったオプション](/configuration/)に、その旨の印を付けました：`native`、最上位の `cache`、`performance`、`debug.logOperations`、`debug.logPerformance`、`sync.interval`。型チェックは今も通り、今も無視されます。次のメジャーバージョンで取り除きます。

`strata-storage/angular` がインポートする `rxjs` を、任意のピア依存として宣言しました。大きなソースファイルを小さく分けました。パッケージがエクスポートするものと動作は同じです。

Capacitor 9 のアプリを更新するには：

```bash
yarn add strata-storage@5.0.1
```

リリースの記録は、[完全な変更履歴](https://stratastorage-docs.aoneahsan.com/reference/changelog/)をご覧ください。
