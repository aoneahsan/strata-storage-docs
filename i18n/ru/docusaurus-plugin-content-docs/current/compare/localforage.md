---
title: "Переход с localForage на Strata Storage"
sidebar_label: "С localForage"
description: "Замените getItem и setItem из localForage вызовами Strata Storage, скопируйте значения из IndexedDB и проверьте их, прежде чем очищать старое хранилище."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# Переход с localForage

И localForage, и Strata Storage дают асинхронные вызовы «ключ — значение» поверх IndexedDB. Если приложение работает только в браузере и localForage вас устраивает, переходить незачем. Переход окупается, когда тот же код выходит ещё и под Capacitor или вы хотите вызывать `sessionStorage`, cookie и URL так же, как остальное.

## Вызовы localForage под новыми именами {#localforage-calls-renamed}

| localForage | Strata Storage |
|---|---|
| `localforage.setItem(key, value)` | `storage.set(key, value)` |
| `localforage.getItem(key)` | `storage.get(key)` |
| `localforage.removeItem(key)` | `storage.remove(key)` |
| `localforage.keys()` | `storage.keys()` |
| `localforage.clear()` | `storage.clear()` |
| `localforage.config({ driver })` | `defineStorage({ defaultStorages })` |

Метода `iterate()` нет: вызывайте `keys()` и `get()` в цикле или, если отбираете по полю значения, используйте [`query()`](../guides/features/queries.md).

## Перенос существующих значений {#carry-existing-values-over}

Общей базы у библиотек нет. Адаптер IndexedDB в Strata открывает собственную (`StrataStorage`, если вы не настроили `dbName`), поэтому существующие значения нужно один раз скопировать. Запустите этот код при старте, прежде чем что-то прочитает перенесённые ключи.

```ts
import localforage from 'localforage';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'localStorage', 'memory'] });

export async function moveFromLocalForage(): Promise<void> {
  if (await storage.get<boolean>('moved:localforage')) return;
  for (const key of await localforage.keys()) {
    await storage.set(key, await localforage.getItem(key));
  }
  await storage.set('moved:localforage', true);
}
```

Флаг записывается последним, поэтому, если вкладку закроют на полпути, при следующем запуске копирование повторится, а остаток не потеряется.

## Прежде чем очищать старое хранилище {#before-you-clear-the-old-store}

Прочитайте несколько настоящих ключей через `storage.get()`. Если вы храните значения `Blob`, прочитайте и одно из них: IndexedDB может его хранить, а запасной `localStorage` — нет. Когда всё в порядке, добавьте `await localforage.clear()` в один из следующих релизов, чтобы при откате данные были на месте.

Нативные хранилища добавляются отдельным шагом: см. [подключение Capacitor](../migration.md#capacitor-setup) и проверьте чтение на [устройстве](../guides/platforms/device-verification.md).

## Что сказано на страницах localForage {#what-localforages-pages-say}

Прочитано 24 декабря 2026: README localForage и его страница в npm. Ни там, ни там нет ничего о sessionStorage, cookie, URL, iOS Keychain, защищённом хранилище Android и нативных настройках, поэтому этих строк нет; в Strata для каждого есть адаптер. Молчание не доказывает, что библиотека этого не умеет. [Проверьте localForage сами](https://github.com/localForage/localForage) или откройте [страницу сравнения](https://stratastorage.aoneahsan.com/compare/localforage).

| Хранилище или возможность | localForage | Strata Storage |
|---|---|---|
| localStorage | Да ([источник](https://github.com/localForage/localForage/blob/master/README.md), 24 декабря 2026) | Да |
| IndexedDB | Да ([источник](https://github.com/localForage/localForage/blob/master/README.md), 24 декабря 2026) | Да |
| Веб и нативные хранилища за одним API | Нет. README говорит, что библиотека рассчитана на работу в браузере; нативное хранилище не описано ([источник](https://github.com/localForage/localForage/blob/master/README.md), 24 декабря 2026) | Да |
| Нет зависимостей во время выполнения | Нет. Зависит от lie ([источник](https://registry.npmjs.org/localforage/latest), 24 декабря 2026) | Да |

| Факт о пакете | localForage | Strata Storage |
|---|---|---|
| Лицензия | Apache-2.0 ([источник](https://registry.npmjs.org/localforage/latest)) | MIT ([источник](https://registry.npmjs.org/strata-storage/latest)) |
| Версия в npm | 1.10.0 | 5.0.1 |
| Размер бандла | 9 904 байта в gzip, 30 559 после минификации, версия 1.10.0, 24 декабря 2026 | 23 285 байт в gzip, 83 954 после минификации, версия 5.0.1, 25 декабря 2026 |
| Загрузки за неделю | 10 120 037 за период с 16 декабря 2026 по 22 декабря 2026 ([источник](https://api.npmjs.org/downloads/point/last-week/localforage)) | 220 за период с 16 декабря 2026 по 22 декабря 2026 ([источник](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Оба размера мы измерили сами 24 декабря 2026: esbuild 0.28.2, основная точка входа целиком, минификация, без peer-зависимостей, затем gzip.
