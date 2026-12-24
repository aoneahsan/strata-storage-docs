---
title: "React Native の対応"
topics: [react-native, capacitor]
description: "Strata Storage のネイティブアダプターが React Native で動かない理由：Capacitor のプラグインと実行環境に頼っているためです。React Native アプリでの代わりの方法も紹介します。"
---

# React Native の対応

Strata Storage は、React Native 用のストレージアダプターを登録しません。`strata-storage/capacitor` がエクスポートするネイティブのアダプターは、Capacitor のプラグインを使い、Capacitor の実行環境が必要です。React Native アプリの `defaultStorages` で `secure`、`sqlite`、`preferences` を選んでも使えません。

ウェブまたは Capacitor のアプリなら、[Capacitor のサンプル](./capacitor-app.md)と[プラットフォームのガイド](../guides/platforms/capacitor.md)をご覧ください。React Native では、その実行環境向けのアダプターを持つストレージライブラリを使ってください。このパッケージは、React Native との連携や生体認証のオプションをうたっていません。
