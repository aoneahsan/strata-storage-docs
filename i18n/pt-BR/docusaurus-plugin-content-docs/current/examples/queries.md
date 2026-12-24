---
title: "Consultar valores armazenados"
topics: [examples, query]
description: "Consulte valores decodificados do Strata Storage no navegador com os operadores e opções aceitos, e conheça os limites: nem chaves, nem envelope, nem índices."
---

# Consultar valores armazenados

O `query()` do Strata Storage lê os valores do adaptador escolhido e compara os campos do valor decodificado. Não consulta chaves de armazenamento, metadados do envelope nem índices de banco de dados.

- [Gravar e ler no navegador](#round-trip)
- [Operadores e opções do resultado](#operators)
- [Limites](#limits)

<a id="round-trip"></a>
## 🔎 Gravar e ler no navegador {#round-trip}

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

O objeto passado a `query()` nomeia diretamente os campos do valor. Use `status`, não `value.status`; a `key` retornada fica fora do valor e não é um campo de condição.

<a id="operators"></a>
## 🧭 Operadores e opções do resultado {#operators}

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

As comparações aceitas incluem `$eq`, `$ne`, `$gt`, `$gte`, `$lt`, `$lte`, `$in`, `$nin`, `$regex`, `$exists` e `$type`. `$and`, `$or` e `$not` combinam condições. `$in` encontra um campo do tipo array quando qualquer operando listado aparece nesse array; não examina as tags do envelope do Strata.

`sort`, `skip` e `limit` ajustam o array retornado depois da comparação. `select` projeta campos do valor. O resultado continua sendo um array de registros `{ key, value }`.

<a id="limits"></a>
## ⚠️ Limites {#limits}

`query()` varre as chaves do adaptador escolhido e decodifica os valores. Os adaptadores `indexedDB` e `sqlite` não expõem índices de banco de dados por `StrataConfig`. Para conjuntos grandes ou compartilhados, consulte e agregue no seu servidor; esta API do cliente serve para dados locais limitados.
