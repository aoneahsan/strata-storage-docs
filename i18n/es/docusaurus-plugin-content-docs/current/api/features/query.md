---
title: "API de consultas: operadores y opciones"
sidebar_label: "API de consultas"
description: "La API query() de Strata Storage: operadores admitidos, opciones, ejemplos con campos del valor, composición lógica y por qué aquí no se filtran claves."
---
# API de consultas

Consultas y filtros avanzados para los datos guardados.

## Resumen {#overview}

Strata Storage incluye un motor de consultas sin dependencias, con operadores al estilo de MongoDB. Una consulta se compara con el **valor decodificado**, el objeto exacto que pasaste a `set()`, mediante **nombres de campo simples** (por ejemplo, `{ price: { $gte: 10 } }`, o una ruta con puntos como `{ 'address.city': 'NYC' }` para un campo anidado).

El único método de consulta es `query(condition, options?)`. Devuelve un arreglo de objetos `{ key, value }`.

> **Lo que NO se puede consultar.** `query()` solo ve el valor guardado. Los campos del envoltorio `key`, `tags`, `created`, `updated`, `expires` y `metadata` **no** se pueden consultar: una condición como `{ tags: { $in: ['work'] } }` o `{ 'value.price': 1 }` no encuentra nada. Para filtrar por clave, usa `storage.keys(pattern)`; para actuar sobre elementos con etiquetas, usa `storage.clear({ tags: ['work'] })`.

> **No** existe un método `queryKeys()` ni `queryValues()`. Obtén las claves o los valores a partir de los resultados: `(await storage.query(...)).map(r => r.key)`.

> Las consultas **no necesitan configuración**: no hay un bloque `query`. Guarda tus datos con `set()` y llama a `query()`.

## Ejemplo rápido {#quick-example}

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

## Guardar datos {#storing-data}

`query()` filtra por los campos que están **dentro** del valor guardado, así que pon en el objeto todo aquello por lo que quieras filtrar:

```typescript
await storage.set('doc1', { title: 'Meeting Notes', category: 'work', priority: 1 });
await storage.set('doc2', { title: 'Personal Reminder', category: 'personal', priority: 3 });
await storage.set('doc3', { title: 'Project Plan', category: 'work', priority: 2 });
```

> La opción `tags` de `set()` (`{ tags: ['work'] }`) sigue siendo útil, pero los elementos con etiquetas se eligen con `storage.clear({ tags })`, no con `query()`.

## Operadores admitidos {#supported-operators}

El motor de consultas admite **solo** estos operadores:

| Operador | Significado |
|----------|---------|
| `$eq` / `$ne` | Igual a / distinto de |
| `$gt` / `$gte` / `$lt` / `$lte` | Comparación de números, cadenas o fechas |
| `$in` / `$nin` | El valor es (o no es) uno de un arreglo; en un campo que contiene un arreglo (por ejemplo, un arreglo `roles` dentro del valor), coincide cuando el campo contiene alguno de los valores indicados |
| `$regex` | Coincidencia con una expresión regular en un campo de texto |
| `$exists` | El campo existe o no existe |
| `$type` | El campo es de un tipo de JS (`'string'`, `'number'`, `'array'`, `'date'`, ...) |
| `$and` / `$or` / `$not` | Composición lógica de condiciones |

> **No** hay `$startsWith`, `$endsWith`, `$contains` ni `$between`. Usa `$regex` para buscar por prefijo (`{ $regex: '^value' }`) o por parte del texto (`{ $regex: 'value' }`), y `$gte` + `$lte` para rangos.

## query(condition, options?) {#querycondition-options}

Consulta datos según una condición:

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

Obtén solo las claves o los valores que coinciden a partir de los resultados:

```typescript
const matches = await storage.query({ category: 'work' });
const keys = matches.map(r => r.key);     // ['doc1', 'doc3']
const values = matches.map(r => r.value); // [{...}, {...}]
```

## Ejemplos de consultas {#query-examples}

### Filtrar por clave (no con `query()`) {#filtering-by-key-not-via-query}

`query()` no puede filtrar por clave: `key` es un campo del envoltorio, no parte del valor guardado. Usa `storage.keys(pattern)` para buscar claves:

```typescript
// Keys starting with 'user:'
await storage.keys('user:');

// Keys matching a RegExp
await storage.keys(/^user:.*$/);
```

### Comparar campos del valor {#match-value-fields}

Usa nombres de campo simples; para un campo anidado, usa una ruta con puntos desde la raíz del valor (por ejemplo, `'address.city'`).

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

### Composición lógica {#logical-composition}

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

> **Las etiquetas no se pueden consultar.** Una condición sobre `tags` no encuentra nada. Para actuar sobre elementos con etiquetas usa `storage.clear({ tags: ['work'] })`.

### Combinar criterios {#combine-criteria}

```typescript
// Multiple value fields are ANDed together
await storage.query({
  status: 'published',
  category: 'work'
});
```

## Opciones de consulta {#query-options}

`query()` acepta un segundo argumento opcional para ordenar, paginar y elegir campos. Usa **nombres de campo simples** en todas partes (el motor los busca en el valor guardado).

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

## Ejemplo real {#real-world-example}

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

## Rendimiento {#performance}

- `query()` lee y decodifica todas las claves del adaptador de destino y luego filtra en memoria; no hay un índice.
- Reduce primero el conjunto: elige un almacén con `{ storage }` o filtra antes las claves con `storage.keys(pattern)`.
- Usa `limit` / `skip` para paginar conjuntos de resultados grandes.

## Referencia de la API {#api-reference}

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

## Ver también {#see-also}

- [API de TTL](./ttl.md)
- [API de sincronización](./sync.md)
- [API de migración](./migration.md)
