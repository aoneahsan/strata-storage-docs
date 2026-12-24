---
title: "Переход с idb на Strata Storage"
sidebar_label: "С idb"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "Когда заменить IndexedDB с промисами из idb вызовами Strata Storage: хранилище и ключ в одной строке, копирование object store и чего вы лишитесь."
---

# Переход с idb

idb — это IndexedDB с промисами: object store, индексы, курсоры и транзакции остаются в ваших руках. Strata всё это прячет, поэтому, если вы пользуетесь ими намеренно, переходить не стоит. Переход подойдёт, если вы вызываете только `get` и `put` и не хотите мыслить понятиями IndexedDB или значение нужно ещё где-то.

## Хранилище и ключ в одной строке {#store-and-key-become-one-string}

| idb | Strata Storage |
|---|---|
| `db.put('drafts', value, key)` | `storage.set('drafts:' + key, value)` |
| `db.get('drafts', key)` | `storage.get('drafts:' + key)` |
| `db.delete('drafts', key)` | `storage.remove('drafts:' + key)` |
| `db.getAllKeys('drafts')` | `storage.keys(/^drafts:/)` |
| `db.getFromIndex(...)` | `storage.query({ field: value })`, перебор без индекса |
| `db.transaction(...)` | Аналога нет: каждый вызов сам по себе |
| `upgrade()` в `openDB` | Не нужно: схемы, у которой были бы версии, нет |

Если две записи должны пройти или не пройти вместе, оставьте эти данные в idb. Префикс в ключе нужен потому, что в Strata у адаптера одно пространство ключей, а не именованные object store; другой способ их разделить — [`namespace`](../configuration.md).

## Копирование одного object store {#copy-one-object-store}

```ts
import { openDB } from 'idb';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'memory'] });

export async function moveDrafts(): Promise<void> {
  if (await storage.get<boolean>('moved:idb-drafts')) return;
  const db = await openDB('app');
  for (const key of await db.getAllKeys('drafts')) {
    await storage.set(`drafts:${String(key)}`, await db.get('drafts', key));
  }
  db.close();
  await storage.set('moved:idb-drafts', true);
}
```

Вызов `openDB` без версии открывает базу такой, какая она есть, и обновлений не запускает. У базы Strata другое имя, поэтому ваша останется нетронутой, пока вы не вызовете `deleteDB` из idb. Сделайте это в одном из следующих релизов, когда настоящие ключи уже прочитались правильно.

## Что описано в idb {#what-idb-documents}

Мы прочитали README и страницу npm для idb 24 декабря 2026. Там описана IndexedDB, зависимостей во время выполнения нет, и на этом всё. Другие веб-хранилища, URL, нативные хранилища и общий API для веба и нативных платформ не упомянуты, поэтому в этой таблице таких строк нет. [Проверьте idb сами](https://github.com/jakearchibald/idb) или откройте [страницу сравнения](https://stratastorage.aoneahsan.com/compare/idb).

| Хранилище или возможность | idb | Strata Storage |
|---|---|---|
| IndexedDB | Да ([источник](https://github.com/jakearchibald/idb/blob/main/README.md), 24 декабря 2026) | Да |
| Нет зависимостей во время выполнения | Да ([источник](https://registry.npmjs.org/idb/latest), 24 декабря 2026) | Да |

| Факт о пакете | idb | Strata Storage |
|---|---|---|
| Лицензия | ISC ([источник](https://registry.npmjs.org/idb/latest)) | MIT ([источник](https://registry.npmjs.org/strata-storage/latest)) |
| Версия в npm | 8.0.4 | 5.0.0 |
| Размер бандла | 1 488 байт в gzip, 3 599 после минификации, версия 8.0.4, 24 декабря 2026 | 23 101 байт в gzip, 83 615 после минификации, версия 5.0.0, 24 декабря 2026 |
| Загрузки за неделю | 40 982 312 за период с 16 декабря 2026 по 22 декабря 2026 ([источник](https://api.npmjs.org/downloads/point/last-week/idb)) | 220 за период с 16 декабря 2026 по 22 декабря 2026 ([источник](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Оба размера мы измерили сами 24 декабря 2026: esbuild 0.28.2, основная точка входа целиком, минификация, без peer-зависимостей, затем gzip.
