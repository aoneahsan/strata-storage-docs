---
description: "ブラウザーでの Strata Storage：すぐ使えるインスタンスから始め、タブ間の変更を追い、Service Worker と並べて使い、容量の枠とデータの残り方に対処する。"
---

# ウェブプラットフォームのガイド

Strata Storage のブラウザー用アダプターは、ブラウザーのいくつもの保存の仕組みを、1 つのキーと値の API で使えるようにします。データがいつまで残るか、容量の枠、使えるかどうかは、選んだアダプターによって決まります。

## ブラウザーですぐ使えるインスタンスから始める {#start-with-a-browser-ready-instance}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await storage.set('draft', { title: 'First pass' });
const draft = await storage.get<{ title: string }>('draft');
```

`defineStorage()` は、メモリ、localStorage、sessionStorage、IndexedDB、Cookie、Cache のアダプターを登録します。初期化は最初に使うときまで行いません。`storage` オプションを指定しなければ、Strata は `defaultStorages` を順に試し、登録済みで使える最初のアダプターを使います。速さを測って、いちばん速い保存先を選ぶことはしません。

保存先を意図して選ぶには：

```typescript
await storage.set('setting', 'dark', { storage: 'localStorage' });
await storage.set('temporary', 'editing', { storage: 'memory' });
await storage.set('draft', { title: 'First pass' }, {
  storage: ['indexedDB', 'localStorage'],
});
```

ウェブストレージが使えるかどうかと容量の枠は、ブラウザー、ストレージの設定、閲覧モード、端末によって変わります。対象のブラウザーごとに、再読み込みの後の読み戻しも含めて試してください。各アダプターが何を保存するかは、[アダプターの一覧](../../api/adapters/README.md)をご覧ください。

## タブ間の変更 {#cross-tab-changes}

```typescript
const sharedStorage = defineStorage({ sync: { enabled: true } });
const unsubscribe = sharedStorage.subscribe(change => {
  if (change.source === 'remote') {
    // Refresh the affected view from storage.
  }
});

// Call unsubscribe() when this view is removed.
```

タブ間の通知があっても、複数のタブの書き込みはアトミックになりません。二重に実行してはいけない操作には、サーバーか、調整の仕組みを使ってください。

## Service Worker {#service-workers}

Strata の Cache アダプターは `window` が必要で、ブラウザーのページで JSON にできるキーと値のデータを扱うためのものです。Service Worker の中で使う、ブラウザーのリクエストとレスポンスのキャッシュではありません。そこでアプリシェルや HTTP のレスポンスを扱うには、ブラウザーの Cache API を使ってください。

```javascript
// In a service worker
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open('app-shell-v1');
    await cache.add('/index.html');
  })());
});
```

キャッシュのバージョンと更新の方針は、アプリに合わせて決めてください。このサンプルが示すのはインストールの部分だけで、オフライン時のフォールバックや更新の流れはありません。

## 容量の枠と永続ストレージ {#quota-and-persistent-storage}

```typescript
if (navigator.storage?.estimate) {
  const estimate = await navigator.storage.estimate();
  // Inspect estimate.usage and estimate.quota for this browser.
}
```

`navigator.storage.persist()` はブラウザーに許可を求めるもので、ユーザーが何をしても IndexedDB や Cache のデータが残ることを保証するものではありません。書き込みの失敗に対処し、大切なデータには復旧の手段を用意してください。

アプリの送信待ちについては、[オフライン対応のサンプル](../../examples/offline-support.md)をご覧ください。送り直された操作の重複は、サーバーで除く必要があります。
