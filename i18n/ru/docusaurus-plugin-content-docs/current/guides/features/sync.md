---
title: "Синхронизация между вкладками"
topics: [sync, web]
description: "Сообщайте другим вкладкам браузера об изменении значения в Strata Storage: BroadcastChannel, запасное событие storage для localStorage, настройка и пределы."
---

# Руководство по синхронизации вкладок

Strata Storage может сообщить другой вкладке браузера, что значение изменилось. Основной путь — `BroadcastChannel`. Событие браузера `storage` — запасной вариант для `localStorage`; `sessionStorage` через него в другие вкладки не попадает.

## Быстрый старт {#quick-start}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['localStorage', 'memory'],
  sync: { enabled: true, storages: ['localStorage'] },
});

const unsubscribe = storage.subscribe((change) => {
  if (change.source === 'remote' && change.key === 'draft') {
    // Reload this key into your own UI state.
  }
});

await storage.set('draft', { title: 'First draft' }, {
  storage: 'localStorage',
});

// When the screen or app shell is removed:
unsubscribe();
```

Получив удалённое уведомление, вкладка должна перечитать ключ. Уведомление — это не атомарное слияние двух одновременных записей.

## Конфигурация {#configuration}

```typescript
const storage = defineStorage({
  sync: {
    enabled: true,
    storages: ['localStorage', 'indexedDB'],
    conflictResolution: 'latest',
  },
});
```

`sync` принимает `enabled`, `storages` и `conflictResolution` (`'latest'`, `'merge'` или колбэк). Опции `syncEnabled` для вызова и общего обработчика `onLog` нет. Если ключ должен оставаться локальным, храните его в типе хранилища вне списка синхронизации или в отдельном экземпляре.

## Ограничения {#limits}

- `sessionStorage` ограничен своей вкладкой; не используйте его как запасной вариант между вкладками.
- Событие storage для `localStorage` вызывает запись в другой вкладке, а не в текущей.
- Поведение нативных хранилищ iOS и Android нужно проверять на устройстве; синхронизацию между устройствами это руководство для браузера не доказывает.

## См. также {#see-also}

- [Справочник API синхронизации](../../api/features/sync.md)
- [Руководство по веб-платформе](../platforms/web.md)
- [Локальная корзина](../../examples/shopping-cart.md)
- [Примеры хуков React](../../examples/react-hooks.md)
