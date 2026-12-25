---
title: "Запросы: отбор сохранённых значений"
description: "Отбирайте сохранённые значения в Strata Storage условиями в духе MongoDB по простым именам полей: операторы, опции запроса и ограничения локального поиска."
sidebar_label: "Руководство по запросам"
---

# Руководство по запросам

Как искать и отбирать данные в Strata Storage запросами в духе MongoDB.

## Обзор {#overview}

В Strata Storage есть механизм запросов со сложными условиями отбора; синтаксис похож на запросы MongoDB.

> **Важно: запрос сопоставляется с сохранённым значением, по простому имени поля.** `storage.query(condition)` проверяет каждое условие на **декодированном значении**, которое вы сохранили, по **простым** именам полей (для вложенных — через точку). **Не** добавляйте к полям префикс `value.`: `{ 'value.age': 18 }` ничего не найдёт.
>
> **Обёртка** записи — это не значение, поэтому её метаданные в запросах **недоступны**: через `query()` нельзя отбирать по **ключу** хранилища, по **тегам**, переданным в `set(key, value, { tags })`, и по отметкам времени `created` / `updated` / `expires`. Чтобы выбирать записи одного вида, храните в значении поле-признак (например, `type: 'user'`) и запрашивайте его; для массовых операций по тегу используйте `clear({ tags })`. (Свойство, которое называется `tags` *в самом значении*, запросить, конечно, можно: `{ tags: ... }`.)

## Быстрый старт {#quick-start}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();

// Simple query — match fields on the stored value by bare name
const users = await storage.query({
  age: { $gte: 18 }
});

// Complex query
const results = await storage.query({
  $and: [
    { status: 'active' },
    { roles: { $in: ['premium'] } },
    { createdAt: { $gt: new Date('2024-01-01').getTime() } }
  ]
});
```

## Синтаксис запросов {#query-syntax}

### Простые запросы {#basic-queries}

```typescript
// Exact match
await storage.query({ name: 'John' });

// Multiple conditions (implicit AND)
await storage.query({
  age: { $gte: 18 },
  city: 'New York'
});
```

### Операторы сравнения {#comparison-operators}

```typescript
// Numeric comparisons
await storage.query({ age: { $gt: 18 } });   // Greater than
await storage.query({ age: { $gte: 18 } });  // Greater than or equal
await storage.query({ age: { $lt: 65 } });   // Less than
await storage.query({ age: { $lte: 65 } });  // Less than or equal
await storage.query({ age: { $eq: 25 } });   // Equal
await storage.query({ age: { $ne: 25 } });   // Not equal

// Range query (inclusive lo/hi — combined operators are AND-ed)
await storage.query({
  price: { $gte: 10, $lte: 100 }
});
```

### Операторы для строк {#string-operators}

```typescript
// String matching
await storage.query({
  name: { $regex: '^John' },
  email: { $regex: '@example.com$' },
  description: { $regex: 'important' }
});

// Regular expression
await storage.query({
  username: { $regex: /^user_\d+$/ }
});
```

### Операторы для массивов {#array-operators}

```typescript
// Array contains ($in matches when the array holds any listed element).
// `tags` here is an array property ON the stored value — not the metadata tags
// passed to set(key, value, { tags }), which query() cannot see.
await storage.query({
  tags: { $in: ['featured'] }
});

// Array contains any
await storage.query({
  tags: { $in: ['premium', 'featured'] }
});

// Array contains all — $and of memberships
await storage.query({
  // $containsAll = every tag present
  $and: [
    { tags: { $in: ['verified'] } },
    { tags: { $in: ['premium'] } }
  ]
});

// Array length is NOT a supported operator — filter on the results client-side:
const withManyItems = (await storage.query({ items: { $exists: true } }))
  .filter((r) => Array.isArray(r.value.items) && r.value.items.length >= 5);
```

### Логические операторы {#logical-operators}

```typescript
// AND
await storage.query({
  $and: [
    { status: 'active' },
    { age: { $gte: 18 } }
  ]
});

// OR
await storage.query({
  $or: [
    { role: 'admin' },
    { role: 'moderator' }
  ]
});

// NOT
await storage.query({
  $not: { status: 'deleted' }
});
```

### Запросы по датам {#date-queries}

```typescript
// Date comparisons run against timestamp fields you store ON the value.
// (The wrapper's created / updated / expires timestamps are NOT queryable.)
await storage.query({
  createdAt: { $gt: new Date('2024-01-01').getTime() },
  updatedAt: { $lt: Date.now() - 86400000 } // 24 hours ago
});
```

## Сложные запросы {#advanced-queries}

### Запросы по вложенным объектам {#nested-object-queries}

```typescript
// Query nested properties
await storage.query({
  'address.city': 'New York',
  'address.zip': { $regex: '^10' }
});

// Complex nested queries ($in checks array membership)
await storage.query({
  orders: {
    $in: [{
      status: 'completed',
      amount: { $gte: 100 }
    }]
  }
});
```

### Отбор по ключу {#filtering-by-key}

`query()` сопоставляет сохранённое **значение**, а не **ключ** хранилища: `{ key: { $regex: ... } }` ищет в значении свойство с именем `key` (почти никогда не то, что вам нужно). Чтобы выбрать по ключу, получите список ключей, отберите нужные сами и прочитайте их:

```typescript
// Filter keys by pattern (query() cannot do this)
const userKeys = (await storage.keys()).filter((k) => k.startsWith('user:'));
const users = await Promise.all(userKeys.map((k) => storage.get(k)));

