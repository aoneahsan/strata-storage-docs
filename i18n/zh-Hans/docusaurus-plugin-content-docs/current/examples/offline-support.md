---
description: "网络中断时用 Strata Storage 把写入排进 IndexedDB 队列，之后用幂等键重放，让服务器对每次写入恰好执行一次。"
---

# 离线支持示例

网络不可用时，Strata 可以保留本地草稿。把草稿发送给服务器属于应用层协议：服务器必须接受幂等键，并返回成功的 HTTP 状态，客户端才能删除排队的写入。

## 有上限的待发写入队列 {#a-bounded-write-outbox}

这个浏览器示例把每个排队的写入放在各自的 IndexedDB 键下。重放期间新增写入，不会覆盖当前队列。请把 `/api/notes` 换成你自己的端点，并让服务器把重复的 `Idempotency-Key` 值当作同一个操作。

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

应用启动和恢复运行时也要调用 `replayNotes()`。`online` 事件只表示可能已经联网，请求仍可能失败。如果服务器不按 `Idempotency-Key` 去重，重试之后可能产生重复的笔记，所以没有这项服务器约定时，不要使用这种写法。如果同一个排队的键可能在两个标签页中同时重放，多个标签页的写入也需要协调。

## Service worker 响应缓存 {#service-worker-response-cache}

Service worker 可以通过浏览器的 Cache API 缓存 HTTP 响应。Strata 的 Cache 适配器需要 `window`，不能在 service worker 中运行。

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

请有意识地选择可以缓存的路由。缓存的响应可能是陈旧的，而且这个示例没有淘汰策略。对于 Strata 数据，请使用适合浏览器页面的适配器，并在重新加载后测试读取路径。
