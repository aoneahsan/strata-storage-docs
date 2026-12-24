---
slug: strata-storage-4-0-1
title: "Strata Storage 4.0.1"
description: "Strata Storage 4.0.1 は、Capacitor 9 のアプリ向けに、開発用と Android のデモのツールチェーンを更新します。ストレージの API とデータ形式は変わりません。"
date: 2026-12-03
authors:
  - name: Strata Storage team
    title: Contributors to the package
---

## Strata Storage 4.0.1 の変更点 {#what-changed-in-strata-storage-401}

Strata Storage 4.0.1 は、Capacitor 9 のアプリ向けに、開発用と Android のデモのツールチェーンを更新します。ストレージの API とデータ形式は変わりません。Android Gradle Plugin は 9.5.3、Gradle は 9.9.3、Google Services は 4.6.0、AndroidX WebKit は 1.18.0 になりました。

<!-- truncate -->

Android ライブラリのビルドは、lint のエラーがあると失敗するようになりました。デモのリリースはリソースを縮小するので、lint のレポートが完了します。実行時の依存はこれまでどおりゼロで、Capacitor 9 のピア依存の範囲も変わりません。アプリが Capacitor 8 を使っているなら、3.x のまま使えますが、3.x に新しいリリースはありません。

Capacitor 9 のアプリを更新するには：

```bash
yarn add strata-storage@4.0.1
```

リリースの記録は、[完全な変更履歴](https://stratastorage-docs.aoneahsan.com/reference/changelog/)をご覧ください。

Capacitor 9 の準備そのものは、[Capacitor ガイド](https://stratastorage-docs.aoneahsan.com/guides/platforms/capacitor/)、続いて[実機での検証](https://stratastorage-docs.aoneahsan.com/guides/platforms/device-verification/)に沿って進めてください。
