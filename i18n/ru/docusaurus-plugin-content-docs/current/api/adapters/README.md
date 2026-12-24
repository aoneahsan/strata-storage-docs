---
description: "Сравнение адаптеров Strata Storage: где каждый хранит значения, какая платформа может их прочитать и какие ограничения стоит проверить до выбора."
---

# Адаптеры хранилищ

Strata Storage даёт одни и те же операции «ключ — значение» для разных хранилищ. От выбранного адаптера зависит, где лежат значения и какая платформа может их прочитать.

## Карта адаптеров {#adapter-map}

| Адаптер | Где работает | Что хранит | Подключение |
|---|---|---|---|
| [Memory](./web/memory.md) | Среда выполнения JavaScript | Временные значения, исчезают при перезагрузке | Входит в стандартный веб-набор |
| [LocalStorage](./web/localstorage.md) | Страница браузера | Постоянные значения одного источника | Входит в стандартный веб-набор |
| [SessionStorage](./web/sessionstorage.md) | Страница браузера | Значения одной сессии вкладки | Входит в стандартный веб-набор |
| [IndexedDB](./web/indexeddb.md) | Страница браузера | Постоянные данные «ключ — значение» | Входит в стандартный веб-набор |
| [Cookies](./web/cookies.md) | Страница браузера | Небольшие значения в cookie браузера | Входит в стандартный веб-набор |
| [Cache](./web/cache.md) | Страница браузера | Данные «ключ — значение», сериализуемые в JSON, поверх Cache API | Входит в стандартный веб-набор |
| [URL](./web/url.md) | Страница браузера | Небольшое состояние интерфейса в строке запроса или хеше, которым можно поделиться | Зарегистрируйте `URLAdapter` явно |
| [Preferences](./capacitor/preferences.md) | Capacitor на iOS/Android | Нативные настройки приложения | Зарегистрируйте адаптеры Capacitor |
| [Secure](./capacitor/secure.md) | Capacitor на iOS/Android | Значения через Keychain или шифрование Android Keystore | Зарегистрируйте адаптеры Capacitor |
| [SQLite](./capacitor/sqlite.md) | Capacitor на iOS/Android | Данные «ключ — значение» в нативной SQLite | Зарегистрируйте адаптеры Capacitor |
| [Filesystem](./capacitor/filesystem.md) | Capacitor на iOS/Android | По одному файлу JSON на ключ | Зарегистрируйте адаптеры Capacitor |

Квота браузера, ограничения нативных хранилищ и задержка зависят от браузера, устройства, объёма данных и операции. Таблица не обещает ни ёмкости, ни скорости. Проверьте путь чтения на каждой платформе, для которой выпускаете приложение; для нативных адаптеров обязательна [проверка на устройстве](../../guides/platforms/device-verification.md).

## Выбор адаптера {#choose-an-adapter}

`defineStorage()` регистрирует стандартный набор для браузера и инициализируется при первой операции. Если опция `storage` не указана, Strata перебирает настроенный список `defaultStorages` по порядку и берёт первый доступный зарегистрированный адаптер. По скорости, надёжности или ёмкости он адаптеры не ранжирует.

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await storage.set('draft', { title: 'Working copy' });
const draft = await storage.get<{ title: string }>('draft');
```

Чтобы выбрать конкретный адаптер, укажите его имя. Список запасных вариантов перебирается в заданном вами порядке:

```typescript
await storage.set('draft', { title: 'Working copy' }, { storage: 'indexedDB' });
await storage.set('session-note', 'editing', {
  storage: ['sessionStorage', 'memory'],
});
```

Зарегистрируйте нативные адаптеры, прежде чем выбирать `preferences`, `secure`, `sqlite` или `filesystem`:

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const nativeStorage = defineStorage();
await registerCapacitorAdapters(nativeStorage);
await nativeStorage.set('device-setting', 'on', { storage: 'preferences' });
```

Нативному примеру нужны среда Capacitor и проверка на устройстве. Адаптер Secure пользуется средствами платформы, но публичные опции Strata не запрашивают биометрию и не обещают ключей в аппаратном хранилище. Не считайте тест в браузере доказательством нативного поведения.

## Границы возможностей {#capability-boundary}

API Strata предоставляет операции «ключ — значение». Адаптеры IndexedDB и SQLite работают поверх своих хранилищ, но через `storage` Strata не открывает нативные транзакции базы данных, индексы и чистый SQL. Если они нужны, обращайтесь к API платформы напрямую. Адаптер Cache хранит сериализуемые значения, а не объекты `Request`/`Response` и не кэш запросов service worker; для таких задач используйте Cache API браузера напрямую.

`storage.getCapabilities(name)` сообщает заявленные возможности адаптера после его регистрации. Эти флаги описывают интерфейс адаптера; они не заменяют проверку доступности во время выполнения и проверку «записать, прочитать, сравнить».

О том, как написать и зарегистрировать свой адаптер, рассказывает [руководство по собственным адаптерам](../../guides/advanced/custom-adapters.md). Необязательные адаптеры Firebase описаны в [руководстве по Firebase](../../guides/platforms/firebase.md); после настройки выбирайте их явно.
