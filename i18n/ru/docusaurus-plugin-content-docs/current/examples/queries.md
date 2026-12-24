---
title: "Запрос сохранённых значений"
topics: [examples, query]
description: "Запросы по декодированным значениям Strata Storage: операторы и опции результата на примере в браузере и ограничения: ни ключей, ни полей обёртки, ни индексов."
---

# Запрос сохранённых значений

Метод `query()` в Strata Storage читает значения из выбранного адаптера и сопоставляет поля декодированного значения. Ключи хранилища, метаданные обёртки и индексы базы он не запрашивает.

- [Запись и запрос в браузере](#round-trip)
- [Операторы и опции результата](#operators)
- [Ограничения](#limits)

<a id="round-trip"></a>
## 🔎 Запись и запрос в браузере {#round-trip}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('member:1', {
  name: 'Sam', status: 'active', age: 27, tags: ['team'],
}, { storage: 'memory' });
await storage.set('member:2', {
  name: 'Lee', status: 'paused', age: 19, tags: ['trial'],
}, { storage: 'memory' });

const active = await storage.query<{
  name: string;
  status: string;
  age: number;
  tags: string[];
}>({ status: 'active' }, { storage: 'memory' });
// active contains { key: 'member:1', value: { ... } }
```

Объект, переданный в `query()`, называет поля значения напрямую. Пишите `status`, а не `value.status`; возвращаемый `key` лежит вне значения и в условии не участвует.

<a id="operators"></a>
## 🧭 Операторы и опции результата {#operators}

```typescript
const adultsInTeam = await storage.query<{
  name: string;
  status: string;
  age: number;
  tags: string[];
}>({
  age: { $gte: 18 },
  tags: { $in: ['team'] },
}, {
  storage: 'memory',
  sort: { age: -1 },
  skip: 0,
  limit: 10,
});
```

Поддерживаются сравнения `$eq`, `$ne`, `$gt`, `$gte`, `$lt`, `$lte`, `$in`, `$nin`, `$regex`, `$exists` и `$type`. Условия объединяют `$and`, `$or` и `$not`. Для поля-массива `$in` срабатывает, если в нём есть хотя бы одно из перечисленных значений; теги обёртки Strata он не смотрит.

`sort`, `skip` и `limit` оформляют возвращаемый массив после отбора. `select` выбирает поля значения. Результат остаётся массивом записей `{ key, value }`.

<a id="limits"></a>
## ⚠️ Ограничения {#limits}

`query()` перебирает выбранные ключи адаптера и декодирует их значения. Адаптеры `indexedDB` и `sqlite` не открывают индексы базы через `StrataConfig`. Большие или общие наборы данных запрашивайте и сводите на сервере; этот клиентский API — для ограниченных локальных данных.
