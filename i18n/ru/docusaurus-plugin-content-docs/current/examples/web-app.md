---
description: "Strata Storage в веб-приложениях: SPA, PWA, офлайн-приложение, многостраничный сайт, магазин и панель, а аутентификация и платежи остаются на сервере."
---

# Примеры для веб-приложений

В этих примерах Strata Storage хранит клиентское состояние «ключ — значение». Аутентификацией, платежами и общими записями по-прежнему владеет сервер.

## Одностраничное приложение (SPA) {#single-page-application-spa}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  namespace: 'my-web-app',
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await storage.set('draft:123', { title: 'First pass' }, {
  storage: 'indexedDB',
});
const draft = await storage.get<{ title: string }>('draft:123', {
  storage: 'indexedDB',
});
```

Решения о доступе оставьте серверу. Значение в локальном хранилище не доказывает, что пользователь вошёл.

## Прогрессивное веб-приложение (PWA) {#progressive-web-app-pwa}

Текущему адаптеру Cache в Strata нужен `window` браузера, поэтому внутри service worker он недоступен. Для кэширования запросов и ответов используйте в worker Cache API браузера напрямую, а Strata — на странице, для данных приложения.

```typescript
// In the page, not the service worker:
const storage = defineStorage({ namespace: 'pwa-drafts' });
await storage.set('draft', draft, { storage: 'indexedDB' });
```

## Приложение, которое начинает с офлайна {#offline-first-app}

```typescript
async function loadDraft(id: string) {
  const cached = await storage.get(`draft:${id}`, {
    storage: 'indexedDB',
  });
  if (!navigator.onLine) return cached;

  const response = await fetch(`/api/drafts/${encodeURIComponent(id)}`);
  if (!response.ok) return cached;
  const current = await response.json();
  await storage.set(`draft:${id}`, current, { storage: 'indexedDB' });
  return current;
}
```

Это чтение из кэша. Для записи без сети приложению нужны собственная очередь, постоянные идентификаторы операций и идемпотентность на сервере; один сохранённый черновик сам потом не синхронизируется.

## Многостраничное приложение {#multi-page-application}

```typescript
const storage = defineStorage({ namespace: 'site-preferences' });
await storage.set('theme', 'dark', { storage: 'localStorage' });
```

Страницы одного источника могут читать настройку через одно пространство имён. В общих областях веб-хранилища по умолчанию добавляется физический префикс `strata:`.

## Пример интернет-магазина {#e-commerce-example}

Черновик корзины может лежать локально, пока покупатель не войдёт в аккаунт или не начнёт оформление:

```typescript
const storage = defineStorage({ namespace: 'cart-draft' });
await storage.set('items', cartItems, { storage: 'localStorage' });
```

Цену, наличие, скидки и состояние платежа сервер должен рассчитать заново. Никогда не берите сумму к оплате из локальной корзины.

## Приложение с панелью данных {#dashboard-application}

```typescript
const storage = defineStorage({
  namespace: 'dashboard-ui',
  sync: { enabled: true, storages: ['localStorage'] },
});

await storage.set('layout', layout, { storage: 'localStorage' });
```

`sync` — это настройка экземпляра, а не опция отдельного вызова `set()`. Для данных панели, общих для пользователей, источником истины остаётся сервер.

## Оптимизация производительности {#performance-optimization}

Храните в Strata данные, а не исполняемый JavaScript. Модули загружайте обычным импортом браузера и кэшируйте только сериализуемые результаты, когда от этого есть польза:

```typescript
const module = await import('./report-view.js');
const result = module.calculate(reportInput);
await storage.set('report-summary', result, {
  storage: 'indexedDB',
  ttl: 300_000,
});
```

## См. также {#see-also}

- [Пример для Capacitor](./capacitor-app.md)
- [Руководство по веб-платформе](../guides/platforms/web.md)
- [Приёмы для состояния сессии](../guides/patterns/sessions.md)
