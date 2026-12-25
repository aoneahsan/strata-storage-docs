---
title: "Переход с idb-keyval на Strata Storage"
sidebar_label: "С idb-keyval"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "Перейдите с idb-keyval на Strata Storage: те же команды get, set и del, перенос существующих записей и сколько веса добавят срок действия и шифрование."
---

# Переход с idb-keyval

idb-keyval во много раз меньше Strata Storage (цифры ниже). Если вам хватает «ключ — значение» в IndexedDB, оставьте его. Переходить стоит ради срока действия, шифрования или синхронизации между вкладками, которые иначе пришлось бы писать вокруг него самостоятельно, или если значения должны попадать и в нативное хранилище.

## Те же команды и одна новая опция {#same-verbs-one-extra-option}

| idb-keyval | Strata Storage |
|---|---|
| `set(key, value)` | `storage.set(key, value, { storage: 'indexedDB' })` |
| `get(key)` | `storage.get(key, { storage: 'indexedDB' })` |
| `del(key)` | `storage.remove(key, { storage: 'indexedDB' })` |
| `keys()` | `storage.keys(undefined, { storage: 'indexedDB' })` |
| `clear()` | `storage.clear({ storage: 'indexedDB' })` |
| `createStore(db, store)` | `defineStorage({ adapters: { indexedDB: { dbName } } })` |

С `defaultStorages: ['indexedDB']` не придётся повторять опцию `storage` в каждом вызове. Прямой замены для `setMany`, `getMany` и `update` нет: вызывайте `set()` и `get()` в цикле.

## Перенос существующих записей {#carry-existing-entries-over}

idb-keyval принимает любой допустимый ключ IndexedDB: не только строки, но и числа, даты и массивы. В Strata ключи — строки, поэтому решите, во что превратятся остальные. Этот код оставляет строки как есть, а числа переводит в строки.

```ts
import { entries } from 'idb-keyval';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'memory'] });

export async function moveFromIdbKeyval(): Promise<void> {
  if (await storage.get<boolean>('moved:idb-keyval')) return;
  for (const [key, value] of await entries()) {
    if (typeof key === 'string' || typeof key === 'number') {
      await storage.set(String(key), value);
    }
  }
  await storage.set('moved:idb-keyval', true);
}
```

## Чем вы платите {#what-you-take-on}

Вы меняете 830 байт на пакет побольше; оба измерения есть в таблице ниже. Такие возможности, как [TTL](../guides/features/ttl.md) и [шифрование](../guides/features/encryption.md), выключены, пока вы их не попросите, так что обычный `set()` ведёт себя по-прежнему.

Удалите старую базу через `clear()` из idb-keyval в одном из следующих релизов, когда уже прочитаете обратно настоящие ключи.

## idb-keyval словами его README {#idb-keyval-as-its-readme-puts-it}

Проверено 24 декабря 2026. README idb-keyval описывает IndexedDB, а на странице npm зависимостей нет. О localStorage, sessionStorage, cookie, URL, нативных хранилищах и едином API для веба и нативных платформ там не сказано, поэтому этих восьми строк нет. [Проверьте idb-keyval сами](https://github.com/jakearchibald/idb-keyval); на [странице сравнения](https://stratastorage.aoneahsan.com/compare/idb-keyval) обе библиотеки описаны полностью.

| Хранилище или возможность | idb-keyval | Strata Storage |
|---|---|---|
| IndexedDB | Да ([источник](https://github.com/jakearchibald/idb-keyval/blob/main/README.md), 24 декабря 2026) | Да |
| Нет зависимостей во время выполнения | Да ([источник](https://registry.npmjs.org/idb-keyval/latest), 24 декабря 2026) | Да |

| Факт о пакете | idb-keyval | Strata Storage |
|---|---|---|
| Лицензия | Apache-2.0 ([источник](https://registry.npmjs.org/idb-keyval/latest)) | MIT ([источник](https://registry.npmjs.org/strata-storage/latest)) |
| Версия в npm | 6.3.0 | 5.0.1 |
| Размер бандла | 830 байт в gzip, 2 085 после минификации, версия 6.3.0, 24 декабря 2026 | 23 285 байт в gzip, 83 954 после минификации, версия 5.0.1, 25 декабря 2026 |
| Загрузки за неделю | 18 711 336 за период с 16 декабря 2026 по 22 декабря 2026 ([источник](https://api.npmjs.org/downloads/point/last-week/idb-keyval)) | 220 за период с 16 декабря 2026 по 22 декабря 2026 ([источник](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Оба размера мы измерили сами 24 декабря 2026: esbuild 0.28.2, основная точка входа целиком, минификация, без peer-зависимостей, затем gzip.
