---
title: "API запросов: операторы и опции"
sidebar_label: "API запросов"
description: "API query() в Strata Storage: поддерживаемые операторы, опции запроса, примеры по полям значения и с логическими условиями и почему ключи здесь не фильтруются."
---
# API запросов

Расширенный поиск и отбор сохранённых данных.

## Обзор {#overview}

В Strata Storage есть механизм запросов без зависимостей, с операторами в духе MongoDB. Запрос сопоставляется с **декодированным значением**, то есть именно с тем объектом, который вы передали в `set()`, по **простым именам полей** (например, `{ price: { $gte: 10 } }`, а для вложенного поля — путь через точку, как `{ 'address.city': 'NYC' }`).

Метод запроса один: `query(condition, options?)`. Он возвращает массив объектов `{ key, value }`.

> **Что НЕЛЬЗЯ запросить.** `query()` видит только сохранённое значение. Поля обёртки `key`, `tags`, `created`, `updated`, `expires` и `metadata` в запросах **недоступны**: условие вроде `{ tags: { $in: ['work'] } }` или `{ 'value.price': 1 }` ничего не найдёт. Чтобы отобрать по ключу, используйте `storage.keys(pattern)`; чтобы работать с элементами по тегу — `storage.clear({ tags: ['work'] })`.

> Методов `queryKeys()` и `queryValues()` **нет**. Получайте ключи и значения из результата: `(await storage.query(...)).map(r => r.key)`.

> Запросам **не нужна конфигурация**: блока `query` в ней нет. Запишите данные через `set()` и вызовите `query()`.

## Короткий пример {#quick-example}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();

await storage.set('user:1', { name: 'John', age: 30, role: 'admin' });
await storage.set('user:2', { name: 'Jane', age: 25, role: 'user' });
await storage.set('user:3', { name: 'Bob', age: 35, role: 'user' });

// Match against the stored value with bare field names + operators
const results = await storage.query({
  role: 'user',
  age: { $gte: 30 },
});
// → [{ key: 'user:3', value: { name: 'Bob', age: 35, role: 'user' } }]
```

## Сохранение данных {#storing-data}

`query()` отбирает по полям **внутри** сохранённого значения, поэтому всё, по чему вы хотите искать, кладите в объект значения:

```typescript
await storage.set('doc1', { title: 'Meeting Notes', category: 'work', priority: 1 });
await storage.set('doc2', { title: 'Personal Reminder', category: 'personal', priority: 3 });
await storage.set('doc3', { title: 'Project Plan', category: 'work', priority: 2 });
```

> Опция `tags` у `set()` (`{ tags: ['work'] }`) по-прежнему полезна, но элементы с тегами выбирают через `storage.clear({ tags })`, а не через `query()`.

## Поддерживаемые операторы {#supported-operators}

Механизм запросов поддерживает **только** эти операторы:

| Оператор | Значение |
|----------|---------|
| `$eq` / `$ne` | Равно / не равно |
| `$gt` / `$gte` / `$lt` / `$lte` | Сравнение чисел, строк и дат |
| `$in` / `$nin` | Значение (не) входит в массив; для поля-массива (например, `roles` внутри значения) — поле содержит хотя бы одно из перечисленных значений |
| `$regex` | Совпадение строкового поля с регулярным выражением |
| `$exists` | Поле есть / поля нет |
| `$type` | Поле имеет тип JS (`'string'`, `'number'`, `'array'`, `'date'`, ...) |
| `$and` / `$or` / `$not` | Логическое объединение вложенных условий |

> Операторов `$startsWith`, `$endsWith`, `$contains` и `$between` **нет**. Для префикса (`{ $regex: '^value' }`) и подстроки (`{ $regex: 'value' }`) берите `$regex`, для диапазонов — `$gte` + `$lte`.

## query(condition, options?) {#querycondition-options}

Запрос данных по условию:

```typescript
const results = await storage.query({
  category: 'work'
});

console.log(results);
// [
//   { key: 'doc1', value: {...} },
//   { key: 'doc3', value: {...} }
// ]
```

Чтобы получить только ключи или только значения, преобразуйте результат:

```typescript
const matches = await storage.query({ category: 'work' });
const keys = matches.map(r => r.key);     // ['doc1', 'doc3']
const values = matches.map(r => r.value); // [{...}, {...}]
```

## Примеры запросов {#query-examples}

### Отбор по ключу (не через `query()`) {#filtering-by-key-not-via-query}

`query()` не умеет отбирать по ключу: `key` — поле обёртки, а не часть сохранённого значения. Для ключей используйте `storage.keys(pattern)`:

```typescript
// Keys starting with 'user:'
await storage.keys('user:');

