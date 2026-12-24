---
description: "Значения JSON в Cache Storage браузера с адаптером cache из Strata Storage: подключение, доступность, имена кэшей и отличие от кэширования запросов."
---

# Адаптер Cache

Храните данные Strata «ключ — значение» в Cache API браузера.

## Подключение {#setup}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  adapters: { cache: { cacheName: 'myapp-data-v1' } },
});

await storage.set('api:/items', { items: ['one', 'two'] }, {
  storage: 'cache',
  ttl: 300_000,
});

const cached = await storage.get<{ items: string[] }>('api:/items', {
  storage: 'cache',
});
```

Адаптер работает со **строковыми ключами и значениями, которые сериализуются в JSON**. Данные он сериализует внутри ответов Cache API; `Request` или `Response` как значение из `storage.get()` вы не получите. Если нужно сопоставление HTTP-запросов или объект `Response`, используйте Cache API браузера напрямую.

## Доступность и поведение {#availability-and-behavior}

Текущему адаптеру нужны `window` и `window.caches`. Он доступен на странице поддерживаемого браузера, но не в глобальной области service worker. Доступность Cache API и квота зависят от браузера и источника. Срок действия значений контролирует TTL в Strata; истёкшее значение не служит запасным устаревшим ответом.

`StrataConfig.adapters.cache` принимает `cacheName`. В `StorageOptions` отдельного вызова флаги сопоставления Cache API, такие как `ignoreSearch`, `ignoreMethod` или `ignoreVary`, не принимаются.

```typescript
const keys = await storage.keys(/^api:/, { storage: 'cache' });
for (const key of keys) {
  await storage.remove(key, { storage: 'cache' });
}
```

## Смотрите также {#see-also}

- [Пример работы офлайн](../../../examples/offline-support.md)
- [Руководство по TTL](../../../guides/features/ttl.md)
