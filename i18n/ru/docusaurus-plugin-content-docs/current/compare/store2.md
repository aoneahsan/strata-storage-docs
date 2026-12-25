---
title: "Переход со store2 на Strata Storage"
sidebar_label: "Со store2"
description: "Замените store.get и store.set из store2 синхронными вызовами Strata Storage, сопоставьте пространства имён и скопируйте localStorage, не задев ключи Strata."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# Переход со store2

store2 синхронный, и вызовы Strata к `localStorage` и `sessionStorage` тоже, поэтому почти всё сводится к переименованию. Если сайту нужны только эти две области, store2 меньше, и переход ничего не даст. Он оправдан, только когда значения нужны ещё в IndexedDB, cookie, URL или нативном хранилище.

## Переименование, вызов за вызовом {#the-rename-call-by-call}

| store2 | Strata Storage |
|---|---|
| `store.set(key, value)` | `storage.setSync(key, value, { storage: 'localStorage' })` |
| `store.get(key)` | `storage.getSync(key, { storage: 'localStorage' })` |
| `store.remove(key)` | `storage.removeSync(key, { storage: 'localStorage' })` |
| `store.has(key)` | `storage.hasSync(key, { storage: 'localStorage' })` |
| `store.keys()` | `storage.keysSync(undefined, { storage: 'localStorage' })` |
| `store.session.set(key, value)` | `storage.setSync(key, value, { storage: 'sessionStorage' })` |
| `store.namespace('cart').set(key, value)` | `storage.setSync(key, value, { storage: 'localStorage', namespace: 'cart' })` |

Синхронные вызовы не умеют шифровать и сжимать. Для этого нужны асинхронные `set()` и `get()`.

## Копирование того, что есть {#copy-whats-there}

store2 хранит под вашим ключом обычные строки JSON. Strata пишет с префиксом `strata:` и в собственной обёртке, поэтому на время копирования обе могут делить `localStorage`. `store.getAll()` видит все ключи области, в том числе ключи Strata, поэтому их пропустите.

```ts
import store from 'store2';
import { DEFAULT_WEB_KEY_PREFIX, defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['localStorage', 'memory'] });

export function moveFromStore2(): void {
  if (storage.getSync<boolean>('moved:store2')) return;
  for (const [key, value] of Object.entries(store.getAll())) {
    if (!key.startsWith(DEFAULT_WEB_KEY_PREFIX)) storage.setSync(key, value);
  }
  storage.setSync('moved:store2', true);
}
```

Старые ключи остаются на месте, пока вы их не удалите, и часть из них может принадлежать другому коду, поэтому перечислите удаляемые по именам. Что Strata трогает, а что нет, объяснено в разделе [«Принадлежность ключей»](../configuration.md#key-ownership).

Если вы хотите перенести одно исходное значение и тем же шагом удалить оригинал, это делает `storage.importRawSync('theme', 'theme', { storage: 'localStorage' })`, но строка сохраняется как есть, и к результату придётся применить `JSON.parse`.

## Как описывает себя store2 {#store2s-own-description}

По README и странице npm для store2, прочитанным 24 декабря 2026: localStorage, sessionStorage и никаких зависимостей во время выполнения. README в основной ветке теперь описывает ещё область cookie и асинхронную область IndexedDB для кандидатов в релиз 3.0.0; в версии 2.14.4, которую ставит `npm install store2`, их нет. О URL, нативных хранилищах и едином API для веба и нативных платформ там не сказано, поэтому эти строки скрыты. «Не упомянуто» — не то же самое, что «отсутствует». [Проверьте store2 сами](https://github.com/nbubna/store) или откройте [страницу сравнения](https://stratastorage.aoneahsan.com/compare/store2).

| Хранилище или возможность | store2 | Strata Storage |
|---|---|---|
| localStorage | Да ([источник](https://github.com/nbubna/store/blob/main/README.md), 24 декабря 2026) | Да |
| IndexedDB | Частично. README в основной ветке описывает асинхронную область IndexedDB, `store2/indexeddb`, вместе с кандидатами в релиз 3.0.0 под тегом `next` в npm; для 2.14.4, релиза `latest`, это не указано ([источник](https://github.com/nbubna/store/blob/main/README.md), 24 декабря 2026) | Да |
| sessionStorage | Да ([источник](https://github.com/nbubna/store/blob/main/README.md), 24 декабря 2026) | Да |
| Cookie | Частично. README в основной ветке описывает две области cookie, `store2/cookie` и `store2/cookies`, вместе с кандидатами в релиз 3.0.0 под тегом `next` в npm; для 2.14.4, релиза `latest`, это не указано ([источник](https://github.com/nbubna/store/blob/main/README.md), 24 декабря 2026) | Да |
| Нет зависимостей во время выполнения | Да ([источник](https://registry.npmjs.org/store2/latest), 24 декабря 2026) | Да |

| Факт о пакете | store2 | Strata Storage |
|---|---|---|
| Лицензия | MIT ([источник](https://registry.npmjs.org/store2/latest)) | MIT ([источник](https://registry.npmjs.org/strata-storage/latest)) |
| Версия в npm | 2.14.4 | 5.0.1 |
| Размер бандла | 1 984 байта в gzip, 5 096 после минификации, версия 2.14.4, 24 декабря 2026 | 23 285 байт в gzip, 83 954 после минификации, версия 5.0.1, 25 декабря 2026 |
| Загрузки за неделю | 2 905 942 за период с 16 декабря 2026 по 22 декабря 2026 ([источник](https://api.npmjs.org/downloads/point/last-week/store2)) | 220 за период с 16 декабря 2026 по 22 декабря 2026 ([источник](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Оба размера мы измерили сами 24 декабря 2026: esbuild 0.28.2, основная точка входа целиком, минификация, без peer-зависимостей, затем gzip.
