---
title: "Strata Storage のインストール"
sidebar_position: 2
topics: [installation, capacitor]
description: "Node 24.13 以降で Strata Storage 5.0.1 をインストールし、ブラウザーでの書き込みを確かめ、必要に応じてフレームワーク連携、Capacitor アダプター、Firebase を加える。"
---

# インストール

Strata Storage 5.0.1 は、ツールチェーンに Node 24.13 以降が必要で、ESM で配布されます。コアのパッケージに実行時の依存はありません。フレームワーク、Firebase、Capacitor との連携は任意のサブパスのインポートで、それぞれに必要なピア依存があります。ネイティブのプラグインは Capacitor 9 に対応しています。保守しているのは 5.x で、4.x 以前の新しいリリースはもうありません。4.x から移る場合は、先に[移行ガイド](./migration.md#from-4x-to-50)を読んでください。

## パッケージを追加する {#add-the-package}

```bash
yarn add strata-storage
```

ほかのパッケージマネージャーでは、いつもの追加コマンドを使ってください。ブラウザー用のコアの入り口は `strata-storage` です。

## ブラウザーでの書き込みを確かめる {#verify-a-browser-write}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('installation-check', 'ready', { storage: 'memory' });
const result = await storage.get<string>('installation-check', {
  storage: 'memory',
});
console.log(result); // ready
```

`defineStorage()` は標準のウェブアダプターを登録し、最初に使うときに初期化します。メモリでの確認は、長く残るストレージを求めずに、ブラウザーのページで動きます。その後、アプリで使うアダプターで[クイックスタート](./quick-start.md)を実行してください。

## フレームワーク連携は必要なときだけ加える {#add-a-framework-binding-only-when-needed}

パッケージは `strata-storage/react`、`strata-storage/vue`、`strata-storage/angular` をエクスポートしています。対応するフレームワークのピア依存をアプリにインストールし、[連携のサンプル](./examples/README.md)に沿って進めてください。基本の `defineStorage()` の呼び出しに、フレームワークのプロバイダーやプラグインは要りません。

## Capacitor アダプターは Capacitor アプリにだけ加える {#add-capacitor-adapters-only-in-a-capacitor-app}

任意のピア依存 `@capacitor/core` をアプリのパッケージマネージャーでインストールし、パッケージをインストールした後にネイティブプロジェクトを同期します。ネイティブの保存先を選ぶ前に、アダプターを登録してください。

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage();
await registerCapacitorAdapters(storage);
await storage.set('device-setting', 'ready', { storage: 'preferences' });
const result = await storage.get<string>('device-setting', {
  storage: 'preferences',
});
```

このコードには、動いている Capacitor の iOS または Android アプリが必要です。ブラウザーのタブでは、登録の補助関数はネイティブのアダプターを加えずに戻ります。アプリの再起動後の読み取りも含めて、[実機での検証の手順](./guides/platforms/device-verification.md)を実行してください。Secure アダプターはプラットフォームのストレージを使いますが、生体認証の画面のオプションはありません。このパッケージのためだけに Face ID の使用目的の文を加えないでください。

## 任意の Firebase 連携 {#optional-firebase-integration}

`firebase` のピア依存は、アプリで [Firebase 連携](./guides/platforms/firebase.md)を使うときだけインストールしてください。その準備と認証は、アプリの側で受け持ちます。コアのパッケージに、ホスト型のアカウントや、端末間の自動の同期はありません。

## 暗号化のパスワード {#encryption-passwords}

暗号化のパスワードを、ブラウザー用の `.env` ファイルやコンパイルされる設定に入れないでください。ビルドツールが、公開される JavaScript に埋め込むことがあります。暗号化した書き込みには、暗号化をオンにしたインスタンス**と**、ユーザーの入力など実行時の適切な流れで渡すパスワードの両方が必要です。正確なオプションと、復旧への影響は[暗号化ガイド](./guides/features/encryption.md)をご覧ください。サーバーの秘密の値は、サーバーにだけ置きます。

## トラブルシューティング {#troubleshooting}

- 「No available storage adapters」は、たいてい、手動で作った `new Strata()` のインスタンスに登録済みのアダプターがないことを意味します。標準のブラウザー用の一式には `defineStorage()` を使うか、アダプターを明示して登録してください。
- 普通のブラウザーのページから、ネイティブのアダプターは選べません。Capacitor での登録と、端末の実行環境を確かめてください。
- パスワードがないために暗号化した書き込みがエラーを投げるなら、アプリの流れの中でパスワードを渡してください。エラーを無効にしたり、固定のパスワードをバンドルに入れたりしないでください。

そのほかのエラーは[トラブルシューティング](./reference/troubleshooting.md)をご覧ください。
