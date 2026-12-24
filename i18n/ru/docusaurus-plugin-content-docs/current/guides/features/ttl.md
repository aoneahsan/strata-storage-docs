---
title: "Руководство по сроку действия"
topics: [ttl, expiry]
description: "Срок действия ключей в Strata Storage: относительный TTL, точная дата или скользящий срок, просмотр и изменение срока ключа и настройка очистки."
---

# Руководство по сроку действия (TTL)

`ttl` — длительность в миллисекундах. `expireAt` — дата `Date` или абсолютная отметка времени в миллисекундах от начала эпохи. Чтение истёкшего ключа возвращает `null`.

## Быстрый старт {#quick-start}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  ttl: { autoCleanup: true, cleanupInterval: 60_000 },
});

await storage.set('draft', { title: 'First draft' }, {
  ttl: 3_600_000,
});
const draft = await storage.get<{ title: string }>('draft');
```

`defineStorage()` регистрирует веб-адаптеры и инициализируется при первом обращении. В приложении Capacitor вызовите `registerCapacitorAdapters(storage)`, прежде чем выбирать нативный адаптер.

## Опции срока действия {#expiration-options}

```typescript
await storage.set('short_cache', data, { ttl: 300_000 });
await storage.set('daily_cache', data, {
  expireAt: new Date('2027-01-01T00:00:00Z'),
});
await storage.set('active_session', data, {
  ttl: 1_800_000,
  sliding: true,
});
```

`sliding: true` продлевает срок элемента при обращении. `expireAfter` — псевдоним **абсолютного** `expireAt`, оставленный для обратной совместимости; для длительности от текущего момента используйте `ttl`.

## Просмотр и изменение срока {#inspect-and-change-expiry}

```typescript
const remainingMs = await storage.getTTL('short_cache');
await storage.extendTTL('short_cache', 60_000);
const expiring = await storage.getExpiring(300_000);
await storage.persist('short_cache');
const removed = await storage.cleanupExpired();
```

Для ключа без срока `getTTL()` возвращает `null`. `extendTTL()` требует, чтобы ключ существовал. `persist()` снимает срок. `getExpiring()` возвращает ключи и значения `expiresIn` в запрошенном окне. `cleanupExpired()` возвращает число удалённых. Метода `setTTL()` у публичного экземпляра `Strata` нет; если нужен новый срок, запишите значение ещё раз с новым `ttl` или `expireAt`.

## Настройка очистки {#cleanup-configuration}

`StrataConfig.ttl` принимает `defaultTTL`, `cleanupInterval`, `autoCleanup`, `batchSize`, `slidingTTL` и `onExpire`. Интервал очистки по умолчанию — 60 секунд; `autoCleanup: false` отключает периодическую очистку. При чтении значение всё равно может считаться истёкшим.

## См. также {#see-also}

- [Справочник API TTL](../../api/features/ttl.md)
- [Приёмы кэширования](../patterns/caching.md)
