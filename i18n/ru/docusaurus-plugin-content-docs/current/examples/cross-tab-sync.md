---
description: "Как держать тему одинаковой во всех вкладках с помощью событий Strata Storage. Уведомление не делает запись атомарной и не синхронизирует сессию входа."
---

# Примеры изменений между вкладками

Strata может сообщить другой вкладке браузера об изменении в поддерживаемом общем адаптере. Уведомление помогает обновить экран, но не делает две одновременные записи атомарными и не синхронизирует сессию вошедшего пользователя.

## Актуальная тема во всех вкладках {#keep-a-theme-view-current}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  sync: { enabled: true, storages: ['localStorage'] },
});

async function applySavedTheme(): Promise<void> {
  const theme = await storage.get<'light' | 'dark'>('theme', {
    storage: 'localStorage',
  });
  document.documentElement.dataset.theme = theme ?? 'light';
}

const unsubscribe = storage.subscribe(change => {
  if (change.key === 'theme' && change.source === 'remote') {
    void applySavedTheme();
  }
});

await applySavedTheme();
await storage.set('theme', 'dark', { storage: 'localStorage' });
// Call unsubscribe() when this view is removed.
```

Вкладка, получившая удалённое событие, перечитывает значение; само событие — не долговечная запись. Проверьте две настоящие вкладки и перезагрузку в целевом браузере.

## Граница аутентификации {#authentication-boundary}

Учётными данными и действительностью сессии пусть управляет ваш сервер или провайдер идентификации. Не кладите токен аутентификации в `localStorage` и не рассылайте его через Strata. Если сессия уже есть на сервере, можно послать несекретную подсказку, чтобы другие вкладки перепроверили её у сервера:

```typescript
const stopSessionHints = storage.subscribe(change => {
  if (change.key === 'session-check' && change.source === 'remote') {
    void refreshSessionFromServer();
  }
});

await storage.set('session-check', Date.now(), {
  storage: 'localStorage',
});
// Call stopSessionHints() when this view is removed.
```

Подсказка не выполняет вход или выход во вкладке. Состояние сессии определяет только ответ сервера.

## Ограничения {#limits}

- Память принадлежит одной странице или процессу, поэтому между вкладками она ничего не передаёт.
- Подписку нужно снимать, когда исчезает её владелец.
- Несколько вкладок, меняющих одно значение, всё равно могут обогнать друг друга. Если важны порядок и уникальность, выполняйте операцию на сервере или используйте другой согласованный протокол.
- Переключателя `syncEnabled` для отдельного вызова в `StorageOptions` нет. Настройте синхронизацию на экземпляре и выбирайте адаптеры осознанно.

Все настройки описаны в [справочнике по синхронизации](../api/features/sync.md).
