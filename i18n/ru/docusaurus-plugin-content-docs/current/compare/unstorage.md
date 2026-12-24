---
title: "Переход с unstorage на Strata Storage"
sidebar_label: "С unstorage"
description: "Замените getItem и setItem из unstorage вызовами Strata Storage в клиентском коде, сопоставьте драйверы с адаптерами. И когда серверные драйверы — повод остаться."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# Переход с unstorage

Оставайтесь на unstorage, если тот же код работает на серверах или в edge-средах либо вы монтируете Redis, S3 или Cloudflare KV. Серверных драйверов в Strata нет, и она на это не претендует. Strata — для хранения целиком на устройстве, где нужны Keychain, шифрование Android Keystore, SQLite, cookie или URL.

## Имена почти те же {#mostly-the-same-names}

| unstorage | Strata Storage |
|---|---|
| `store.setItem(key, value)` | `storage.set(key, value)` |
| `store.getItem(key)` | `storage.get(key)` |
| `store.hasItem(key)` | `storage.has(key)` |
| `store.removeItem(key)` | `storage.remove(key)` |
| `store.getKeys()` | `storage.keys()` |
| `store.clear()` | `storage.clear()` |
| `store.watch(callback)` | `storage.subscribe(callback)` |
| `driver: localStorageDriver()` | `{ storage: 'localStorage' }` |
| `driver: indexedDbDriver()` | `{ storage: 'indexedDB' }` |
| `store.mount('prefs', driver)` | `{ storage: 'preferences' }` в тех вызовах, где это нужно |

Вместо того чтобы монтировать драйвер по пути, вы называете адаптер в вызове или один раз задаёте порядок в `defaultStorages`.

## Копирование между драйверами {#copying-across-drivers}

```ts
import { createStorage } from 'unstorage';
import localStorageDriver from 'unstorage/drivers/localstorage';
import { DEFAULT_WEB_KEY_PREFIX, defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['localStorage', 'memory'] });

export async function moveFromUnstorage(): Promise<void> {
  if (await storage.get<boolean>('moved:unstorage')) return;
  const old = createStorage({ driver: localStorageDriver({}) });
  for (const key of await old.getKeys()) {
    if (!key.startsWith(DEFAULT_WEB_KEY_PREFIX)) await storage.set(key, await old.getItem(key));
  }
  await storage.set('moved:unstorage', true);
}
```

Проверка префикса не даёт копированию захватить записи самой Strata, когда обе библиотеки делят `localStorage`. unstorage приводит разделители к `:`, поэтому ключ, записанный как `a/b`, придёт как `a:b`. Поправьте код, который собирает такие ключи вручную.

Если у старого драйвера был `base`, задайте его и здесь, иначе в список попадут ключи вне вашей области. Прочитайте настоящие ключи обратно, прежде чем их удалять.

## Драйверы unstorage по документации {#unstorages-drivers-as-documented}

Мы прочитали список драйверов, руководство и страницу npm 24 декабря 2026. Для четырёх строк на этих страницах ничего нет, и в таблице так и сказано; это пробел в тексте, а не приговор. [Проверьте unstorage сами](https://unstorage.unjs.io) или посмотрите обе библиотеки на [странице сравнения](https://stratastorage.aoneahsan.com/compare/unstorage).

| Хранилище или возможность | unstorage | Strata Storage |
|---|---|---|
| localStorage | Да ([источник](https://unstorage.unjs.io/drivers), 24 декабря 2026) | Да |
| IndexedDB | Да. Через idb-keyval ([источник](https://unstorage.unjs.io/drivers), 24 декабря 2026) | Да |
| sessionStorage | Да ([источник](https://unstorage.unjs.io/drivers), 24 декабря 2026) | Да |
| Cookie | На проверенных страницах не указано | Да |
| Параметры URL как хранилище | На проверенных страницах не указано | Да |
| iOS Keychain | На проверенных страницах не указано | Да |
| Защищённое хранилище Android (на основе Keystore) | На проверенных страницах не указано | Да |
| Нативные настройки (UserDefaults / SharedPreferences) | Да. @capacitor/preferences нужно установить отдельно ([источник](https://unstorage.unjs.io/drivers/capacitor-preferences), 24 декабря 2026) | Да |
| Веб и нативные хранилища за одним API | Да. Драйверы монтируются на один экземпляр хранилища; нативный драйвер охватывает только preferences ([источник](https://unstorage.unjs.io/guide), 24 декабря 2026) | Да |
| Нет зависимостей во время выполнения | Да. Поля dependencies нет; пакет для каждого драйвера вы устанавливаете сами ([источник](https://registry.npmjs.org/unstorage/latest), 24 декабря 2026) | Да |

| Факт о пакете | unstorage | Strata Storage |
|---|---|---|
| Лицензия | MIT ([источник](https://registry.npmjs.org/unstorage/latest)) | MIT ([источник](https://registry.npmjs.org/strata-storage/latest)) |
| Версия в npm | 2.0.0-beta.0. На 24 декабря 2026 тег latest в реестре указывал на 2.0.0-beta.0 | 5.0.0 |
| Размер бандла | 5 594 байта в gzip, 18 101 после минификации, версия 2.0.0-beta.0, 24 декабря 2026 | 23 101 байт в gzip, 83 615 после минификации, версия 5.0.0, 24 декабря 2026 |
| Загрузки за неделю | 30 061 634 за период с 16 декабря 2026 по 22 декабря 2026 ([источник](https://api.npmjs.org/downloads/point/last-week/unstorage)) | 220 за период с 16 декабря 2026 по 22 декабря 2026 ([источник](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Оба размера мы измерили сами 24 декабря 2026: esbuild 0.28.2, основная точка входа целиком, минификация, без peer-зависимостей, затем gzip.
