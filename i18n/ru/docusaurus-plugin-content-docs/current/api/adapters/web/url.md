---
title: "Адаптер URL для состояния интерфейса"
sidebar_label: "Адаптер URL"
description: "Состояние интерфейса в URL страницы, которым можно поделиться, с адаптером url из Strata Storage: режимы query и hash, реакция на навигацию, опции и выбор."
---
# Адаптер URL

Хранит состояние в URL страницы: им можно поделиться, его можно добавить в закладки, и оно переживает перезагрузку.

## Обзор {#overview}

Адаптер URL (`URLAdapter`, тип хранилища `'url'`) хранит каждый ключ как параметр URL: в строке запроса (`?strata.tab=pending`) или в хеше (`#strata.tab=pending`). Он рассчитан на небольшое сериализуемое состояние интерфейса, которое должно переживать перезагрузку и возвращаться при навигации: активная вкладка, фильтры, номер страницы, выбранный объект. Добавлен в `2.5.0`.

Доступ к URL синхронный по своей природе, поэтому адаптер работает с [синхронным API](../../core/strata.md#synchronous-api). Он также слушает `popstate` (режим query) или `hashchange` (режим hash), так что переходы вперёд и назад и ручная правка URL приходят подписчикам как изменения `'remote'`.

### Возможности {#capabilities}

| Возможность | Поддержка |
|---------|---------|
| Постоянство | ❌ Нет (живёт столько же, сколько URL) |
| Синхронность | ✅ Да |
| Наблюдение за изменениями | ✅ Да (`popstate` / `hashchange`) |
| Поиск | ✅ Да (перебором ключей) |
| Перебор | ✅ Да |
| Ёмкость | ~2 KB — практический предел URL |
| Между вкладками | ❌ Нет |
| С шифрованием | ❌ Нет |
| Поддержка транзакций | ❌ Нет |

## Использование {#usage}

Адаптер URL не входит в стандартный веб-набор, поэтому зарегистрируйте его явно:

```typescript
import { defineStorage, URLAdapter } from 'strata-storage';

const storage = defineStorage();
storage.registerAdapter(new URLAdapter());

// Write (no await needed — URL access is synchronous)
storage.setSync('tab', 'pending', { storage: 'url' });
storage.setSync('page', 3, { storage: 'url' });

// Read it back, e.g. on reload
const tab = storage.getSync<string>('tab', { storage: 'url' });

// The async API works too and delegates to the synchronous core
await storage.set('q', 'invoices', { storage: 'url' });
```

## Конфигурация {#configuration}

Настройте сам адаптер до регистрации. Поля `url` в `StrataConfig.adapters` нет.

```typescript
import { URLAdapter } from 'strata-storage';

const storage = defineStorage();
const url = new URLAdapter();
url.configure({ mode: 'hash', history: 'push' });
storage.registerAdapter(url);
```

### Опции конфигурации {#configuration-options}

| Опция | Тип | По умолчанию | Значение |
|--------|------|---------|---------|
| `mode` | `'query'` \| `'hash'` | `'query'` | Хранить параметры в строке запроса или в хеше. |
| `prefix` | `string` | `'strata.'` | Префикс имени каждого параметра, чтобы не пересекаться с вашими параметрами запроса. |
| `history` | `'push'` \| `'replace'` | `'replace'` | Добавлять запись в историю браузера при каждой записи или заменять текущую. |
| `maxLength` | `number` | `2000` | Порог мягкого предупреждения (в символах) для полной длины URL. |

## Возможности {#features}

### Реакция на навигацию {#reacting-to-navigation}

Адаптер посылает события изменения, когда URL меняется не из вашего кода: переходом вперёд или назад либо правкой адресной строки. Подпишитесь, чтобы реагировать на них:

```typescript
storage.subscribe((change) => {
  if (change.key === 'tab') applyTab(change.newValue);
}, { storage: 'url' });
```

### Режимы query и hash {#query-vs-hash-mode}

В режиме query (`?strata.tab=...`) состояние уходит на сервер при каждом переходе, поэтому он удобен, когда его должен прочитать SSR. В режиме hash (`#strata.tab=...`) состояние целиком остаётся на клиенте: хеш на сервер не отправляется никогда.

```typescript
import { defineStorage, URLAdapter } from 'strata-storage';

// Choose one mode for an instance. Query is the default.
const queryStorage = defineStorage();
queryStorage.registerAdapter(new URLAdapter());

// For fragment state, configure a separate adapter before registration.
const hashStorage = defineStorage();
const hashAdapter = new URLAdapter();
hashAdapter.configure({ mode: 'hash' });
hashStorage.registerAdapter(hashAdapter);
```

## Сценарии применения {#use-cases}

### 1. Фильтры списка, которыми можно поделиться {#1-shareable-list-filters}

```typescript
function applyFilter(status: string, page: number) {
  storage.setSync('status', status, { storage: 'url' });
  storage.setSync('page', page, { storage: 'url' });
}

// On load, restore the filters from the URL so a shared link reproduces the view
const status = storage.getSync<string>('status', { storage: 'url' }) ?? 'all';
const page = storage.getSync<number>('page', { storage: 'url' }) ?? 1;
```

### 2. Активная вкладка, которая переживает перезагрузку {#2-active-tab-that-survives-reload}

```typescript
function selectTab(tab: string) {
  storage.setSync('tab', tab, { storage: 'url' });
}

window.addEventListener('load', () => {
  selectTab(storage.getSync<string>('tab', { storage: 'url' }) ?? 'overview');
});
```

## Ограничения {#limitations}

Описаны прямо, чтобы вы выбрали подходящее хранилище:

- **Ограничение длины.** У URL есть практический предел (~2000 символов в некоторых браузерах и на серверах). Этот адаптер — для небольшого простого сериализуемого состояния, а не для больших данных. Запись длиннее `maxLength` всё равно выполняется, но в журнал уходит предупреждение уровня debug с советом выбрать другое хранилище.
- **Видимость для сервера.** В режиме `'query'` данные отправляются на сервер при каждом переходе и попадают в журналы сервера, прокси и заголовок referrer. Для состояния, нужного только клиенту, берите режим `'hash'`. Секреты нельзя хранить в URL ни в одном из режимов.
- **Только браузер.** Вне браузера (SSR/Node) `isAvailable()` возвращает `false`, и адаптер пропускается.
- **Недолговечность.** Состояние живёт ровно столько, сколько URL. Это не постоянное хранилище: если значение должно пережить URL, добавьте `localStorage`/IndexedDB.
- **Без шифрования и сжатия.** Как и везде, для них нужен асинхронный путь; а хранить в URL большие или чувствительные значения не стоит в любом случае.

## См. также {#see-also}

- [Обзор адаптеров](../README.md)
- [Синхронный API](../../core/strata.md#synchronous-api) — чтение и запись URL без `await`
- [Адаптер LocalStorage](./localstorage.md) — долговечное хранилище только на клиенте
- [Адаптер cookie](./cookies.md) — небольшое хранилище, которое может прочитать сервер
