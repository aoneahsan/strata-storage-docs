---
title: "把已获同意的分析事件排入队列"
topics: [examples, analytics]
description: "用 Strata Storage 保存少量待发送的分析事件，直到你的端点接收：记录事件、重放待发队列，然后查询并清除本地记录。"
---

# 把已获同意的分析事件排入队列

Strata Storage 是本地的键值层，不是分析服务。你可以用它保存少量待发送的事件，直到你自己的端点接收它们。只有在用户给出你的产品所要求的同意之后才收集，并且不要把敏感的值放进事件属性。

- [记录事件](#record)
- [重放待发队列](#replay)
- [查询和清除本地记录](#query)

<a id="record"></a>
## 📝 记录事件 {#record}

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

事件存储的是路径，而不是带查询参数的完整 URL。7 天的 TTL 限制了本地队列的大小；在送达之前过期的事件会丢失。请根据产品的隐私政策和运营需要选择保留时间。

<a id="replay"></a>
## 📤 重放待发队列 {#replay}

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

`/api/analytics` 是你自己的端点。它在接收事件之前，必须校验事件、确认已获同意，并按操作 ID 去重。如果返回失败的 HTTP 状态，事件会留在队列中。请在服务器上汇总计数和图表；在客户端扫描本地事件，不能代表所有用户。

<a id="query"></a>
## 🔎 查询和清除本地记录 {#query}

```typescript
const docsViews = await storage.query<PageEvent>({
  name: 'page_view',
  path: '/docs',
}, { storage: 'indexedDB' });

// When consent is withdrawn, stop tracking and clear this local outbox.
await storage.clear({ storage: 'indexedDB', prefix: 'event:' });
```

`query()` 可以匹配 `name` 和 `path`，因为这两个字段都在存储的值里。结果只是这个浏览器的本地记录。如果你的应用还把事件发送给其他服务，撤回同意时也必须涵盖那些途径。
