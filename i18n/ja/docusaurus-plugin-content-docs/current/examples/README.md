---
description: "必要に応じて分けた Strata Storage のサンプル：基本の呼び出し、暗号化や TTL などの機能、ウェブとネイティブのプラットフォーム、フレームワーク連携、実践的なパターン。"
---

# Strata Storage のサンプル

Strata Storage をさまざまな場面で使う、実践的なサンプルを集めています。

## 基本のサンプル {#basic-examples}

- [基本の使い方](./basic-usage.md) - かんたんな get/set の操作
- [設定](./configuration.md) - さまざまな設定オプション
- [エラー処理](./error-handling.md) - ストレージのエラーの扱い方

## 機能のサンプル {#feature-examples}

- [暗号化](./encryption.md) - 安全なデータ保存
- [圧縮](./compression.md) - データ圧縮のサンプル
- [TTL/期限切れ](./ttl-expiration.md) - 自動で期限が切れるデータ
- [タブ間の同期](./cross-tab-sync.md) - 複数タブの同期
- [クエリ](./queries.md) - 高度なデータ検索
- [移行](./migrations.md) - データ移行のサンプル

## プラットフォームのサンプル {#platform-examples}

- [ウェブアプリ](./web-app.md) - ブラウザーでの使い方
- [React Native](./react-native.md) - 対応範囲と代わりの方法
- [Capacitor アプリ](./capacitor-app.md) - Capacitor プラグインの使い方
- [Ionic アプリ](./ionic-app.md) - Ionic フレームワークとの連携

## フレームワークのサンプル {#framework-examples}

- [React フック](./react-hooks.md) - React 連携の使い方
- [Vue コンポーザブル](./vue-composables.md) - Vue 3 との連携
- [Angular サービス](./angular-services.md) - Angular との連携

## 高度なサンプル {#advanced-examples}

- [複数の保存先](./multi-storage.md) - 複数の種類のストレージを使う
- [性能の最適化](./performance.md) - 速さのための最適化
- [オフライン対応](./offline-support.md) - オフラインを前提にしたアプリ作り
- [データの同期](./data-sync.md) - バックエンドとの同期

## 実践的な例 {#real-world-examples}

- [ユーザー認証](./user-auth.md) - サーバーが管理するセッションとローカルの UI の状態
- [ショッピングカート](./shopping-cart.md) - EC サイトのカート管理
- [フォームの保存](./form-persistence.md) - フォームの途中経過を保存
- [キャッシュの管理](./cache-management.md) - API レスポンスのキャッシュ
- [アクセス解析](./analytics.md) - 解析データの保存

## サンプルを実行する {#running-examples}

完全なコードを載せたページもあれば、アプリの流れの一部だけを示し、自分のデータ、サーバー、フレームワークの準備が必要なページもあります。まずは、検証済みのブラウザーでの保存と読み取りから始めてください。

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('draft', 'First pass');
const draft = await storage.get<string>('draft');
```

完全なアプリは、リポジトリの[デモアプリ](https://github.com/aoneahsan/strata-storage/tree/main/example-apps/demo-app)をご覧ください。
