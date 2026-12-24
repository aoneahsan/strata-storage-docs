---
sidebar_position: 3
title: "Быстрый старт: запись и чтение значения"
sidebar_label: "Быстрый старт"
description: "Установите Strata Storage, запишите, прочитайте и удалите первое значение со встроенными веб-адаптерами, настройте один экземпляр и выберите руководство."
---

# Быстрый старт

Для первого `set()` нужен доступный адаптер. Экземпляр `storage` из `strata-storage/default` регистрирует стандартные веб-адаптеры и инициализируется при первом обращении. Создавать и инициализировать его не нужно.

<a id="install"></a>
## 📦 Установка {#install}

```bash
yarn add strata-storage
```

Пакет выходит только в ESM и требует в ваших инструментах [Node 24.13 или новее](https://github.com/aoneahsan/strata-storage/blob/main/package.json). Зависимостей во время выполнения у него нет. Интеграции с React, Vue, Angular, Firebase и Capacitor — необязательные импорты по подпутям со своими peer-зависимостями.

<a id="write-and-read-a-value"></a>
## 🛠️ Запись и чтение значения {#write-and-read-a-value}

```typescript
import { storage } from 'strata-storage/default';

await storage.set('draft', { title: 'First pass' });
const draft = await storage.get<{ title: string }>('draft');

console.log(draft?.title); // First pass

await storage.remove('draft');
console.log(await storage.has('draft')); // false
```

Порядок предпочтения по умолчанию: `localStorage`, `indexedDB`, `sessionStorage`, затем `memory`. Экземпляр регистрирует также `cookies` и `cache`; `keys()`, `clear()` и `size()` без опции хранилища охватывают все зарегистрированные адаптеры. `subscribe()` слушает те из них, которые поддерживают события изменения. Адаптер URL экспортируется, но его нужно регистрировать явно. Прежде чем вызывать `clear()` без ограничений, прочитайте раздел [«Выбор хранилища»](/configuration#storage-selection).

`get<T>()` возвращает `T | null`, если вы указали `T`; без него результат имеет тип `unknown | null`. Параметр типа описывает данные для TypeScript. Сохранённые данные во время выполнения он не проверяет.

<a id="configure-one-instance-for-your-app"></a>
## ⚙️ Один экземпляр для приложения {#configure-one-instance-for-your-app}

Если нужны другой порядок адаптеров или набор возможностей, используйте `defineStorage()`. Он регистрирует стандартные веб-адаптеры и инициализируется лениво, как и `storage`.

```typescript
import { defineStorage } from 'strata-storage';

export const appStorage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await appStorage.set('theme', 'dark');
const theme = await appStorage.get<string>('theme');
```

`defaultStorages` задаёт порядок предпочтения; какие адаптеры зарегистрированы, он **не** ограничивает. Чтобы исключить адаптер, укажите в конфигурации `adapters: { <name>: false }`. Опции адаптеров и префикс ключа `strata:`, который с версии 3.0 используют `localStorage` и `sessionStorage`, объяснены на странице [«Конфигурация»](/configuration).

<a id="choose-a-framework-or-native-guide"></a>
## 📱 Фреймворк или нативная платформа {#choose-a-framework-or-native-guide}

Основной API работает без провайдера. Для фреймворка создайте экземпляр через `defineStorage()` и привяжите его:

- [React](/examples/frameworks/react): привяжите хуки через `createStrataHooks()`.
- [Vue](/examples/frameworks/vue): привяжите композаблы через `createStrataComposables()`.
- [Angular](/examples/frameworks/angular): передайте экземпляр через `provideStrata()`.

На iOS и Android зарегистрируйте адаптеры Capacitor, запустите `yarn cap sync` и проверьте чтение и запись на устройстве. Тест в браузере не затрагивает Keychain, шифрование Android Keystore, SQLite и нативную файловую систему. Пройдите [руководство по проверке на устройстве](/guides/platforms/device-verification).

<a id="explore-feature-guides-and-limits"></a>
## 🎛️ Возможности и ограничения {#explore-feature-guides-and-limits}

- [Шифрование](/guides/features/encryption) и [сжатие](/guides/features/compression) включаются отдельно и работают через асинхронный API.
- [Срок действия](/api/features/ttl) бывает абсолютным и скользящим.
- [Запросы](/guides/features/queries) отбирают сохранённые значения; Strata Storage остаётся клиентским хранилищем «ключ — значение», а не базой для нескольких пользователей.
- [Миграция префикса](/configuration#key-prefix) переносит подходящие ключи `localStorage` и `sessionStorage` из 2.x при чтении, а не все разом.
- Если одному браузерному приложению нужен только `localStorage`, используйте его напрямую.

<a id="api-reference"></a>
## ➡️ Справочник API {#api-reference}

Контракты методов и опций — в [справочнике API](/api/core/strata), а ещё одну запись с чтением можно попробовать в [простых примерах](/examples/basic-usage).
