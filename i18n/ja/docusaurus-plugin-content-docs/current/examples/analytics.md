---
title: "同意を得た解析イベントをためる"
topics: [examples, analytics]
description: "自分のエンドポイントが受け取るまで、小さな解析イベントの送信待ちを Strata Storage に置く：イベントの記録、再送、ローカルの記録の検索と削除。"
---

# 同意を得た解析イベントをためる

Strata Storage はローカルのキーと値の層で、アクセス解析のサービスではありません。自分のエンドポイントがイベントを受け取るまで、小さな送信待ちの置き場として使えます。製品に必要な同意をユーザーから得た後にだけ集め、取り扱いに注意が要る値はイベントのプロパティに入れないでください。

- [イベントを記録する](#record)
- [送信待ちを送り直す](#replay)
- [ローカルの記録を検索、削除する](#query)

<a id="record"></a>
## 📝 イベントを記録する {#record}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ namespace: 'analytics-example' });

type PageEvent = {
  id: string;
  name: 'page_view';
  path: string;
  occurredAt: number;
};

async function trackPageView(hasConsent: boolean): Promise<void> {
  if (!hasConsent) return;

  const event: PageEvent = {
    id: crypto.randomUUID(),
    name: 'page_view',
    path: window.location.pathname,
    occurredAt: Date.now(),
  };
  await storage.set(`event:${event.id}`, event, {
    storage: 'indexedDB',
    ttl: 7 * 24 * 60 * 60 * 1000,
  });
}
```

イベントに保存するのはパスで、クエリパラメーター付きの完全な URL ではありません。7 日の TTL がローカルの待ち行列の上限になり、送る前に期限が切れたイベントは失われます。保存期間は、製品のプライバシーポリシーと運用の必要に合わせて決めてください。

<a id="replay"></a>
## 📤 送信待ちを送り直す {#replay}

```typescript
async function sendPendingEvents(): Promise<void> {
  const keys = await storage.keys(/^event:/, { storage: 'indexedDB' });

  for (const key of keys) {
    const event = await storage.get<PageEvent>(key, { storage: 'indexedDB' });
    if (!event) continue;

    try {
      const response = await fetch('/api/analytics', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': event.id,
        },
        body: JSON.stringify(event),
      });
      if (response.ok) await storage.remove(key, { storage: 'indexedDB' });
    } catch {
      // Keep the event for a later attempt.
    }
  }
}
```

`/api/analytics` は自分のエンドポイントです。受け取る前に、イベントを検証し、同意を確かめ、操作 ID の重複を除く必要があります。HTTP ステータスが失敗なら、イベントは待ち行列に残ります。件数の集計やグラフはサーバーで行ってください。クライアントでローカルのイベントを調べても、全ユーザーのことは分かりません。

<a id="query"></a>
## 🔎 ローカルの記録を検索、削除する {#query}

```typescript
const docsViews = await storage.query<PageEvent>({
  name: 'page_view',
  path: '/docs',
}, { storage: 'indexedDB' });

// When consent is withdrawn, stop tracking and clear this local outbox.
await storage.clear({ storage: 'indexedDB', prefix: 'event:' });
```

`name` と `path` はどちらも保存した値の中にあるので、`query()` で照合できます。結果は、このブラウザーのローカルの記録だけです。ほかのサービスにもイベントを送っているなら、同意の取り消しはそちらにも及ぶ必要があります。
