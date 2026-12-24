---
title: "Синхронизация локальной очереди"
topics: [examples, sync]
description: "Копите записи браузера в Strata Storage и отправляйте их на идемпотентный адрес сервера. За что отвечает ваш сервер: аутентификация и разрешение конфликтов."
---

# Синхронизация локальной очереди

Strata Storage может хранить записи, которые ждут отправки. Сервера, правил разрешения конфликтов и гарантии доставки в нём нет. Ваш сервер должен проверить запрос, права пользователя и считать операцию с тем же идентификатором той же самой записью.

- [Очередь и отправка](#outbox)
- [Границы восстановления](#boundaries)

<a id="outbox"></a>
## 🔄 Очередь и отправка {#outbox}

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

`/api/drafts` обозначает ваш собственный адрес с аутентификацией. Он должен отсеивать повторы по `Idempotency-Key` и отвечать 2xx только после того, как принял запись; при ответе 4xx/5xx локальная запись остаётся в очереди. Вызывайте `replayDrafts()` при запуске, возвращении в приложение и возможном восстановлении связи. Событие `online` — подсказка, а не доказательство, что запрос пройдёт.

<a id="boundaries"></a>
## ⚠️ Границы восстановления {#boundaries}

У каждой операции свой ключ хранилища, поэтому отправка не заменяет всю очередь и не стирает записи, добавленные за время цикла. Две вкладки всё равно могут отправить один ключ, а сбой может случиться после успеха на сервере, но до локального удаления. Оба случая закрывает идемпотентность сервера. Для одновременных правок одного черновика задайте на сервере номер ревизии и правила конфликтов; этот пример их не разрешает.

`query()` сопоставляет поля декодированного значения, а не имена физических ключей и не пути `value.*`. Чтобы найти очередь, используйте `keys(/^outbox:/, { storage: 'indexedDB' })`, а токены аккаунта держите в серверной сессии, а не в этом клиентском хранилище.
