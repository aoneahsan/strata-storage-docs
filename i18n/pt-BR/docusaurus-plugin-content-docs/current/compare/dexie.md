---
title: "Migrar do Dexie.js para o Strata Storage"
sidebar_label: "Do Dexie.js"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "Quando um banco Dexie.js pode virar dados de chave e valor no Strata Storage: chamadas de tabela para chaves, copiar uma tabela, conferir e quando ficar."
---

# Migrar do Dexie.js

O Dexie.js é um banco de dados: esquemas com versão, índices, gravações em massa, consultas ao vivo. O Strata Storage é uma camada de chave e valor. Se as suas consultas dependem de índices ou as suas tabelas têm muitos milhares de linhas, fique com o Dexie: `storage.query()` lê e decodifica todas as chaves do armazenamento em vez de usar um índice. Este guia serve a um caso menor, em que o Dexie acabou guardando ajustes, rascunhos e caches e você também precisa de armazenamentos nativos.

## De chamadas de tabela para chaves {#from-table-calls-to-keys}

| Dexie.js | Strata Storage |
|---|---|
| `db.table('drafts').put(row)` | `storage.set('draft:' + row.id, row)` |
| `db.table('drafts').get(id)` | `storage.get('draft:' + id)` |
| `db.table('drafts').delete(id)` | `storage.remove('draft:' + id)` |
| `db.table('drafts').where(...)` | `storage.query({ type: 'draft', ... })` |
| `liveQuery(...)` | `storage.subscribe(callback)` |
| `db.version(n).stores(...)` | Sem equivalente: não há esquema |

As consultas comparam campos do valor que você armazenou, não a chave nem as tags; por isso um campo `type` em cada valor é o jeito de escolher um tipo de registro ([guia de consultas](../guides/features/queries.md)).

## Copiar uma tabela {#copy-one-table}

```ts
import Dexie from 'dexie';
import { defineStorage } from 'strata-storage';

interface Draft {
  id: number;
  title: string;
  updatedAt: number;
}

const db = new Dexie('app');
db.version(1).stores({ drafts: 'id,updatedAt' });

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'memory'] });

export async function moveDrafts(): Promise<void> {
  if (await storage.get<boolean>('moved:dexie-drafts')) return;
  const rows = await db.table<Draft, number>('drafts').toArray();
  for (const row of rows) {
    await storage.set(`draft:${row.id}`, { ...row, type: 'draft' }, { tags: ['drafts'] });
  }
  await storage.set('moved:dexie-drafts', true);
}
```

## Ler de volta {#reading-it-back}

```ts
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ defaultStorages: ['indexedDB', 'memory'] });
const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

const recent = await storage.query<{ title: string }>({ type: 'draft', updatedAt: { $gt: weekAgo } });
console.log(recent.map(({ key, value }) => `${key}: ${value.title}`));

await storage.clear({ tags: ['drafts'] });
```

Os resultados não vêm ordenados por um índice; ordene-os você mesmo. Meça uma consulta com um volume realista dos seus dados antes de excluir o código do Dexie.

## Dexie.js, pelas próprias páginas {#dexiejs-from-its-own-pages}

Em 24 de dez. de 2026, o README e a página do Dexie no npm confirmam o IndexedDB e nenhuma dependência de execução. Eles não falam de localStorage, sessionStorage, cookies, URL, Keychain, armazenamento seguro do Android, preferências nativas nem de uma só API para armazenamentos web e nativos; por isso essas linhas não aparecem. Uma página não falar de algo não é o mesmo que a biblioteca não ter: [confira você mesmo o Dexie.js](https://dexie.org) ou abra a [página lado a lado](https://stratastorage.aoneahsan.com/compare/dexie).

| Armazenamento ou capacidade | Dexie.js | Strata Storage |
|---|---|---|
| IndexedDB | Sim ([fonte](https://github.com/dexie/Dexie.js/blob/master/README.md), 24 de dez. de 2026) | Sim |
| Sem dependências de execução | Sim ([fonte](https://registry.npmjs.org/dexie/latest), 24 de dez. de 2026) | Sim |

| Dado do pacote | Dexie.js | Strata Storage |
|---|---|---|
| Licença | Apache-2.0 ([fonte](https://registry.npmjs.org/dexie/latest)) | MIT ([fonte](https://registry.npmjs.org/strata-storage/latest)) |
| Versão no npm | 4.4.7 | 5.0.1 |
| Tamanho do bundle | 32.804 bytes com gzip, 100.611 minificado, versão 4.4.7, 24 de dez. de 2026 | 23.285 bytes com gzip, 83.954 minificado, versão 5.0.1, 25 de dez. de 2026 |
| Downloads por semana | 3.783.372, de 16 de dez. de 2026 a 22 de dez. de 2026 ([fonte](https://api.npmjs.org/downloads/point/last-week/dexie)) | 220, de 16 de dez. de 2026 a 22 de dez. de 2026 ([fonte](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Nós mesmos medimos os dois tamanhos em 24 de dez. de 2026: esbuild 0.28.2, a entrada principal inteira, minificada, sem as dependências peer, e depois gzip.
