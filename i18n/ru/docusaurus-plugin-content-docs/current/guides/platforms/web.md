---
description: "Strata Storage в браузере: готовый экземпляр, изменения между вкладками, работа рядом с service worker, квота хранилища и постоянное хранение данных."
---

# Руководство по веб-платформе

Браузерные адаптеры Strata Storage дают один API «ключ — значение» поверх нескольких хранилищ браузера. Постоянство, квота и доступность по-прежнему зависят от выбранного адаптера.

## Начните с готового экземпляра для браузера {#start-with-a-browser-ready-instance}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await storage.set('draft', { title: 'First pass' });
const draft = await storage.get<{ title: string }>('draft');
```

`defineStorage()` регистрирует память, localStorage, sessionStorage, IndexedDB, cookie и адаптер Cache. Инициализация ленивая. Если опция `storage` не указана, Strata перебирает ваш список `defaultStorages` по порядку и берёт первый доступный зарегистрированный адаптер; самое быстрое хранилище она не измеряет и не выбирает.

Чтобы выбрать хранилище осознанно:

```typescript
await storage.set('setting', 'dark', { storage: 'localStorage' });
await storage.set('temporary', 'editing', { storage: 'memory' });
await storage.set('draft', { title: 'First pass' }, {
  storage: ['indexedDB', 'localStorage'],
});
```

Доступность и квота веб-хранилищ зависят от браузера, его настроек, режима просмотра и устройства. В каждом целевом браузере проверьте, что записанное читается и после перезагрузки. Что хранит каждый адаптер, показано на [карте адаптеров](../../api/adapters/README.md).

## Изменения между вкладками {#cross-tab-changes}

```typescript
const sharedStorage = defineStorage({ sync: { enabled: true } });
const unsubscribe = sharedStorage.subscribe(change => {
  if (change.source === 'remote') {
    // Refresh the affected view from storage.
  }
});

// Call unsubscribe() when this view is removed.
```

Уведомления между вкладками не делают запись атомарной для всех вкладок. Если операцию нельзя выполнить дважды, проводите её через сервер или согласованный протокол.

## Service worker {#service-workers}

Адаптеру Cache в Strata нужен `window`, и он предназначен для данных «ключ — значение», сериализуемых в JSON, на страницах браузера. Это не интерфейс кэша запросов и ответов внутри service worker. Для оболочки приложения или HTTP-ответов в этой области используйте Cache API браузера напрямую:

```javascript
// In a service worker
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open('app-shell-v1');
    await cache.add('/index.html');
  })());
});
```

Выберите для приложения версию кэша и правила обновления. В примере показана только установка: ни запасной офлайн-страницы, ни обновления в нём нет.

## Квота и постоянное хранение {#quota-and-persistent-storage}

```typescript
if (navigator.storage?.estimate) {
  const estimate = await navigator.storage.estimate();
  // Inspect estimate.usage and estimate.quota for this browser.
}
```

`navigator.storage.persist()` — это запрос разрешения у браузера, а не гарантия, что данные IndexedDB или Cache переживут любое действие пользователя. Обрабатывайте неудачную запись и предусмотрите восстановление для важных данных.

Как устроить очередь приложения, показано в [примере работы офлайн](../../examples/offline-support.md). Повторно отправленные операции должен отсеивать сервер.
