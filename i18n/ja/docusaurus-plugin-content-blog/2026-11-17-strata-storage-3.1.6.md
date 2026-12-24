---
slug: strata-storage-3-1-6
title: "Strata Storage 3.1.6"
description: "Strata Storage 3.1.6 では、オンにするまで、暗号化、圧縮、同期のコードがバンドルに入りません。圧縮（minify）後で約 11 kB の分です。API は変わりません。"
date: 2026-11-17
authors:
  - name: Strata Storage team
    title: Contributors to the package
---

[暗号化](/guides/features/encryption)、[圧縮](/guides/features/compression)、[同期](/guides/features/sync)をオフにしているストアに、そのコードが入らなくなりました。

<!-- truncate -->

`Strata` は、この 3 つのマネージャーを `initialize()` の間に、設定でその機能をオンにしているときだけ読み込むようになりました。圧縮（minify）後のコードで約 11 kB の分です。このパッケージを使うあるアプリでは、最初の読み込みが gzip 後で 3.3 kB 減りました。API と実行時の動作は変わらず、3 つのマネージャーはこれまでどおりエクスポートされています。

変更履歴をもとに、2026 年 12 月 24 日に書きました。今のバージョンは[変更履歴](/reference/changelog)をご覧ください。
