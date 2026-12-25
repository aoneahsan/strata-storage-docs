---
title: "Guía de consultas: filtrar valores guardados"
description: "Filtra valores guardados con las condiciones de Strata Storage al estilo de MongoDB, con nombres de campo simples: operadores, opciones y límites."
sidebar_label: "Guía de consultas"
---

# Guía de consultas

Cómo usar consultas al estilo de MongoDB para buscar y filtrar datos en Strata Storage.

## Resumen {#overview}

Strata Storage ofrece un motor de consultas que admite filtros complejos, con una sintaxis parecida a la de MongoDB.

> **Importante: las consultas comparan el valor que guardaste, por nombre de campo simple.** `storage.query(condition)` evalúa cada condición sobre el **valor decodificado** que guardaste, con nombres de campo **simples** (y notación de puntos para los campos anidados). **No** pongas el prefijo `value.` a los campos: `{ 'value.age': 18 }` no encuentra nada.
>
> El **envoltorio** del registro no es el valor, así que sus metadatos **no** se pueden consultar: la **clave** de almacenamiento, las **etiquetas** que pasas a `set(key, value, { tags })` y las marcas de tiempo `created` / `updated` / `expires` no se pueden filtrar con `query()`. Para elegir registros de un tipo, guarda en el valor un campo que lo indique (por ejemplo, `type: 'user'`) y consúltalo; para operar en grupo por etiqueta, usa `clear({ tags })`. (Una propiedad llamada literalmente `tags` *en tu valor* sí se puede consultar como `{ tags: ... }`.)

## Inicio rápido {#quick-start}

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

## Sintaxis de las consultas {#query-syntax}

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

### Operadores de comparación {#comparison-operators}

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

### Operadores de arreglos {#array-operators}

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

### Consultas de fechas {#date-queries}

```typescript
// Date comparisons run against timestamp fields you store ON the value.
// (The wrapper's created / updated / expires timestamps are NOT queryable.)
await storage.query({
  createdAt: { $gt: new Date('2024-01-01').getTime() },
  updatedAt: { $lt: Date.now() - 86400000 } // 24 hours ago
});
```

## Consultas avanzadas {#advanced-queries}

### Consultas en objetos anidados {#nested-object-queries}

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

### Filtrar por clave {#filtering-by-key}

`query()` compara el **valor** guardado, no la **clave** de almacenamiento: `{ key: { $regex: ... } }` consulta una propiedad llamada literalmente `key` en tu valor (casi nunca es lo que quieres). Para elegir por clave, enumera las claves, fíltralas tú y luego lee las que necesites:

```typescript
// Filter keys by pattern (query() cannot do this)
const userKeys = (await storage.keys()).filter((k) => k.startsWith('user:'));
const users = await Promise.all(userKeys.map((k) => storage.get(k)));

// Better: store a discriminator field on the value and query it
await storage.set('user:1', { type: 'user', name: 'John', status: 'active' });
const activeUsers = await storage.query({ type: 'user', status: 'active' });
```

### Consultar metadatos incluidos en el valor {#querying-embedded-metadata}

Los `metadata` del envoltorio y el `size` en bytes **no** se pueden consultar. Si necesitas filtrar por esos datos, inclúyelos como campos normales del valor y consúltalos por su nombre simple:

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

## Opciones de consulta {#query-options}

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

## Ejemplos de casos reales {#real-world-examples}

### Gestión de usuarios {#user-management}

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

### Catálogo de productos {#product-catalog}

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

### Analítica e informes {#analytics--reporting}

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

## Optimización del rendimiento {#performance-optimization}

### Elección del almacén {#storage-choice}

```typescript
// Choose IndexedDB for persistence; query() still scans stored values.
const storage = defineStorage({
  defaultStorages: ['indexedDB', 'memory']
});
```

### Optimizar las consultas {#query-optimization}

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

### Guardar en caché los resultados {#caching-query-results}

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

## Limitaciones {#limitations}

1. **Sin uniones**: no se pueden unir datos de varias claves
2. **Sin agregación**: no hay sumas, promedios ni recuentos
3. **Límites de memoria**: los conjuntos de resultados grandes pueden afectar el rendimiento
4. **Sin índices**: cada consulta lee y decodifica todos los registros del almacén

## Buenas prácticas {#best-practices}

1. **Usa prefijos de clave**: filtra por patrón de clave cuando sea posible
2. **Limita los resultados**: usa siempre un límite con conjuntos de datos grandes
3. **Lee por clave**: usa `get()` cuando ya conoces la clave
4. **Guarda los resultados**: conserva en caché los resultados cuando convenga
5. **Prueba el rendimiento**: mide las consultas con conjuntos de datos grandes

## Ver también {#see-also}

- [Referencia de la API: consultas](../../api/features/query.md)
- [Adaptadores de almacenamiento](../../api/adapters/README.md)
- [Medir el trabajo de almacenamiento](../../examples/performance.md)
