---
description: "ネットワークが切れている間の書き込みを Strata Storage で IndexedDB にため、冪等性キーを付けて送り直し、サーバーがそれぞれの書き込みをちょうど一度だけ適用するようにする。"
---

# オフライン対応のサンプル

Strata は、ネットワークが使えない間もローカルの下書きを保持できます。その下書きをサーバーに送る手順は、アプリ側で決めるものです。クライアントが送信待ちの書き込みを消してよいのは、サーバーが冪等性キーを受け取り、成功の HTTP ステータスを返した後です。

## 範囲を限った書き込みの送信待ち {#a-bounded-write-outbox}

このブラウザー向けのサンプルは、送信待ちの書き込みをそれぞれ別の IndexedDB のキーに保存します。送り直しの間に新しい書き込みが加わっても、今の待ち行列は上書きされません。`/api/notes` は自分のエンドポイントに置き換え、同じ `Idempotency-Key` の値が繰り返し届いたら、サーバーが同じ操作として扱うようにしてください。

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();

type PendingNote = {
  id: string;
  title: string;
};

async function queueNote(title: string): Promise<string> {
  const id = crypto.randomUUID();
  await storage.set(`outbox:${id}`, { id, title } satisfies PendingNote, {
    storage: 'indexedDB',
  });
  return id;
}

async function replayNotes(): Promise<void> {
  const keys = await storage.keys(/^outbox:/, { storage: 'indexedDB' });

  for (const key of keys) {
    const note = await storage.get<PendingNote>(key, { storage: 'indexedDB' });
    if (!note) continue;

    try {
      const response = await fetch('/api/notes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': note.id,
        },
        body: JSON.stringify({ title: note.title }),
      });
      if (!response.ok) continue;
      await storage.remove(key, { storage: 'indexedDB' });
    } catch {
      // Keep the write for a later retry after a network error.
    }
  }
}

window.addEventListener('online', () => { void replayNotes(); });
```

`replayNotes()` は、アプリの起動時と復帰時にも呼んでください。`online` イベントが知らせるのは、接続できるかもしれないということだけで、リクエストは失敗することがあります。`Idempotency-Key` の重複を除かないサーバーでは、再試行の後にメモが二重にできることがあります。サーバー側にその取り決めがなければ、この方法は使わないでください。同じ送信待ちのキーを 2 つのタブが同時に送り直せる場合は、タブの間の調整も必要です。

## Service Worker のレスポンスのキャッシュ {#service-worker-response-cache}

Service Worker は、ブラウザーの Cache API で HTTP のレスポンスをキャッシュできます。Strata の Cache アダプターは `window` が必要で、Service Worker の中では動きません。

```javascript
// In a service worker, for same-origin GET requests you choose to cache.
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' ||
      new URL(event.request.url).origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open('app-responses-v1');
    const cached = await cache.match(event.request);
    if (cached) return cached;

    const response = await fetch(event.request);
    if (response.ok) await cache.put(event.request, response.clone());
    return response;
  })());
});
```

キャッシュしてよい経路は、意図して選んでください。キャッシュしたレスポンスは古いことがあり、このサンプルに古いものを追い出す決まりはありません。Strata のデータには、ブラウザーのページに合ったアダプターを使い、再読み込みの後の読み取り経路を試してください。
