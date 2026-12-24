---
title: "Очередь событий аналитики с согласием"
topics: [examples, analytics]
description: "Держите небольшую очередь событий аналитики в Strata Storage, пока их не примет ваш сервер: запишите событие, отправьте очередь, просмотрите и очистите записи."
---

# Очередь событий аналитики с согласием

Strata Storage — локальный слой «ключ — значение», а не служба аналитики. В нём можно держать небольшую очередь событий, пока их не примет ваш собственный сервер. Собирайте события только после согласия, которого требует ваш продукт, и не кладите в их свойства чувствительные значения.

- [Запись события](#record)
- [Отправка очереди](#replay)
- [Просмотр и очистка локальных записей](#query)

<a id="record"></a>
## 📝 Запись события {#record}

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

В событии хранится путь, а не полный URL с параметрами запроса. TTL в 7 дней ограничивает локальную очередь; событие, которое истекло до отправки, теряется. Срок хранения выбирайте по политике конфиденциальности продукта и своим рабочим потребностям.

<a id="replay"></a>
## 📤 Отправка очереди {#replay}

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

`/api/analytics` — ваш собственный адрес. Прежде чем принять событие, он должен проверить его и наличие согласия и отсеять повторы по идентификатору операции. Если HTTP-статус говорит об ошибке, событие остаётся в очереди. Счётчики и графики считайте на сервере: просмотр локальных событий на клиенте не отражает всех пользователей.

<a id="query"></a>
## 🔎 Просмотр и очистка локальных записей {#query}

```typescript
const docsViews = await storage.query<PageEvent>({
  name: 'page_view',
  path: '/docs',
}, { storage: 'indexedDB' });

// When consent is withdrawn, stop tracking and clear this local outbox.
await storage.clear({ storage: 'indexedDB', prefix: 'event:' });
```

`query()` сопоставляет `name` и `path`, потому что оба поля лежат в сохранённом значении. Результат — только локальные записи этого браузера. Если приложение отправляет события и другим службам, отзыв согласия должен распространяться и на них.
