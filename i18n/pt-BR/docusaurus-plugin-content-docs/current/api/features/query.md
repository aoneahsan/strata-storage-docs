---
title: "API de consultas: operadores e opções"
sidebar_label: "API de consultas"
description: "A API query() do Strata Storage: operadores aceitos, opções, exemplos sobre campos do valor, composição lógica e por que as chaves não são filtradas aqui."
---
# API de consultas

Consulta e filtragem avançadas dos dados armazenados.

## Visão geral {#overview}

O Strata Storage inclui um motor de consultas sem dependências, com operadores no estilo do MongoDB. Uma consulta compara o **valor do usuário decodificado**, exatamente o objeto que você passou a `set()`, com **nomes de campo simples** (por exemplo, `{ price: { $gte: 10 } }`, ou um caminho com pontos como `{ 'address.city': 'NYC' }` para um campo aninhado).

O único método de consulta é `query(condition, options?)`. Ele retorna um array de objetos `{ key, value }`.

> **O que NÃO pode ser consultado.** `query()` só vê o valor armazenado. Os campos do envelope `key`, `tags`, `created`, `updated`, `expires` e `metadata` **não** podem ser consultados: uma condição como `{ tags: { $in: ['work'] } }` ou `{ 'value.price': 1 }` não encontra nada. Para filtrar por chave, use `storage.keys(pattern)`; para agir sobre itens com tags, use `storage.clear({ tags: ['work'] })`.

> **Não** existe método `queryKeys()` nem `queryValues()`. Obtenha as chaves ou os valores percorrendo os resultados: `(await storage.query(...)).map(r => r.key)`.

> A consulta **não exige configuração**; não existe bloco `query` na configuração. Basta gravar os dados com `set()` e chamar `query()`.

## Exemplo rápido {#quick-example}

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

## Armazenar dados {#storing-data}

`query()` filtra pelos campos **dentro** do valor armazenado; portanto, coloque no objeto tudo o que você quiser filtrar:

```typescript
await storage.set('doc1', { title: 'Meeting Notes', category: 'work', priority: 1 });
await storage.set('doc2', { title: 'Personal Reminder', category: 'personal', priority: 3 });
await storage.set('doc3', { title: 'Project Plan', category: 'work', priority: 2 });
```

> A opção `tags` de `set()` (`{ tags: ['work'] }`) continua útil, mas os itens com tags são escolhidos com `storage.clear({ tags })`, não com `query()`.

## Operadores aceitos {#supported-operators}

O motor de consultas aceita **somente** estes operadores:

| Operador | Significado |
|----------|---------|
| `$eq` / `$ne` | Igual / diferente |
| `$gt` / `$gte` / `$lt` / `$lte` | Comparação de números / strings / datas |
| `$in` / `$nin` | O valor é (ou não) um dos valores de um array; em um campo do tipo array (por exemplo, um array `roles` dentro do valor), corresponde quando o campo contém qualquer um dos valores listados |
| `$regex` | Correspondência por expressão regular em um campo de texto |
| `$exists` | O campo está presente / ausente |
| `$type` | O campo é de um tipo JS (`'string'`, `'number'`, `'array'`, `'date'`, ...) |
| `$and` / `$or` / `$not` | Composição lógica de subcondições |

> **Não** existem `$startsWith`, `$endsWith`, `$contains` nem `$between`. Use `$regex` para um prefixo (`{ $regex: '^value' }`) ou um trecho (`{ $regex: 'value' }`), e `$gte` + `$lte` para intervalos.

## query(condition, options?) {#querycondition-options}

Consulte dados com uma condição:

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

Obtenha só as chaves ou só os valores percorrendo os resultados:

```typescript
const matches = await storage.query({ category: 'work' });
const keys = matches.map(r => r.key);     // ['doc1', 'doc3']
const values = matches.map(r => r.value); // [{...}, {...}]
```

## Exemplos de consultas {#query-examples}

### Filtrar por chave (sem `query()`) {#filtering-by-key-not-via-query}

`query()` não consegue filtrar por chave: `key` é um campo do envelope, não faz parte do valor armazenado. Use `storage.keys(pattern)` para isso:

```typescript
// Keys starting with 'user:'
await storage.keys('user:');

// Keys matching a RegExp
await storage.keys(/^user:.*$/);
```

### Comparar campos do valor {#match-value-fields}

Use nomes de campo simples; para um campo aninhado, use um caminho com pontos a partir da raiz do valor (por exemplo, `'address.city'`).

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

### Composição lógica {#logical-composition}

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

> **As tags não podem ser consultadas.** Uma condição sobre `tags` não encontra nada. Para agir sobre itens com tags, use `storage.clear({ tags: ['work'] })`.

### Combinar critérios {#combine-criteria}

```typescript
// Multiple value fields are ANDed together
await storage.query({
  status: 'published',
  category: 'work'
});
```

## Opções de consulta {#query-options}

`query()` aceita um segundo argumento opcional para ordenar, paginar e projetar. Use **nomes de campo simples do valor** em todo lugar (o motor os resolve sobre o valor armazenado).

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

## Exemplo real {#real-world-example}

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

## Desempenho {#performance}

- `query()` lê e decodifica todas as chaves do adaptador escolhido e depois filtra em memória; não há índice.
- Reduza primeiro o conjunto de trabalho: escolha um armazenamento com `{ storage }` ou filtre antes as chaves com `storage.keys(pattern)`.
- Use `limit` / `skip` para paginar conjuntos grandes de resultados.

## Referência da API {#api-reference}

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

## Veja também {#see-also}

- [API de TTL](./ttl.md)
- [API de sincronização](./sync.md)
- [API de migração](./migration.md)
