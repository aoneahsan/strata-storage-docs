---
description: "Копите записи в IndexedDB со Strata Storage, пока нет сети, а потом отправляйте их с ключом идемпотентности, чтобы сервер применил каждую ровно один раз."
---

# Примеры работы офлайн

Strata может хранить локальный черновик, пока сети нет. Отправка черновика на сервер — уже протокол приложения: сервер должен принять ключ идемпотентности и вернуть успешный HTTP-статус, прежде чем клиент удалит запись из очереди.

## Ограниченная очередь записей {#a-bounded-write-outbox}

В этом примере для браузера каждая запись очереди лежит под своим ключом IndexedDB. Новая запись, добавленная во время отправки, текущую очередь не перезаписывает. Замените `/api/notes` своим адресом и сделайте так, чтобы сервер считал повторные значения `Idempotency-Key` одной операцией.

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

Вызывайте `replayNotes()` ещё и при запуске приложения и при возвращении в него. Событие `online` говорит лишь о возможном соединении; запрос всё равно может не пройти. Сервер, который не отсеивает повторы по `Idempotency-Key`, после повторной отправки может создать дубликаты заметок, поэтому без такого контракта с сервером этот приём не применяйте. Если пишут несколько вкладок и один ключ очереди может отправиться из двух сразу, им тоже нужна координация.

## Кэш ответов в service worker {#service-worker-response-cache}

Service worker может кэшировать HTTP-ответы через Cache API браузера. Адаптеру Cache в Strata нужен `window`, и в service worker он не работает.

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

Выбирайте маршруты для кэша осознанно. Ответ из кэша может быть устаревшим, а правил вытеснения в этом примере нет. Для данных Strata возьмите адаптер, который подходит странице браузера, и проверьте путь чтения после перезагрузки.
