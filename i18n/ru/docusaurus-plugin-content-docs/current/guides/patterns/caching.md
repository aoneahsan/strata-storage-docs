---
title: "Приёмы кэширования"
topics: [cache, ttl, web]
description: "Кэшируйте значения со Strata Storage: чтение через кэш, свежесть по TTL, сброс при изменении источника, адаптер Cache API и ограничения платформ."
---

# Приёмы кэширования со Strata Storage

У записи кэша должны быть ключ, предел свежести и способ сбросить её, когда источник меняется. Strata Storage даёт операции «ключ — значение» и TTL, а когда значению из кэша можно доверять, решает ваше приложение.

## Приём cache-aside {#cache-aside-pattern}

```typescript
import { defineStorage } from 'strata-storage';

const cache = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

async function getCached<T>(
  key: string,
  fetchFresh: () => Promise<T>,
  ttl: number,
): Promise<T> {
  const cached = await cache.get<T>(key);
  if (cached !== null) return cached;

  const value = await fetchFresh();
  await cache.set(key, value, { ttl });
  return value;
}
```

`defineStorage()` регистрирует веб-адаптеры. Адаптером по умолчанию становится первый доступный из `defaultStorages`. Истёкший ключ читается как `null`, и следующий запрос вызывает `fetchFresh`.

## Сброс кэша {#invalidation}

```typescript
await cache.remove('product:123');

const keys = await cache.keys(/^product:/);
for (const key of keys) {
  await cache.remove(key);
}
```

Если в одном экземпляре Strata зарегистрировано несколько адаптеров и нужен именно этот, передавайте `{ storage: 'indexedDB' }` в каждый вызов. Пространство имён и физический префикс ключа к шаблону сброса кэша не относятся.

## Адаптер Cache API {#cache-api-adapter}

Адаптер `cache` в Strata использует хранилище Cache браузера для **значений под строковыми ключами, сериализуемых в JSON**. Нативные объекты `Request` и `Response` он не сохраняет и не возвращает. Для сопоставления HTTP-запросов и ответов используйте Cache API браузера напрямую или храните в Strata тело ответа как сериализуемое значение.

```typescript
await cache.set('api:/items', { items: ['one', 'two'] }, {
  storage: 'cache',
  ttl: 300_000,
});
```

Адаптер доступен на странице поддерживаемого браузера, где есть `window.caches`; в глобальной области service worker текущая реализация не работает.

## Ограничения платформ {#platform-limits}

Пакет — клиентское хранилище «ключ — значение». Общего серверного кэша и хранилища SQLite для Node в нём нет. В приложении Capacitor зарегистрируйте нативные адаптеры, прежде чем выбирать `sqlite` или `preferences`; см. [руководство по Capacitor](../platforms/capacitor.md).

## См. также {#see-also}

- [Руководство по TTL](../features/ttl.md)
- [Адаптер Cache](../../api/adapters/web/cache.md)
- [Измерение работы хранилища](../../examples/performance.md)
