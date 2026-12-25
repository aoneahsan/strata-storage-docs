---
title: "Migrar do idb para o Strata Storage"
sidebar_label: "Do idb"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "Quando trocar o IndexedDB com promises do idb por chamadas de chave e valor do Strata Storage: store e chave viram uma string, a cópia e o que se perde."
---

# Migrar do idb

O idb é o IndexedDB com promises: object stores, índices, cursores e transações continuam nas suas mãos. O Strata esconde tudo isso; se você os usa de propósito, esta é a mudança errada. Ela serve quando você só chama `get` e `put` e não quer pensar em termos de IndexedDB, ou precisa do valor também em outro lugar.

## Store e chave viram uma só string {#store-and-key-become-one-string}

| idb | Strata Storage |
|---|---|
| `db.put('drafts', value, key)` | `storage.set('drafts:' + key, value)` |
| `db.get('drafts', key)` | `storage.get('drafts:' + key)` |
| `db.delete('drafts', key)` | `storage.remove('drafts:' + key)` |
| `db.getAllKeys('drafts')` | `storage.keys(/^drafts:/)` |
| `db.getFromIndex(...)` | `storage.query({ field: value })`, uma varredura sem índice |
| `db.transaction(...)` | Sem equivalente: cada chamada é independente |
| `upgrade()` em `openDB` | Não é necessário: não há esquema para versionar |

Se duas gravações precisam dar certo ou falhar juntas, mantenha o idb para esses dados. O prefixo na chave existe porque o Strata tem um só espaço de chaves por adaptador, em vez de object stores com nome; [`namespace`](../configuration.md) é a outra maneira de separá-los.

## Copiar um object store {#copy-one-object-store}

```ts
import { openDB } from 'idb';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'memory'] });

export async function moveDrafts(): Promise<void> {
  if (await storage.get<boolean>('moved:idb-drafts')) return;
  const db = await openDB('app');
  for (const key of await db.getAllKeys('drafts')) {
    await storage.set(`drafts:${String(key)}`, await db.get('drafts', key));
  }
  db.close();
  await storage.set('moved:idb-drafts', true);
}
```

Chamar `openDB` sem versão abre o banco como está e não executa nenhuma atualização. O banco do Strata tem outro nome, então o seu fica intacto até você chamar `deleteDB` do idb, em uma versão posterior, depois que chaves reais forem lidas de volta corretamente.

## O que o idb documenta {#what-idb-documents}

Lemos o README do idb e a página no npm em 24 de dez. de 2026. Eles descrevem o IndexedDB, sem dependências de execução, e param por aí. Outros armazenamentos web, a URL, os nativos e uma API comum à web e ao nativo não aparecem; por isso essas linhas saíram desta tabela. [Confira você mesmo o idb](https://github.com/jakearchibald/idb) ou compare na [página lado a lado](https://stratastorage.aoneahsan.com/compare/idb).

| Armazenamento ou capacidade | idb | Strata Storage |
|---|---|---|
| IndexedDB | Sim ([fonte](https://github.com/jakearchibald/idb/blob/main/README.md), 24 de dez. de 2026) | Sim |
| Sem dependências de execução | Sim ([fonte](https://registry.npmjs.org/idb/latest), 24 de dez. de 2026) | Sim |

| Dado do pacote | idb | Strata Storage |
|---|---|---|
| Licença | ISC ([fonte](https://registry.npmjs.org/idb/latest)) | MIT ([fonte](https://registry.npmjs.org/strata-storage/latest)) |
| Versão no npm | 8.0.4 | 5.0.1 |
| Tamanho do bundle | 1.488 bytes com gzip, 3.599 minificado, versão 8.0.4, 24 de dez. de 2026 | 23.285 bytes com gzip, 83.954 minificado, versão 5.0.1, 25 de dez. de 2026 |
| Downloads por semana | 40.982.312, de 16 de dez. de 2026 a 22 de dez. de 2026 ([fonte](https://api.npmjs.org/downloads/point/last-week/idb)) | 220, de 16 de dez. de 2026 a 22 de dez. de 2026 ([fonte](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Nós mesmos medimos os dois tamanhos em 24 de dez. de 2026: esbuild 0.28.2, a entrada principal inteira, minificada, sem as dependências peer, e depois gzip.
