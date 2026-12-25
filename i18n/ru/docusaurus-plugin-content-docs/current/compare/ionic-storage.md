---
title: "Миграция с @ionic/storage"
sidebar_label: "С @ionic/storage"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "Перейдите с @ionic/storage на Strata Storage: вызовы совпадают один к одному, кроме create(). Копирование ключей, нативные хранилища и шифрование."
---

# Переход с @ionic/storage

`@ionic/storage` построен на localForage и устроен так же, «ключ — значение», поэтому вызовы совпадают один к одному. Если вы работаете на Ionic с его модулем для Angular и собираетесь взять Ionic Secure Storage, разумно остаться. Strata уместнее, если вы хотите получить шифрование и нативные хранилища одним пакетом, без дополнительных драйверов.

## Один к одному, кроме `create()` {#one-to-one-apart-from-create}

| @ionic/storage | Strata Storage |
|---|---|
| `await store.create()` | Не нужно: экземпляр запускается при первом обращении |
| `store.set(key, value)` | `storage.set(key, value)` |
| `store.get(key)` | `storage.get(key)` |
| `store.remove(key)` | `storage.remove(key)` |
| `store.keys()` | `storage.keys()` |
| `store.clear()` | `storage.clear()` |
| `store.forEach(fn)` | `keys()` и `get()` в цикле |
| `store.length()` | `(await storage.keys()).length` |
| `defineDriver(CordovaSQLiteDriver)` | `registerCapacitorAdapters(storage)` |

## Копирование существующих ключей {#copy-the-existing-keys}

```ts
import { Storage } from '@ionic/storage';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'localStorage', 'memory'] });

export async function moveFromIonicStorage(): Promise<void> {
  if (await storage.get<boolean>('moved:ionic-storage')) return;
  const old = new Storage();
  await old.create();
  for (const key of await old.keys()) {
    await storage.set(key, await old.get(key));
  }
  await storage.set('moved:ionic-storage', true);
}
```

Если вы задавали свои `name`, `storeName` или `driverOrder`, передайте те же опции в `new Storage()`, иначе откроется пустое хранилище и копировать будет нечего. Запускайте этот код в приложении на устройстве: старые данные лежат именно там.

## Нативные хранилища и шифрование {#native-stores-and-encryption}

В нативной сборке зарегистрируйте адаптеры и выбирайте `sqlite`, `preferences` или `secure` для каждого вызова ([подключение Capacitor](../migration.md#capacitor-setup)). Шифрование входит в пакет и по умолчанию выключено: `{ encrypt: true }` в `set()` и пароль в блоке `encryption` экземпляра ([руководство по шифрованию](../guides/features/encryption.md)). Формат отличается от Ionic Secure Storage, поэтому всё, что зашифровано там, сначала нужно прочитать через тот продукт.

## Из README @ionic/storage {#read-from-ionicstorages-readme}

По состоянию на 24 декабря 2026. README и страница npm описывают localStorage, IndexedDB, API с драйверами и зависимость от localforage. О sessionStorage, cookie, URL, Keychain, защищённом хранилище Android и нативных настройках там не сказано, поэтому этих строк нет. [Проверьте @ionic/storage сами](https://github.com/ionic-team/ionic-storage) или откройте [страницу сравнения](https://stratastorage.aoneahsan.com/compare/ionic-storage).

| Хранилище или возможность | @ionic/storage | Strata Storage |
|---|---|---|
| localStorage | Да ([источник](https://github.com/ionic-team/ionic-storage/blob/main/README.md), 24 декабря 2026) | Да |
| IndexedDB | Да ([источник](https://github.com/ionic-team/ionic-storage/blob/main/README.md), 24 декабря 2026) | Да |
| Веб и нативные хранилища за одним API | Частично. Один API с порядком драйверов; для нативной SQLite отдельно ставят драйвер Cordova или Ionic Secure Storage ([источник](https://github.com/ionic-team/ionic-storage/blob/main/README.md), 24 декабря 2026) | Да |
| Нет зависимостей во время выполнения | Нет. Зависит от localforage ([источник](https://registry.npmjs.org/@ionic/storage/latest), 24 декабря 2026) | Да |

| Факт о пакете | @ionic/storage | Strata Storage |
|---|---|---|
| Лицензия | MIT ([источник](https://registry.npmjs.org/@ionic/storage/latest)) | MIT ([источник](https://registry.npmjs.org/strata-storage/latest)) |
| Версия в npm | 4.0.0 | 5.0.1 |
| Размер бандла | 10 394 байта в gzip, 31 983 после минификации, версия 4.0.0, 24 декабря 2026 | 23 285 байт в gzip, 83 954 после минификации, версия 5.0.1, 25 декабря 2026 |
| Загрузки за неделю | 149 004 за период с 16 декабря 2026 по 22 декабря 2026 ([источник](https://api.npmjs.org/downloads/point/last-week/@ionic/storage)) | 220 за период с 16 декабря 2026 по 22 декабря 2026 ([источник](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Оба размера мы измерили сами 24 декабря 2026: esbuild 0.28.2, основная точка входа целиком, минификация, без peer-зависимостей, затем gzip.
