---
title: "Срок действия локальных значений"
topics: [examples, ttl]
description: "Примеры срока действия в Strata Storage: относительный, абсолютный и скользящий TTL, просмотр и изменение срока ключа. Это не правило серверной сессии."
---

# Срок действия локальных значений

TTL задаёт сохранённому значению срок действия. После него Strata возвращает `null` и может удалить истёкшие записи из адаптеров. Срок действия — правило локального кэша, а не серверная сессия и не граница доступа.

- [Относительный и абсолютный срок](#expiry)
- [Скользящий срок](#sliding)
- [Просмотр и изменение срока](#inspect)

<a id="expiry"></a>
## ⏱️ Относительный и абсолютный срок {#expiry}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
const options = { storage: 'memory' as const };

await storage.set('preview', { title: 'Working copy' }, {
  ...options,
  ttl: 5 * 60 * 1000,
});

await storage.set('event-data', { count: 3 }, {
  ...options,
  expireAt: Date.now() + 60 * 60 * 1000,
});

const preview = await storage.get<{ title: string }>('preview', options);
// After its expiry, preview is null.
```

`ttl` — длительность в миллисекундах от момента записи. `expireAt` — будущая дата `Date` или отметка времени в миллисекундах от начала эпохи. Прошедшее `expireAt` не создаст срока в будущем; если пример должен работать и через год, задавайте относительное выражение.

<a id="sliding"></a>
## 🔄 Скользящий срок {#sliding}

```typescript
const slidingStorage = defineStorage({
  defaultStorages: ['memory'],
  ttl: {
    defaultTTL: 30 * 60 * 1000,
    slidingTTL: true,
  },
});

await slidingStorage.set('draft', 'In progress', {
  storage: 'memory',
});
const draft = await slidingStorage.get<string>('draft', {
  storage: 'memory',
});
```

При `slidingTTL` и настроенном `defaultTTL` каждое успешное чтение неистёкшего значения обновляет его срок. Одного флага `sliding: true` при записи мало: из него неизвестно, на сколько продлевать срок при следующем чтении.

<a id="inspect"></a>
## 🔎 Просмотр и изменение срока {#inspect}

```typescript
const remainingMs = await storage.getTTL('preview', options);
const soon = await storage.getExpiring(10 * 60 * 1000, options);
for (const item of soon) {
  const key = item.key;
  const expiresInMs = item.expiresIn;
  // Use key and expiresInMs in your UI.
}

await storage.extendTTL('preview', 5 * 60 * 1000, options);
await storage.persist('preview', options);
```

`getTTL()` возвращает `null` для ключа без срока или отсутствующего ключа. `getExpiring()` возвращает `{ key, expiresIn }`, а не `{ key, ttl }`. `extendTTL()` добавляет время к текущему сроку; `persist()` снимает срок, но значение в памяти при перезагрузке всё равно исчезнет. Чтобы удалить истёкшие записи сразу, не дожидаясь чтения или плановой очистки, вызовите `cleanupExpired(options)`.

Настройка и поведение адаптеров описаны в [руководстве по TTL](../guides/features/ttl.md).
