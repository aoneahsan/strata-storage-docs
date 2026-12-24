---
title: "同步本地待发队列"
topics: [examples, sync]
description: "把浏览器中的写入排进 Strata Storage 队列，再重放到幂等的服务器端点，并了解后端必须负责的恢复边界：认证和冲突。"
---

# 同步本地待发队列

Strata Storage 可以保存待发送的写入。它不提供服务器、冲突策略或送达保证。你的后端必须校验请求、为用户授权，并把重复的操作 ID 当作同一次写入。

- [排队和重放](#outbox)
- [恢复边界](#boundaries)

<a id="outbox"></a>
## 🔄 排队和重放 {#outbox}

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

`/api/drafts` 代表你自己的、需要认证的端点。它必须按 `Idempotency-Key` 去重，并且只有在接受写入之后才返回 2xx；如果响应是 4xx/5xx，本地记录会留在队列中。请在启动、恢复运行和可能重新联网时调用 `replayDrafts()`。`online` 事件只是提示，不能证明请求会成功。

<a id="boundaries"></a>
## ⚠️ 恢复边界 {#boundaries}

每个操作都有自己的存储键，所以重放不会替换整个队列，也不会抹掉循环期间新增的写入。两个标签页仍可能重放同一个键，也可能在服务器成功之后、本地删除之前崩溃。服务器端的幂等性可以处理这两种情况。对于同一份草稿的并发编辑，请在服务器上定义版本号和冲突策略；这个示例不处理它们。

`query()` 匹配解码后的值的字段，而不是物理键名或 `value.*` 路径。请用 `keys(/^outbox:/, { storage: 'indexedDB' })` 查找待发队列，并把账户令牌放在由服务器掌管的会话中，而不是这个客户端存储里。
