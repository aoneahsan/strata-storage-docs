---
title: "共有できる UI の状態のための URL アダプター"
sidebar_label: "URL アダプター"
description: "Strata Storage の url アダプターで、共有できる UI の状態をページの URL に保存：クエリとハッシュのモード、ページ移動への反応、オプション、選ぶ場面。"
---
# URL アダプター

ページの URL に状態を保存します。共有でき、ブックマークでき、再読み込みしても残る UI の状態です。

## 概要 {#overview}

URL アダプター（`URLAdapter`、ストレージの種類は `'url'`）は、各キーを URL のパラメーターとして、クエリ文字列（`?strata.tab=pending`）またはハッシュ（`#strata.tab=pending`）に保存します。再読み込みの後も残り、ページ移動でも行き来してほしい、小さくて JSON にできる UI の状態のためのものです。選択中のタブ、フィルター、ページ番号、選択中の項目などです。`2.5.0` で追加されました。

URL へのアクセスはもともと同期型なので、このアダプターは[同期 API](../../core/strata.md#synchronous-api) で使えます。`popstate`（クエリモード）または `hashchange`（ハッシュモード）も監視するため、戻る/進むの操作や URL の手動の編集は、`'remote'` の変更として購読側に通知されます。

### できること {#capabilities}

| 機能 | 対応 |
|---------|---------|
| 永続性 | ❌ なし（URL がある間だけ） |
| 同期 | ✅ あり |
| 変更の監視 | ✅ あり（`popstate` / `hashchange`） |
| 検索 | ✅ あり（キーの走査） |
| 列挙 | ✅ あり |
| 容量 | URL に無理なく入る約 2 KB |
| タブ間 | ❌ なし |
| 暗号化 | ❌ なし |
| トランザクションへの対応 | ❌ なし |

## 使い方 {#usage}

URL アダプターは既定のウェブ用セットに含まれないため、明示的に登録してください。

```typescript
import { defineStorage, URLAdapter } from 'strata-storage';

const storage = defineStorage();
storage.registerAdapter(new URLAdapter());

// Write (no await needed — URL access is synchronous)
storage.setSync('tab', 'pending', { storage: 'url' });
storage.setSync('page', 3, { storage: 'url' });

// Read it back, e.g. on reload
const tab = storage.getSync<string>('tab', { storage: 'url' });

// The async API works too and delegates to the synchronous core
await storage.set('q', 'invoices', { storage: 'url' });
```

## 設定 {#configuration}

登録する前に、アダプターを直接設定します。`StrataConfig.adapters` に `url` フィールドはありません。

```typescript
import { URLAdapter } from 'strata-storage';

const storage = defineStorage();
const url = new URLAdapter();
url.configure({ mode: 'hash', history: 'push' });
storage.registerAdapter(url);
```

### 設定オプション {#configuration-options}

| オプション | 型 | 既定値 | 意味 |
|--------|------|---------|---------|
| `mode` | `'query'` \| `'hash'` | `'query'` | パラメーターをクエリ文字列とハッシュのどちらに保存するか。 |
| `prefix` | `string` | `'strata.'` | 自分のクエリパラメーターとの衝突を避けるため、各パラメーター名に付ける接頭辞。 |
| `history` | `'push'` \| `'replace'` | `'replace'` | 書き込みごとにブラウザーの履歴に項目を追加するか、今の項目を置き換えるか。 |
| `maxLength` | `number` | `2000` | URL 全体の長さに対する、緩やかな警告のしきい値（文字数）。 |

## 機能 {#features}

### ページ移動に反応する {#reacting-to-navigation}

コードの外から URL が変わると、アダプターは変更イベントを出します。ブラウザーの戻る/進むや、アドレスバーの編集がそれにあたります。購読すると、その変更に反応できます。

```typescript
storage.subscribe((change) => {
  if (change.key === 'tab') applyTab(change.newValue);
}, { storage: 'url' });
```

### クエリモードとハッシュモード {#query-vs-hash-mode}

クエリモード（`?strata.tab=...`）は、ページ移動のたびにサーバーに渡るので、SSR で読みたい状態に向いています。ハッシュモード（`#strata.tab=...`）は、状態を完全にクライアント側に置きます。ハッシュの部分がサーバーに送られることはありません。

```typescript
import { defineStorage, URLAdapter } from 'strata-storage';

// Choose one mode for an instance. Query is the default.
const queryStorage = defineStorage();
queryStorage.registerAdapter(new URLAdapter());

// For fragment state, configure a separate adapter before registration.
const hashStorage = defineStorage();
const hashAdapter = new URLAdapter();
hashAdapter.configure({ mode: 'hash' });
hashStorage.registerAdapter(hashAdapter);
```

## 使う場面 {#use-cases}

### 1. 共有できる一覧のフィルター {#1-shareable-list-filters}

```typescript
function applyFilter(status: string, page: number) {
  storage.setSync('status', status, { storage: 'url' });
  storage.setSync('page', page, { storage: 'url' });
}

// On load, restore the filters from the URL so a shared link reproduces the view
const status = storage.getSync<string>('status', { storage: 'url' }) ?? 'all';
const page = storage.getSync<number>('page', { storage: 'url' }) ?? 1;
```

### 2. 再読み込みしても残る選択中のタブ {#2-active-tab-that-survives-reload}

```typescript
function selectTab(tab: string) {
  storage.setSync('tab', tab, { storage: 'url' });
}

window.addEventListener('load', () => {
  selectTab(storage.getSync<string>('tab', { storage: 'url' }) ?? 'overview');
});
```

## 制限 {#limitations}

正しい保存先を選べるように、限界をそのまま書いておきます。

- **長さの限度。** URL には実用上の限度があります（一部のブラウザーとサーバーでは約 2000 文字）。このアダプターは小さくて単純な、JSON にできる状態のためのもので、大量のデータには向きません。`maxLength` を超える書き込みも実行されますが、別のストレージを勧めるデバッグ警告がログに出ます。
- **サーバーから見える。** `'query'` モードでは、データがページ移動のたびにサーバーに送られ、サーバー、プロキシ、リファラーのログに残ります。クライアントだけの状態には `'hash'` モードを使ってください。どちらのモードでも、URL に秘密情報を入れないでください。
- **ブラウザー専用。** ブラウザーの外（SSR/Node）では `isAvailable()` が `false` を返し、アダプターは飛ばされます。
- **長くは残らない。** 状態は URL がある間だけ残ります。永続的なストレージではありません。URL より長く値を残す必要があれば、`localStorage` や IndexedDB と組み合わせてください。
- **暗号化/圧縮なし。** ほかの保存先と同じく、暗号化と圧縮には非同期の経路が必要です。いずれにしても、URL アダプターに大きな値や機密の値を保存することは勧めません。

## 関連項目 {#see-also}

- [ストレージアダプターの概要](../README.md)
- [同期 API](../../core/strata.md#synchronous-api)：`await` なしで URL を読み書きする
- [LocalStorage アダプター](./localstorage.md)：クライアントだけで長く残るストレージ
- [Cookie アダプター](./cookies.md)：サーバーから読める小さなストレージ
