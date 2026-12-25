---
title: "Guide des requêtes : filtrer les valeurs stockées"
description: "Filtrez les valeurs stockées avec les conditions à la MongoDB de Strata Storage, par simples noms de champs : opérateurs, options et limites."
sidebar_label: "Guide des requêtes"
---

# Guide des requêtes

Comment utiliser des requêtes à la MongoDB pour chercher et filtrer des données dans Strata Storage.

## Vue d’ensemble {#overview}

Strata Storage fournit un moteur de requêtes puissant, avec des filtres complexes proches de la syntaxe de MongoDB.

> **Important : les requêtes comparent la valeur que vous avez stockée, par simple nom de champ.** `storage.query(condition)` évalue chaque condition sur la **valeur décodée** que vous avez stockée, avec des noms de champs **simples** (et la notation à points pour les champs imbriqués). Ne mettez **pas** de préfixe `value.` : `{ 'value.age': 18 }` ne trouve rien.
>
> L’**enveloppe** de l’enregistrement n’est pas la valeur : ses métadonnées ne sont donc **pas** interrogeables. La **clé** de stockage, les **étiquettes** passées à `set(key, value, { tags })` et les horodatages `created` / `updated` / `expires` ne peuvent pas être filtrés avec `query()`. Pour choisir un genre d’enregistrement, stockez un champ distinctif dans la valeur (par exemple `type: 'user'`) et interrogez-le ; pour agir en masse par étiquette, utilisez `clear({ tags })`. (Une propriété nommée littéralement `tags` *dans votre valeur* est bien sûr interrogeable avec `{ tags: ... }`.)

## Démarrage rapide {#quick-start}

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

## Syntaxe des requêtes {#query-syntax}

### Requêtes de base {#basic-queries}

```typescript
// Exact match
await storage.query({ name: 'John' });

// Multiple conditions (implicit AND)
await storage.query({
  age: { $gte: 18 },
  city: 'New York'
});
```

### Opérateurs de comparaison {#comparison-operators}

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

### Opérateurs de chaînes {#string-operators}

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

### Opérateurs de tableaux {#array-operators}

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

### Opérateurs logiques {#logical-operators}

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

### Requêtes sur des dates {#date-queries}

```typescript
// Date comparisons run against timestamp fields you store ON the value.
// (The wrapper's created / updated / expires timestamps are NOT queryable.)
await storage.query({
  createdAt: { $gt: new Date('2024-01-01').getTime() },
  updatedAt: { $lt: Date.now() - 86400000 } // 24 hours ago
});
```

## Requêtes avancées {#advanced-queries}

### Requêtes sur des objets imbriqués {#nested-object-queries}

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

### Filtrer par clé {#filtering-by-key}

`query()` compare la **valeur** stockée, pas la **clé** de stockage : `{ key: { $regex: ... } }` interroge une propriété nommée littéralement `key` dans votre valeur (presque jamais ce que vous voulez). Pour choisir par clé, listez les clés, filtrez-les vous-même, puis lisez celles dont vous avez besoin :

```typescript
// Filter keys by pattern (query() cannot do this)
const userKeys = (await storage.keys()).filter((k) => k.startsWith('user:'));
const users = await Promise.all(userKeys.map((k) => storage.get(k)));

// Better: store a discriminator field on the value and query it
await storage.set('user:1', { type: 'user', name: 'John', status: 'active' });
const activeUsers = await storage.query({ type: 'user', status: 'active' });
```

### Interroger des métadonnées intégrées {#querying-embedded-metadata}

Les `metadata` et la taille `size` en octets de l’enveloppe ne sont **pas** interrogeables. Si vous devez filtrer sur de tels attributs, mettez-les comme champs ordinaires dans la valeur et interrogez-les par leur simple nom :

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

## Options de requête {#query-options}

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

## Exemples concrets {#real-world-examples}

### Gestion des utilisateurs {#user-management}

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

### Catalogue de produits {#product-catalog}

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

### Analyse et rapports {#analytics--reporting}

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

## Optimiser la performance {#performance-optimization}

### Choix du stockage {#storage-choice}

```typescript
// Choose IndexedDB for persistence; query() still scans stored values.
const storage = defineStorage({
  defaultStorages: ['indexedDB', 'memory']
});
```

### Optimiser les requêtes {#query-optimization}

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

### Mettre en cache les résultats de requêtes {#caching-query-results}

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

## Limites {#limitations}

1. **Pas de jointures** : impossible de joindre des données entre clés
2. **Pas d’agrégation** : pas d’opérations sum, avg ou count
3. **Limites de mémoire** : de gros ensembles de résultats peuvent peser sur la performance
4. **Pas d’index** : chaque requête lit et décode tous les enregistrements du stockage

## Bonnes pratiques {#best-practices}

1. **Utilisez des préfixes de clé** : filtrez par motif de clé quand c’est possible
2. **Limitez les résultats** : fixez toujours une limite pour de grands volumes
3. **Lisez par clé** : utilisez `get()` quand vous connaissez déjà la clé
4. **Mettez en cache** : gardez les résultats de requêtes quand cela convient
5. **Testez la performance** : mesurez les requêtes sur de grands volumes

## Voir aussi {#see-also}

- [Référence de l’API : requêtes](../../api/features/query.md)
- [Adaptateurs de stockage](../../api/adapters/README.md)
- [Mesurer le travail de stockage](../../examples/performance.md)
