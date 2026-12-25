---
title: "Guia de consultas: filtrar valores armazenados"
description: "Filtre valores armazenados com as condições no estilo do MongoDB do Strata Storage sobre nomes de campo simples: operadores, opções e limites de uma consulta."
sidebar_label: "Guia de consultas"
---

# Guia de consultas

Como usar consultas parecidas com as do MongoDB para buscar e filtrar dados no Strata Storage.

## Visão geral {#overview}

O Strata Storage oferece um motor de consultas que aceita filtros complexos, com uma sintaxe parecida com a do MongoDB.

> **Importante: as consultas comparam o valor que você armazenou, pelo nome simples do campo.** `storage.query(condition)` avalia cada condição sobre o **valor decodificado** que você armazenou, com nomes de campo **simples** (e pontos para campos aninhados). **Não** ponha o prefixo `value.` nos campos: `{ 'value.age': 18 }` não encontra nada.
>
> O **envelope** do registro não é o valor; por isso os metadados dele **não** podem ser consultados: a **chave** de armazenamento, as **tags** passadas a `set(key, value, { tags })` e as datas `created` / `updated` / `expires` não podem ser filtradas com `query()`. Para escolher registros de um tipo, guarde no valor um campo que os distinga (por exemplo, `type: 'user'`) e consulte-o; para agir em massa por tag, use `clear({ tags })`. (Uma propriedade chamada literalmente `tags` *no seu valor* pode, claro, ser consultada como `{ tags: ... }`.)

## Início rápido {#quick-start}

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

## Sintaxe das consultas {#query-syntax}

### Consultas básicas {#basic-queries}

```typescript
// Exact match
await storage.query({ name: 'John' });

// Multiple conditions (implicit AND)
await storage.query({
  age: { $gte: 18 },
  city: 'New York'
});
```

### Operadores de comparação {#comparison-operators}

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

### Operadores de texto {#string-operators}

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

### Operadores de array {#array-operators}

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

### Operadores lógicos {#logical-operators}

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

### Consultas por data {#date-queries}

```typescript
// Date comparisons run against timestamp fields you store ON the value.
// (The wrapper's created / updated / expires timestamps are NOT queryable.)
await storage.query({
  createdAt: { $gt: new Date('2024-01-01').getTime() },
  updatedAt: { $lt: Date.now() - 86400000 } // 24 hours ago
});
```

## Consultas avançadas {#advanced-queries}

### Consultas em objetos aninhados {#nested-object-queries}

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

### Filtrar por chave {#filtering-by-key}

`query()` compara o **valor** armazenado, não a **chave** de armazenamento: `{ key: { $regex: ... } }` consulta uma propriedade chamada literalmente `key` no seu valor (quase nunca é o que você quer). Para escolher por chave, liste as chaves, filtre-as você mesmo e leia as que precisar:

```typescript
// Filter keys by pattern (query() cannot do this)
const userKeys = (await storage.keys()).filter((k) => k.startsWith('user:'));
const users = await Promise.all(userKeys.map((k) => storage.get(k)));

// Better: store a discriminator field on the value and query it
await storage.set('user:1', { type: 'user', name: 'John', status: 'active' });
const activeUsers = await storage.query({ type: 'user', status: 'active' });
```

### Consultar metadados incluídos no valor {#querying-embedded-metadata}

O `metadata` e o `size` em bytes do envelope **não** podem ser consultados. Se você precisa filtrar por esses atributos, inclua-os como campos comuns do valor e consulte-os pelo nome simples:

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

## Opções de consulta {#query-options}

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

## Exemplos reais {#real-world-examples}

### Gestão de usuários {#user-management}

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

### Catálogo de produtos {#product-catalog}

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

### Análises e relatórios {#analytics--reporting}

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

## Otimização de desempenho {#performance-optimization}

### Escolha do armazenamento {#storage-choice}

```typescript
// Choose IndexedDB for persistence; query() still scans stored values.
const storage = defineStorage({
  defaultStorages: ['indexedDB', 'memory']
});
```

### Otimização das consultas {#query-optimization}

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

### Cache dos resultados {#caching-query-results}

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

## Limitações {#limitations}

1. **Sem joins**: não dá para unir dados de chaves diferentes
2. **Sem agregação**: não há sum, avg nem count
3. **Limites de memória**: conjuntos grandes de resultados podem afetar o desempenho
4. **Sem índices**: cada consulta lê e decodifica todos os registros do armazenamento

## Boas práticas {#best-practices}

1. **Use prefixos nas chaves**: filtre pelo padrão da chave quando possível
2. **Limite os resultados**: use sempre limites em volumes grandes
3. **Leia pela chave**: use `get()` quando já souber a chave
4. **Guarde os resultados em cache**: quando fizer sentido
5. **Teste o desempenho**: meça as consultas com volumes grandes

## Veja também {#see-also}

- [Referência da API: consultas](../../api/features/query.md)
- [Adaptadores de armazenamento](../../api/adapters/README.md)
- [Medir o trabalho de armazenamento](../../examples/performance.md)