// Keys matching a RegExp
await storage.keys(/^user:.*$/);
```

### Отбор по полям значения {#match-value-fields}

Используйте простые имена полей; для вложенного поля — путь через точку от корня значения (например, `'address.city'`).

```typescript
// Price between 10 and 100 (ranges use $gte + $lte)
await storage.query({
  price: { $gte: 10, $lte: 100 }
});

// Substring match on a value field (substring matching uses $regex)
await storage.query({
  title: { $regex: 'Meeting' }
});

// Field presence and type
await storage.query({
  email: { $exists: true, $type: 'string' }
});

// Nested field
await storage.query({
  'address.city': 'NYC'
});
```

### Логические условия {#logical-composition}

```typescript
// AND across value fields
await storage.query({
  $and: [
    { category: 'work' },
    { priority: { $lte: 2 } }
  ]
});

// OR
await storage.query({
  $or: [
    { category: 'work' },
    { category: 'project' }
  ]
});

// NOT
await storage.query({
  $not: { category: 'archived' }
});
```

> **Теги в запросах недоступны.** Условие по `tags` ничего не найдёт. Чтобы работать с элементами по тегу, используйте `storage.clear({ tags: ['work'] })`.

### Несколько условий вместе {#combine-criteria}

```typescript
// Multiple value fields are ANDed together
await storage.query({
  status: 'published',
  category: 'work'
});
```

## Опции запроса {#query-options}

Необязательный второй аргумент `query()` задаёт сортировку, постраничный вывод и выбор полей. Везде используйте **простые имена полей значения** (механизм сам находит их в сохранённом значении).

```typescript
interface QueryOptions {
  sort?: string | Record<string, 1 | -1>; // bare value field(s); 1 = asc, -1 = desc
  skip?: number;                          // skip N results (pagination)
  limit?: number;                         // cap result count
  select?: string[];                      // project only these value fields
}
// `storage?: StorageType` (from StorageOptions) is also accepted to restrict the query to one backend.
```

```typescript
// Page 2 of work docs, highest priority first, only the title field
await storage.query(
  { category: 'work' },
  { sort: { priority: -1 }, skip: 20, limit: 10, select: ['title'] }
);
```

## Пример из практики {#real-world-example}

```typescript
import { defineStorage, type Strata } from 'strata-storage';

interface Doc {
  title: string;
  category: string;
  createdAt: number;
}

class DocumentStore {
  private storage: Strata = defineStorage();

  async saveDocument(id: string, doc: Doc) {
    // Put filterable fields inside the value
    await this.storage.set(`doc:${id}`, doc);
  }

  async findByCategory(category: string) {
    return this.storage.query<Doc>({ category });
  }

  async findWorkDocuments() {
    return this.storage.query<Doc>(
      { category: 'work' },
      { sort: { createdAt: -1 } }
    );
  }

  async searchByTitle(term: string) {
    // Substring matching uses $regex
    return this.storage.query<Doc>({
      title: { $regex: term }
    });
  }
}

// Usage
const docs = new DocumentStore();
await docs.saveDocument('1', { title: 'Plan', category: 'work', createdAt: Date.now() });
const work = await docs.findWorkDocuments();
```

## Производительность {#performance}

- `query()` читает и декодирует каждый ключ целевого адаптера, а потом отбирает в памяти: индекса нет.
- Сначала сузьте набор: выберите одно хранилище через `{ storage }` или заранее отберите ключи через `storage.keys(pattern)`.
- Большие результаты выводите постранично через `limit` / `skip`.

## Справочник API {#api-reference}

```typescript
// Each field maps to a literal value or an operators object.
type QueryCondition = {
  [field: string]: unknown | QueryOperators;
};

interface QueryOperators {
  $eq?: unknown;
  $ne?: unknown;
  $gt?: number | string;
  $gte?: number | string;
  $lt?: number | string;
  $lte?: number | string;
  $in?: unknown[];
  $nin?: unknown[];
  $regex?: string | RegExp;
  $exists?: boolean;
  $type?: string;
  $and?: QueryCondition[];
  $or?: QueryCondition[];
  $not?: QueryCondition;
}

// query() resolves to:
type QueryResult<T> = Array<{ key: string; value: T }>;
```

## См. также {#see-also}

- [API TTL](./ttl.md)
- [API синхронизации](./sync.md)
- [API миграции](./migration.md)
