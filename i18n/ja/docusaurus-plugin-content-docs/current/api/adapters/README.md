---
description: "Strata Storage のアダプターを比較：それぞれが値をどこに保存し、どのプラットフォームで読めるか、そして選ぶ前に確かめたい機能の限界。"
---

# ストレージアダプター

Strata Storage は、さまざまな保存先に同じキーと値の操作を用意します。値がどこに置かれ、どのプラットフォームで読めるかは、選んだアダプターで決まります。

## アダプター一覧 {#adapter-map}

| アダプター | 動作する場所 | 保存するもの | セットアップ |
|---|---|---|---|
| [Memory](./web/memory.md) | JavaScript の実行環境 | 一時的な値。再読み込みで消える | 既定のウェブ用セットに含まれる |
| [LocalStorage](./web/localstorage.md) | ブラウザーのページ | 1 つのオリジンの永続的な値 | 既定のウェブ用セットに含まれる |
| [SessionStorage](./web/sessionstorage.md) | ブラウザーのページ | 1 つのタブのセッションの値 | 既定のウェブ用セットに含まれる |
| [IndexedDB](./web/indexeddb.md) | ブラウザーのページ | 永続的なキーと値のデータ | 既定のウェブ用セットに含まれる |
| [Cookies](./web/cookies.md) | ブラウザーのページ | ブラウザーの Cookie に入る小さな値 | 既定のウェブ用セットに含まれる |
| [Cache](./web/cache.md) | ブラウザーのページ | Cache API に保存する、JSON にできるキーと値のデータ | 既定のウェブ用セットに含まれる |
| [URL](./web/url.md) | ブラウザーのページ | クエリまたはハッシュに入る、共有できる小さな UI の状態 | `URLAdapter` を明示的に登録 |
| [Preferences](./capacitor/preferences.md) | Capacitor の iOS/Android | ネイティブアプリの設定値 | Capacitor アダプターを登録 |
| [Secure](./capacitor/secure.md) | Capacitor の iOS/Android | Keychain または Android Keystore の暗号化を通した値 | Capacitor アダプターを登録 |
| [SQLite](./capacitor/sqlite.md) | Capacitor の iOS/Android | ネイティブの SQLite に保存するキーと値のデータ | Capacitor アダプターを登録 |
| [Filesystem](./capacitor/filesystem.md) | Capacitor の iOS/Android | キーごとに 1 つの JSON ファイル | Capacitor アダプターを登録 |

ブラウザーの容量の上限、ネイティブストレージの限度、遅延は、ブラウザー、端末、データの大きさ、操作によって変わります。この表は容量や性能を約束するものではありません。リリースするすべてのプラットフォームで読み取り経路をテストしてください。ネイティブアダプターには、引き続き[実機での検証](../../guides/platforms/device-verification.md)が必要です。

## アダプターを選ぶ {#choose-an-adapter}

`defineStorage()` は標準のブラウザー用セットを登録し、最初の操作で初期化します。`storage` オプションを明示しない場合、Strata は設定された `defaultStorages` を順に試し、登録済みで使える最初のアダプターを使います。速度、信頼性、容量でアダプターを順位付けすることはありません。

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await storage.set('draft', { title: 'Working copy' });
const draft = await storage.get<{ title: string }>('draft');
```

特定のアダプターを使うには、その名前を指定します。フォールバックのリストは、指定した順に試されます。

```typescript
await storage.set('draft', { title: 'Working copy' }, { storage: 'indexedDB' });
await storage.set('session-note', 'editing', {
  storage: ['sessionStorage', 'memory'],
});
```

`preferences`、`secure`、`sqlite`、`filesystem` を選ぶ前に、ネイティブアダプターを登録してください。

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const nativeStorage = defineStorage();
await registerCapacitorAdapters(nativeStorage);
await nativeStorage.set('device-setting', 'on', { storage: 'preferences' });
```

ネイティブの例には、Capacitor の実行環境と実機での検証が必要です。Secure アダプターはプラットフォームの機能を使いますが、Strata の公開オプションは生体認証を要求せず、ハードウェアに支えられた鍵も約束しません。ブラウザーでのテストを、ネイティブの動作の証明として扱わないでください。

## 機能の境界 {#capability-boundary}

Strata の API が用意するのはキーと値の操作です。IndexedDB アダプターと SQLite アダプターはそれぞれの下にあるストレージシステムを使いますが、Strata は `storage` を通してネイティブデータベースのトランザクション、インデックス、生の SQL を公開しません。それらが必要なときは、プラットフォームの API を直接使ってください。Cache アダプターが保存するのは JSON にできる値で、`Request`/`Response` オブジェクトや Service Worker のリクエストキャッシュではありません。その用途には、ブラウザーの Cache API を直接使ってください。

`storage.getCapabilities(name)` は、アダプターが登録された後に、そのアダプターが宣言している機能を返します。機能のフラグはアダプターのインターフェイスを説明するもので、実行時に使えるかの確認や、書き込みと読み戻しのテストの代わりにはなりません。

独自のアダプターの実装と登録は[カスタムアダプターガイド](../../guides/advanced/custom-adapters.md)に、任意の Firebase アダプターは [Firebase ガイド](../../guides/platforms/firebase.md)に沿って進め、セットアップの後に明示的に選んでください。
