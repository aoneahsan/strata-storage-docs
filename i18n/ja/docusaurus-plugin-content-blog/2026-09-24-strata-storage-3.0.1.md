---
slug: strata-storage-3-0-1
title: "Strata Storage 3.0.1"
date: 2026-09-24
description: "Strata Storage 3.0.1 は Android のビルドを直します。今の Android Gradle Plugin を使うアプリで、strata-storage をまた構成できます（ISSUE-12）。API とデータに変更はありません。"
---

Android：今の AGP を使うアプリで、strata-storage をまた構成できるようになりました（ISSUE-12）。

<!-- truncate -->

## 修正 {#fixed}

- **Android：今の AGP を使うアプリが `:strata-storage` の構成に失敗していました**（ISSUE-12）。`android/build.gradle` が参照していた `getDefaultProguardFile('proguard-android.txt')` は、`-dontoptimize` を含むため、今の Android Gradle Plugin では構成の時点で拒まれます。そのため、ライブラリが `minifyEnabled false` を設定していても、アプリ全体のビルドが失敗していました。今は、公式の Capacitor プラグインと同じく `proguard-android-optimize.txt` を使います。JavaScript と API に変更はありません。

これまでの変更は[変更履歴](/reference/changelog)に、インストールは `yarn add strata-storage@3.0.1` で。

Android でネイティブのアダプターを準備するなら、[Android ガイド](/guides/platforms/android)をご覧ください。Capacitor プラグインと、各アダプターが使う保存先を説明しています。
