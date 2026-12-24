---
title: "ローカルの送信待ちを同期する"
topics: [examples, sync]
description: "ブラウザーでの書き込みを Strata Storage にため、冪等なサーバーのエンドポイントへ送り直す方法と、バックエンドが受け持つ復旧の範囲（認証と競合）。"
---

# ローカルの送信待ちを同期する

Strata Storage は、送信待ちの書き込みを保持できます。サーバー、競合時の方針、配信の保証は提供しません。バックエンドでは、リクエストを検証し、ユーザーの権限を確かめ、同じ操作 ID が繰り返し届いたら同じ書き込みとして扱う必要があります。

- [ためて送り直す](#outbox)
- [復旧の範囲](#boundaries)

<a id="outbox"></a>
## 🔄 ためて送り直す {#outbox}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ namespace: 'draft-sync' });

type PendingDraft = {
  id: string;
  draftId: string;
  title: string;
};

async function queueDraft(draftId: string, title: string): Promise<string> {
  const id = crypto.randomUUID();
  const pending: PendingDraft = { id, draftId, title };
  await storage.set(`outbox:${id}`, pending, { storage: 'indexedDB' });
  return id;
}

async function replayDrafts(): Promise<void> {
  const keys = await storage.keys(/^outbox:/, { storage: 'indexedDB' });

  for (const key of keys) {
    const pending = await storage.get<PendingDraft>(key, {
      storage: 'indexedDB',
    });
    if (!pending) continue;

    try {
      const response = await fetch('/api/drafts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': pending.id,
        },
        body: JSON.stringify({
          draftId: pending.draftId,
          title: pending.title,
        }),
      });
      if (!response.ok) continue;
      await storage.remove(key, { storage: 'indexedDB' });
    } catch {
      // Keep this write for the next retry.
    }
  }
}
```

`/api/drafts` は、認証を備えた自分のエンドポイントを表します。`Idempotency-Key` の重複を除き、書き込みを受け付けた後にだけ 2xx を返す必要があります。4xx/5xx の応答なら、ローカルの記録は送信待ちのまま残ります。`replayDrafts()` は、起動時、復帰時、再接続したと思われるときに呼んでください。`online` イベントは手がかりにすぎず、リクエストが成功する証拠ではありません。

<a id="boundaries"></a>
## ⚠️ 復旧の範囲 {#boundaries}

操作ごとに保存のキーが分かれているので、送り直しの処理が待ち行列全体を置き換えて、途中で加わった書き込みを消すことはありません。それでも、2 つのタブが同じキーを送り直すことや、サーバーで成功した後、ローカルから消す前にクラッシュすることはあります。どちらも、サーバー側の冪等性で対処できます。同じ下書きが同時に編集される場合は、リビジョンと競合時の方針をサーバーで決めてください。このサンプルでは解決しません。

`query()` が照合するのは復元した値のフィールドで、物理的なキーの名前や `value.*` のパスではありません。送信待ちを探すには `keys(/^outbox:/, { storage: 'indexedDB' })` を使ってください。アカウントのトークンは、このクライアント側の保存先ではなく、サーバーが管理するセッションに置きます。
