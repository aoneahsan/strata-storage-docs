---
title: "API de requêtes : opérateurs et options"
sidebar_label: "API de requêtes"
description: "L’API query() de Strata Storage : les opérateurs, les options, des exemples sur les champs d’une valeur, la logique, et pourquoi les clés n’y sont pas."
---
# API de requêtes

Des requêtes et des filtres avancés sur les données stockées.

## Vue d’ensemble {#overview}

Strata Storage inclut un moteur de requêtes sans dépendance, avec des opérateurs à la façon de MongoDB. Une requête compare la **valeur utilisateur décodée**, l’objet exact que vous avez passé à `set()`, par ses **noms de champ simples** (par exemple `{ price: { $gte: 10 } }`, ou un chemin pointé comme `{ 'address.city': 'NYC' }` pour un champ imbriqué).

La seule méthode de requête est `query(condition, options?)`. Elle renvoie un tableau d’objets `{ key, value }`.

> **Ce qui n’est PAS interrogeable.** `query()` ne voit que la valeur stockée. Les champs de l’enveloppe `key`, `tags`, `created`, `updated`, `expires` et `metadata` ne sont **pas** interrogeables : une condition comme `{ tags: { $in: ['work'] } }` ou `{ 'value.price': 1 }` ne correspond à rien. Pour filtrer par clé, utilisez `storage.keys(pattern)` ; pour agir sur des éléments étiquetés, utilisez `storage.clear({ tags: ['work'] })`.

> Il n’y a **pas** de méthode `queryKeys()` ni `queryValues()`. Tirez les clés ou les valeurs des résultats : `(await storage.query(...)).map(r => r.key)`.

> Les requêtes ne demandent **aucune configuration** : il n’y a pas de bloc `query`. Écrivez vos données avec `set()` et appelez `query()`.

## Exemple rapide {#quick-example}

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

## Stocker des données {#storing-data}

`query()` filtre sur les champs **à l’intérieur** de la valeur stockée : mettez donc dans l’objet tout ce que vous voulez filtrer :

```typescript
await storage.set('doc1', { title: 'Meeting Notes', category: 'work', priority: 1 });
await storage.set('doc2', { title: 'Personal Reminder', category: 'personal', priority: 3 });
await storage.set('doc3', { title: 'Project Plan', category: 'work', priority: 2 });
```

> L’option `tags` de `set()` (`{ tags: ['work'] }`) reste utile, mais on choisit les éléments étiquetés avec `storage.clear({ tags })`, pas avec `query()`.

## Opérateurs pris en charge {#supported-operators}

Le moteur de requêtes accepte **uniquement** ces opérateurs :

| Opérateur | Signification |
|----------|---------|
| `$eq` / `$ne` | Égal / différent |
| `$gt` / `$gte` / `$lt` / `$lte` | Comparaison de nombres / chaînes / dates |
| `$in` / `$nin` | La valeur est (ou n’est pas) dans un tableau ; pour un champ qui contient un tableau (par exemple un tableau `roles` dans la valeur), correspond si le champ contient l’une des valeurs listées |
| `$regex` | Correspondance d’expression régulière sur un champ de type chaîne |
| `$exists` | Le champ est présent / absent |
| `$type` | Le champ est d’un type JS (`'string'`, `'number'`, `'array'`, `'date'`, ...) |
| `$and` / `$or` / `$not` | Composition logique de sous-conditions |

> Il n’y a **pas** de `$startsWith`, `$endsWith`, `$contains` ni `$between`. Utilisez `$regex` pour un préfixe (`{ $regex: '^value' }`) ou une sous-chaîne (`{ $regex: 'value' }`), et `$gte` + `$lte` pour un intervalle.

## query(condition, options?) {#querycondition-options}

Interrogez les données avec une condition :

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

N’obtenez que les clés ou les valeurs correspondantes en transformant les résultats :

```typescript
const matches = await storage.query({ category: 'work' });
const keys = matches.map(r => r.key);     // ['doc1', 'doc3']
const values = matches.map(r => r.value); // [{...}, {...}]
```

## Exemples de requêtes {#query-examples}

### Filtrer par clé (sans `query()`) {#filtering-by-key-not-via-query}

`query()` ne peut pas filtrer par clé : `key` est un champ de l’enveloppe, pas de la valeur stockée. Pour chercher des clés, utilisez `storage.keys(pattern)` :

```typescript
// Keys starting with 'user:'
await storage.keys('user:');

// Keys matching a RegExp
await storage.keys(/^user:.*$/);
```

### Comparer les champs d’une valeur {#match-value-fields}

Utilisez des noms de champ simples ; pour un champ imbriqué, un chemin pointé depuis la racine de la valeur (par exemple `'address.city'`).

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

### Composition logique {#logical-composition}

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

> **Les étiquettes ne sont pas interrogeables.** Une condition sur `tags` ne correspond à rien. Pour agir sur des éléments étiquetés, utilisez `storage.clear({ tags: ['work'] })`.

### Combiner des critères {#combine-criteria}

```typescript
// Multiple value fields are ANDed together
await storage.query({
  status: 'published',
  category: 'work'
});
```

## Options de requête {#query-options}

`query()` accepte un second argument facultatif pour le tri, la pagination et la projection. Utilisez partout des **noms de champ simples** (le moteur les cherche dans la valeur stockée).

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

## Exemple concret {#real-world-example}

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

## Performances {#performance}

- `query()` lit et décode chaque clé de l’adaptateur visé, puis filtre en mémoire : il n’y a pas d’index.
- Réduisez d’abord l’ensemble : choisissez un seul stockage avec `{ storage }`, ou filtrez les clés avant avec `storage.keys(pattern)`.
- Utilisez `limit` / `skip` pour paginer de grands résultats.

## Référence de l’API {#api-reference}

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

## Voir aussi {#see-also}

- [API du TTL](./ttl.md)
- [API de synchronisation](./sync.md)
- [API de migration](./migration.md)