// Better: store a discriminator field on the value and query it
await storage.set('user:1', { type: 'user', name: 'John', status: 'active' });
const activeUsers = await storage.query({ type: 'user', status: 'active' });
```

### Запрос по встроенным метаданным {#querying-embedded-metadata}

`metadata` обёртки и размер `size` в байтах в запросах **недоступны**. Если отбирать нужно по таким признакам, положите их в значение обычными полями и запрашивайте по простому имени:

```typescript
await storage.set('doc:1', {
  source: 'api',
  version: 3,
  payload: { /* ... */ }
});

await storage.query({
  source: 'api',
  version: { $gte: 2 }
});
```

## Опции запроса {#query-options}

```typescript
// Limit results
const top10 = await storage.query(condition, {
  limit: 10
});

// Skip results (pagination)
const page2 = await storage.query(condition, {
  skip: 20,
  limit: 10
});

// Sort results (sort keys are bare value-field names — the engine reads value.<field>)
const sorted = await storage.query(condition, {
  sort: {
    createdAt: -1, // Descending
    name: 1        // Ascending
  }
});
```

## Примеры из практики {#real-world-examples}

### Управление пользователями {#user-management}

```typescript
class UserQuery {
  async findActiveUsers() {
    return await storage.query({
      type: 'user',
      status: 'active',
      lastLogin: {
        $gt: Date.now() - 30 * 24 * 60 * 60 * 1000 // 30 days
      }
    });
  }
  
  async findUsersByRole(role: string) {
    return await storage.query({
      type: 'user',
      roles: { $in: [role] }
    });
  }
  
  async findPremiumUsers() {
    return await storage.query({
      type: 'user',
      $or: [
        { subscription: 'premium' },
        { subscription: 'enterprise' }
      ]
    });
  }
}
```

### Каталог товаров {#product-catalog}

```typescript
class ProductQuery {
  async searchProducts(criteria: SearchCriteria) {
    const query: QueryCondition = {
      type: 'product'
    };
    
    if (criteria.category) {
      query.category = criteria.category;
    }
    
    if (criteria.minPrice || criteria.maxPrice) {
      query.price = {
        $gte: criteria.minPrice || 0,
        $lte: criteria.maxPrice || Infinity
      };
    }
    
    if (criteria.inStock) {
      query.stock = { $gt: 0 };
    }
    
    if (criteria.tags?.length) {
      // `tags` is an array property on the product value
      query.tags = { $in: criteria.tags };
    }
    
    return await storage.query(query, {
      sort: { popularity: -1 },
      limit: criteria.limit || 20
    });
  }
}
```

### Аналитика и отчёты {#analytics--reporting}

```typescript
class Analytics {
  async getDailyStats(date: Date) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);
    
    return await storage.query({
      type: 'event',
      createdAt: { $gte: start.getTime(), $lte: end.getTime() }
    });
  }
  
  async getErrorLogs(severity: string) {
    return await storage.query({
      type: 'log',
      level: severity,
      resolved: false
    }, {
      sort: { createdAt: -1 },
      limit: 100
    });
  }
}
```

## Оптимизация производительности {#performance-optimization}

### Выбор хранилища {#storage-choice}

```typescript
// Choose IndexedDB for persistence; query() still scans stored values.
const storage = defineStorage({
  defaultStorages: ['indexedDB', 'memory']
});
```

### Оптимизация запросов {#query-optimization}

```typescript
// query() scans every key in the selected storage and matches the decoded value,
// so keep conditions selective and cap the result set with `limit`.

// Good — selective conditions + a limit
await storage.query({
  type: 'user',
  status: 'active'
}, { limit: 50 });

// Costly — matches a large share of records
await storage.query({
  status: 'active'
});
```

### Кэширование результатов запроса {#caching-query-results}

```typescript
class CachedQuery {
  private cache = new Map();
  
  async query(condition: QueryCondition, ttl = 60000) {
    const cacheKey = JSON.stringify(condition);
    const cached = this.cache.get(cacheKey);
    
    if (cached && cached.expires > Date.now()) {
      return cached.results;
    }
    
    const results = await storage.query(condition);
    this.cache.set(cacheKey, {
      results,
      expires: Date.now() + ttl
    });
    
    return results;
  }
}
```

## Ограничения {#limitations}

1. **Нет соединений**: объединить данные разных ключей нельзя
2. **Нет агрегации**: операций sum, avg и count нет
3. **Ограничение по памяти**: большие результаты могут замедлить работу
4. **Нет индексов**: каждый запрос читает и декодирует все записи хранилища

## Рекомендации {#best-practices}

1. **Используйте префиксы ключей**: по возможности отбирайте по шаблону ключа
2. **Ограничивайте результат**: на больших наборах всегда задавайте лимит
3. **Читайте по ключу**: если ключ известен, используйте `get()`
4. **Кэшируйте результаты**: сохраняйте результат запроса, когда это уместно
5. **Проверяйте скорость**: профилируйте запросы на больших наборах данных

## См. также {#see-also}

- [Справочник API: запросы](../../api/features/query.md)
- [Адаптеры хранилищ](../../api/adapters/README.md)
- [Измерение работы хранилища](../../examples/performance.md)
