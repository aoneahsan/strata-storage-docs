---
description: "Несколько адаптеров в одном экземпляре Strata Storage: цепочка запасных вариантов, адаптер для вызова и платформы и почему неудачная запись не повторяется."
---

# Примеры с несколькими хранилищами

Экземпляр Strata выбирает среди зарегистрированных адаптеров. По списку по умолчанию при инициализации берётся первый доступный; если позже запись не удалась, в другом месте она автоматически не повторяется.

## Цепочка запасных хранилищ {#storage-fallback-chain}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'sessionStorage', 'memory'],
});
await storage.set('draft', { title: 'First pass' });
```

Если вызывающему коду нужен собственный порядок предпочтения, передайте в операцию явный массив:

```typescript
await storage.set('draft', draft, {
  storage: ['indexedDB', 'localStorage'],
});
```

## Операции с конкретным хранилищем {#storage-specific-operations}

```typescript
await storage.set('profile', profile, { storage: 'indexedDB' });
await storage.set('tab', 'details', { storage: 'sessionStorage' });
await storage.set('temporary-filter', filter, { storage: 'memory', ttl: 300_000 });
```

Выбирайте адаптер по тому, сколько должно жить значение и какая нужна квота. `memory` теряется при закрытии страницы, `sessionStorage` ограничен своей вкладкой.

## Хранилище под платформу {#platform-adaptive-storage}

```typescript
import { Capacitor } from '@capacitor/core';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const native = Capacitor.isNativePlatform();
const storage = defineStorage({
  defaultStorages: native
    ? ['sqlite', 'preferences', 'memory']
    : ['indexedDB', 'localStorage', 'memory'],
});
if (native) await registerCapacitorAdapters(storage);
```

Нативным хранилищам нужны регистрация адаптеров и проверка на устройстве. `secure` — не запасной вариант для браузера.

## Перенос между хранилищами {#storage-migration}

```typescript
const keys = await storage.keys(/^draft:/, { storage: 'localStorage' });
for (const key of keys) {
  const value = await storage.get(key, { storage: 'localStorage' });
  if (value === null) continue;
  await storage.set(key, value, { storage: 'indexedDB' });
  const copied = await storage.get(key, { storage: 'indexedDB' });
  if (copied !== null) await storage.remove(key, { storage: 'localStorage' });
}
```

Проверьте миграцию на настоящих данных, прежде чем удалять старый ключ. Чтение, вернувшее не null, ещё не доказывает, что объекты равны; если это важно, добавьте проверку под своё приложение.

## Распределение нагрузки между хранилищами {#storage-load-balancing}

Strata не переносит значения между адаптерами в зависимости от их заполненности. Выбирайте адаптер явно, по правилам квоты и срока хранения вашего приложения.

## Стратегия синхронизации {#storage-sync-strategy}

Для уведомлений между вкладками настройте `sync` и подпишитесь на изменения. Это не атомарное слияние одновременных записей. См. [руководство по синхронизации между вкладками](../guides/features/sync.md).

## Выбор типа хранилища {#storage-type-routing}

```typescript
function storageForKey(key: string): 'indexedDB' | 'memory' {
  return key.startsWith('draft:') ? 'indexedDB' : 'memory';
}

await storage.set(key, value, { storage: storageForKey(key) });
```

Не направляйте значение из браузера в нативный адаптер, который не зарегистрирован, и не считайте локальное хранилище заменой серверной аутентификации.

## См. также {#see-also}

- [Адаптеры хранилищ](../api/adapters/README.md)
- [Руководство по конфигурации](../configuration.md)
