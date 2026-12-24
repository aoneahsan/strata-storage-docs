---
description: "Кэшируйте данные JSON со Strata Storage, а устаревшее уберёт TTL: кэш со сквозным чтением, сброс группы ключей и проверка, приносит ли кэш пользу."
---

# Примеры управления кэшем

Кэш полезен, только если промах можно восполнить. В этих примерах данные JSON кэшируются в адаптере браузера, а устаревшие записи убирает TTL. Адаптер Cache в Strata хранит данные «ключ — значение», сериализуемые в JSON; это не кэш `Request`/`Response` самого браузера.

## Кэш со сквозным чтением {#read-through-cache}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ namespace: 'api-cache' });

type Profile = { id: string; name: string };

async function getProfile(id: string): Promise<Profile> {
  const key = `profile:${id}`;
  const cached = await storage.get<Profile>(key, { storage: 'indexedDB' });
  if (cached !== null) return cached;

  const response = await fetch(`/api/profiles/${encodeURIComponent(id)}`);
  if (!response.ok) throw new Error('Profile request failed');
  const profile = await response.json() as Profile;

  await storage.set(key, profile, {
    storage: 'indexedDB',
    ttl: 5 * 60 * 1000,
  });
  return profile;
}
```

Адрес и форма ответа принадлежат вашему приложению. Проверьте ответ сервера, прежде чем ему доверять, и покажите ошибку, если не удались сетевое чтение или локальная запись. Профиль из кэша может быть устаревшим, пока не истечёт TTL; выберите TTL под свои данные.

## Сброс группы ключей {#invalidate-a-key-family}

```typescript
await storage.clear({ storage: 'indexedDB', prefix: 'profile:' });
```

`clear()` принимает фильтры, например `prefix`, `pattern` и `olderThan`. Колбэк `filter` он не принимает. Чтобы сначала посмотреть ключи, используйте `storage.keys(/^profile:/, { storage: 'indexedDB' })`.

## Измерение кэша {#measure-your-cache}

В результате `query()` есть `{ key, value }`, но нет метаданных TTL. Сколько сохранённых записей истекло, он сообщить не может. Если этот показатель важен, считайте попадания и промахи в приложении. Примерный размер в байтах даёт `storage.size(true)` — итог по адаптеру; проверьте его в том адаптере и той среде, с которыми выпускаете приложение, а не рассчитывайте на постоянную ёмкость или задержку.

Если в service worker нужно кэшировать HTTP-объекты `Response`, используйте Cache API браузера напрямую. Адаптеру Cache в Strata сейчас нужен `window`, и в области service worker он не работает.
