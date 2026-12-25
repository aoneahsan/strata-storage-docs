---
title: "Переход с Dexie.js на Strata Storage"
sidebar_label: "С Dexie.js"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "Когда базу Dexie.js можно заменить данными «ключ — значение» в Strata Storage: таблицы и ключи, копирование одной таблицы с проверкой и когда остаться."
---

# Переход с Dexie.js

Dexie.js — это база данных: версии схемы, индексы, массовая запись, живые запросы. Strata Storage — слой «ключ — значение». Если запросы опираются на индексы или в таблицах многие тысячи строк, оставайтесь на Dexie: `storage.query()` не использует индекс, а читает и декодирует каждый ключ хранилища. Это руководство для случая поменьше, когда в Dexie оказались настройки, черновики и кэш, а вам нужны ещё и нативные хранилища.

## От вызовов таблиц к ключам {#from-table-calls-to-keys}

| Dexie.js | Strata Storage |
|---|---|
| `db.table('drafts').put(row)` | `storage.set('draft:' + row.id, row)` |
| `db.table('drafts').get(id)` | `storage.get('draft:' + id)` |
| `db.table('drafts').delete(id)` | `storage.remove('draft:' + id)` |
| `db.table('drafts').where(...)` | `storage.query({ type: 'draft', ... })` |
| `liveQuery(...)` | `storage.subscribe(callback)` |
| `db.version(n).stores(...)` | Аналога нет: схемы здесь нет |

Запросы сопоставляют поля сохранённого значения, а не его ключ или теги, поэтому записи одного вида выбирают по полю `type` в каждом значении ([руководство по запросам](../guides/features/queries.md)).

## Копирование одной таблицы {#copy-one-table}

```ts
import Dexie from 'dexie';
import { defineStorage } from 'strata-storage';

interface Draft {
  id: number;
  title: string;
  updatedAt: number;
}

const db = new Dexie('app');
db.version(1).stores({ drafts: 'id,updatedAt' });

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'memory'] });

export async function moveDrafts(): Promise<void> {
  if (await storage.get<boolean>('moved:dexie-drafts')) return;
  const rows = await db.table<Draft, number>('drafts').toArray();
  for (const row of rows) {
    await storage.set(`draft:${row.id}`, { ...row, type: 'draft' }, { tags: ['drafts'] });
  }
  await storage.set('moved:dexie-drafts', true);
}
```

## Чтение обратно {#reading-it-back}

```ts
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ defaultStorages: ['indexedDB', 'memory'] });
const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

const recent = await storage.query<{ title: string }>({ type: 'draft', updatedAt: { $gt: weekAgo } });
console.log(recent.map(({ key, value }) => `${key}: ${value.title}`));

await storage.clear({ tags: ['drafts'] });
```

Индекс результаты не сортирует, поэтому сортируйте их сами. Прежде чем удалять код Dexie, засеките время запроса на реалистичном объёме своих данных.

## Dexie.js по его собственным страницам {#dexiejs-from-its-own-pages}

На 24 декабря 2026 README и страница npm подтверждают для Dexie IndexedDB и отсутствие зависимостей во время выполнения. О localStorage, sessionStorage, cookie, URL, Keychain, защищённом хранилище Android, нативных настройках и едином API для веба и нативных хранилищ там не сказано, поэтому этих строк нет. Если страница о чём-то молчит, это не значит, что библиотека этого не умеет: [проверьте Dexie.js сами](https://dexie.org) или откройте [страницу сравнения](https://stratastorage.aoneahsan.com/compare/dexie).

| Хранилище или возможность | Dexie.js | Strata Storage |
|---|---|---|
| IndexedDB | Да ([источник](https://github.com/dexie/Dexie.js/blob/master/README.md), 24 декабря 2026) | Да |
| Нет зависимостей во время выполнения | Да ([источник](https://registry.npmjs.org/dexie/latest), 24 декабря 2026) | Да |

| Факт о пакете | Dexie.js | Strata Storage |
|---|---|---|
| Лицензия | Apache-2.0 ([источник](https://registry.npmjs.org/dexie/latest)) | MIT ([источник](https://registry.npmjs.org/strata-storage/latest)) |
| Версия в npm | 4.4.7 | 5.0.1 |
| Размер бандла | 32 804 байта в gzip, 100 611 после минификации, версия 4.4.7, 24 декабря 2026 | 23 285 байт в gzip, 83 954 после минификации, версия 5.0.1, 25 декабря 2026 |
| Загрузки за неделю | 3 783 372 за период с 16 декабря 2026 по 22 декабря 2026 ([источник](https://api.npmjs.org/downloads/point/last-week/dexie)) | 220 за период с 16 декабря 2026 по 22 декабря 2026 ([источник](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Оба размера мы измерили сами 24 декабря 2026: esbuild 0.28.2, основная точка входа целиком, минификация, без peer-зависимостей, затем gzip.
