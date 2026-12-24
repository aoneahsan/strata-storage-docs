---
slug: /ai
sidebar_label: "AI エージェント向け"
sidebar_position: 99
title: "AI エージェントと LLM 向け"
keywords: [AI, LLM, agent, integration, strata-storage, machine-readable, recipes]
description: "AI コーディングエージェントのための、1 ページにまとめた strata-storage の案内：入り口、すべてのアダプターと任意の機能、フレームワーク連携、レシピ、よく使う API。"
---

# AI エージェントと LLM 向け

このページは、AI コーディングエージェント（Claude Code、Cursor、Copilot など）のために、`strata-storage` の情報を 1 画面に詰めた案内です。サイト全体を読まなくても、組み込む先のプロジェクトの必要に合ったアダプターと機能を選び、**どんな**プロジェクトにもパッケージを組み込めるようにしています。

> **パッケージ：** `strata-storage` · 今のメジャーバージョンは **5.x** · MIT · **実行時の依存ゼロ**。インストール：`npm i strata-storage`（または `yarn add strata-storage`）。Node 24.13 以降。

> 機械で読むための資料：[`/llms.txt`](https://stratastorage-docs.aoneahsan.com/llms.txt)（目次）と [`/llms-full.txt`](https://stratastorage-docs.aoneahsan.com/llms-full.txt)（一度に取り込めるよう、ドキュメント全体を 1 つのファイルにつなげたもの）。npm パッケージの中にも [`AI-INTEGRATION-GUIDE.md`](https://www.npmjs.com/package/strata-storage) が入っています。

## Strata Storage とは {#what-it-is}

多くの保存先を 1 つにまとめた、**非同期と同期**のキーと値の API です。ウェブ（localStorage、IndexedDB、Cookie、Cache API、メモリ、URL）、Capacitor を通したモバイルのネイティブ（Preferences、Keychain/Keystore、SQLite、Filesystem）、任意のリモート（Firebase）に対応します。**実行時の依存はゼロ**で、フレームワーク、ネイティブ、Firebase は任意のピア依存です。機能（暗号化、圧縮、TTL、クエリ、同期、整合性と復旧）は自分でオンにするもので、どの保存先でも組み合わせられます。

## 入り口（インポートの一覧） {#entry-points-import-map}

| インポート | 内容 |
|--------|----------|
| `strata-storage` | `Strata`、`defineStorage`、すべてのウェブアダプター、`URLAdapter`、機能の補助関数。 |
| `strata-storage/default` | すぐ使える `storage` インスタンスと `ensureInitialized`。 |
| `strata-storage/capacitor` | `PreferencesAdapter`, `SecureAdapter`, `SqliteAdapter`, `FilesystemAdapter`. |
| `strata-storage/firebase` | `enableFirebaseSync`, `isFirebaseAvailable`. |
| `strata-storage/react` | `createStrataHooks`（プロバイダー不要）と `<StrataProvider>`。 |
| `strata-storage/vue` | `createStrataComposables` + `StrataPlugin`. |
| `strata-storage/angular` | `provideStrata` / `StrataService`（RxJS）。 |

## アダプター（`{ storage: '...' }` で選ぶ） {#adapters-pick-by--storage--}

| `storage` | プラットフォーム | 同期 API | 変更の監視 | クエリ | 使う場面 |
|-----------|----------|-----------|------------|-----------|----------|
| `memory` | すべて | ✅ | ✅ | ✅ | テスト、一時的なキャッシュ |
| `localStorage` | ウェブ | ✅ | ✅ | ✅ | 長く残す小さなデータ |
| `sessionStorage` | ウェブ | ✅ | ✅ | ✅ | セッションごとのデータ |
| `indexedDB` | ウェブ | ❌ | ❌ | ✅ | 大きなデータ、構造化したデータ |
| `cookies` | ウェブ | ✅ | ❌ | ✅ | サーバーから読める小さなデータ |
| `cache` | ウェブ | ❌ | ❌ | ✅ | オフライン用のアセット、大きな Blob |
| `url` | ウェブ | ✅ | ✅ | ✅ | URL で共有できる UI の状態 |
| `preferences` | Capacitor | ❌ | ❌ | ✅ | ネイティブのかんたんな設定 |
| `secure` | Capacitor | ❌ | ❌ | ✅ | 秘密の値（Keychain/Keystore） |
| `sqlite` | Capacitor | ❌ | ❌ | ✅ | 構造化したデータ、複数のストア（`database`+`table`） |
| `filesystem` | Capacitor | ❌ | ❌ | ✅ | ドキュメント形の値 |
| `firestore` | Firebase | ❌ | ✅ | ✅ | 端末やユーザーをまたぐドキュメントの同期 |
| `realtime` | Firebase | ❌ | ✅ | ❌ | 遅延の少ない共有の状態 |

同期 API のあるアダプターは `getSync/setSync/...` に対応し、残りは非同期だけです。[アダプターのリファレンス](./api/adapters/README.md)をご覧ください。

`defineStorage()` は、**`url` を除く**ウェブのアダプターを自動で登録します。`{ storage: 'url' }` を使う前に、`storage.registerAdapter(new URLAdapter())` を呼んでください（クラスは `strata-storage` からインポートします）。ネイティブのアダプターには `registerCapacitorAdapters()` が、`firestore`/`realtime` には `enableFirebaseSync()` が必要です。

## 機能（自分でオンにし、どの保存先でも組み合わせられる） {#features-opt-in-compose-on-any-backend}

| 機能 | オンにする方法 |
|---------|-------------|
| 暗号化 | `encryption: { enabled, password, algorithm }` の設定、または操作ごとの `{ encrypt: true, encryptionPassword }` |
| 圧縮 | `{ compress: true }`（アルゴリズムは `'lz'`） |
| TTL / 期限 | `{ ttl: ms }`; `getTTL`/`extendTTL`/`persist` |
| クエリ | `query(condition)` が、保存した値のフィールド名だけで照合（MongoDB 風の演算子） |
| タグ | `{ tags: [...] }` で値をグループにし、`clear({ tags })` で絞り込む（タグは `query()` では検索できません） |
| タブ間の同期 | `sync: { enabled: true, storages: ['localStorage'] }` |
| 端末間の同期 | `enableFirebaseSync(storage, config)` |
| 整合性と復旧 | `{ integrity, durableWrites, mirror, autoBackup }`; `snapshot()`/`restore()` |
| namespace | `namespace`（設定または操作ごと）でキーを分ける |

暗号化（2.7.0）：`AES-GCM`（既定、AEAD）または `AES-CBC`（Encrypt-then-MAC で認証）。PBKDF2 の反復回数は既定で 600,000 回です。[暗号化 API](./api/features/encryption.md) をご覧ください。

## フレームワーク連携（プロバイダー不要） {#framework-bindings-provider-free}

```ts
// React
import { createStrataHooks } from 'strata-storage/react';
export const { useStorage } = createStrataHooks(defineStorage());

// Vue
import { createStrataComposables } from 'strata-storage/vue';
export const { useStorage } = createStrataComposables(defineStorage());

// Angular
import { provideStrata } from 'strata-storage/angular'; // providers: [provideStrata(defineStorage())]
```

## レシピ {#recipes}

**ウェブアプリ：長く残る高速な保存先**
```ts
import { defineStorage } from 'strata-storage';
export const storage = defineStorage({ defaultStorages: ['indexedDB', 'localStorage'] });
await storage.set('cart', items);
```

**モバイルの安全な値（Capacitor）**
```ts
import { defineStorage } from 'strata-storage';
import { SecureAdapter } from 'strata-storage/capacitor';
const storage = defineStorage();
storage.registerAdapter(new SecureAdapter());
await storage.set('token', jwt, { storage: 'secure' });
```

**端末間の同期（Firebase）**
```ts
import { enableFirebaseSync } from 'strata-storage/firebase';
await enableFirebaseSync(storage, { apiKey, authDomain, projectId, appId, firestore: true });
await storage.set('profile', data, { storage: 'firestore' });
```

**暗号化した、期限付きの秘密の値**
```ts
await storage.set('otp', code, { encrypt: true, encryptionPassword: pw, ttl: 300_000 });
```

**保存した値を検索する**（条件は、保存した値のフィールド名だけで照合します）
```ts
const rows = await storage.query({ status: 'active', score: { $gte: 10 } });
// => Array<{ key: string; value: T }>
```

## パッケージと連絡先 {#package--contact}

- **ドキュメント：** <https://stratastorage-docs.aoneahsan.com> · **メインサイト：** <https://stratastorage.aoneahsan.com> · **npm：** <https://www.npmjs.com/package/strata-storage>
- **Strata Storage チーム**が ❤️ を込めて開発し、[Ahsan Mahmood](https://aoneahsan.com) が保守しています。
- 質問、不具合、組み込みの相談：**aoneahsan@gmail.com**

> エージェント向けの注意：ブラウザーでの暗号化は `crypto.subtle` を使うため、**安全なコンテキスト**（HTTPS または localhost）が必要です。`getSync`/`setSync` は、非同期専用のアダプターや、暗号化または圧縮した値に対してエラーを投げます。その場合は非同期の API を使ってください。

## よく使う API {#most-used-api}

`get<T>` · `set<T>` · `remove` · `has` · `keys` · `clear` · `query<T>` · `subscribe` · `getSync`/`setSync`/… · `snapshot`/`restore` · `getTTL`/`extendTTL`/`persist` · `cleanupExpired` · `registerAdapter`。完全なシグネチャ：[コア API](./api/core/strata.md)

## 関連項目 {#see-also}

- [インストール](./installation.md) · [クイックスタート](./quick-start.md) · [設定](./configuration.md)
- [Capacitor](./guides/platforms/capacitor.md) · [Firebase](./guides/platforms/firebase.md)
- [変更履歴](./reference/changelog.md)
