---
title: "Migrar do idb-keyval para o Strata Storage"
sidebar_label: "Do idb-keyval"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "Passe do idb-keyval para o Strata Storage: os mesmos verbos get, set e del, como levar as entradas e quanto pesa ter expiração e criptografia no pacote."
---

# Migrar do idb-keyval

O idb-keyval tem uma fração do tamanho do Strata Storage (os números estão abaixo). Se chave e valor no IndexedDB é tudo o que você precisa, fique com ele. O motivo para mudar é a expiração, a criptografia ou a sincronização entre abas que você teria de escrever em volta dele, ou valores que também precisam chegar a um armazenamento nativo.

## Os mesmos verbos, uma opção a mais {#same-verbs-one-extra-option}

| idb-keyval | Strata Storage |
|---|---|
| `set(key, value)` | `storage.set(key, value, { storage: 'indexedDB' })` |
| `get(key)` | `storage.get(key, { storage: 'indexedDB' })` |
| `del(key)` | `storage.remove(key, { storage: 'indexedDB' })` |
| `keys()` | `storage.keys(undefined, { storage: 'indexedDB' })` |
| `clear()` | `storage.clear({ storage: 'indexedDB' })` |
| `createStore(db, store)` | `defineStorage({ adapters: { indexedDB: { dbName } } })` |

`defaultStorages: ['indexedDB']` evita repetir a opção `storage` em cada chamada. `setMany`, `getMany` e `update` não têm equivalente direto: percorra com `set()` e `get()`.

## Levar as entradas existentes {#carry-existing-entries-over}

O idb-keyval aceita qualquer chave válida do IndexedDB: números, datas e arrays, além de strings. No Strata as chaves são strings, então decida o que as outras viram. Isto mantém as strings e transforma números em strings.

```ts
import { entries } from 'idb-keyval';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'memory'] });

export async function moveFromIdbKeyval(): Promise<void> {
  if (await storage.get<boolean>('moved:idb-keyval')) return;
  for (const [key, value] of await entries()) {
    if (typeof key === 'string' || typeof key === 'number') {
      await storage.set(String(key), value);
    }
  }
  await storage.set('moved:idb-keyval', true);
}
```

## O que você assume {#what-you-take-on}

Você troca 805 bytes por um pacote maior; a tabela abaixo traz as duas medidas. Recursos como [TTL](../guides/features/ttl.md) e [criptografia](../guides/features/encryption.md) ficam desligados até você pedir, então um `set()` simples se comporta como antes.

Exclua o banco antigo com o `clear()` do idb-keyval em uma versão posterior, depois de ler de volta chaves reais.

## idb-keyval, nas palavras do README {#idb-keyval-as-its-readme-puts-it}

Conferido em 24 de dez. de 2026. O README do idb-keyval trata do IndexedDB, e a página no npm não lista dependências. Nada ali fala de localStorage, sessionStorage, cookies, URL, algum armazenamento nativo ou uma só API para web e nativo; por isso essas oito linhas ficaram de fora. [Confira você mesmo o idb-keyval](https://github.com/jakearchibald/idb-keyval); a [página lado a lado](https://stratastorage.aoneahsan.com/compare/idb-keyval) traz as duas bibliotecas por completo.

| Armazenamento ou capacidade | idb-keyval | Strata Storage |
|---|---|---|
| IndexedDB | Sim ([fonte](https://github.com/jakearchibald/idb-keyval/blob/main/README.md), 24 de dez. de 2026) | Sim |
| Sem dependências de execução | Sim ([fonte](https://registry.npmjs.org/idb-keyval/latest), 24 de dez. de 2026) | Sim |

| Dado do pacote | idb-keyval | Strata Storage |
|---|---|---|
| Licença | Apache-2.0 ([fonte](https://registry.npmjs.org/idb-keyval/latest)) | MIT ([fonte](https://registry.npmjs.org/strata-storage/latest)) |
| Versão no npm | 6.3.0 | 5.0.0 |
| Tamanho do bundle | 830 bytes com gzip, 2.085 minificado, versão 6.3.0, 24 de dez. de 2026 | 23.101 bytes com gzip, 83.615 minificado, versão 5.0.0, 24 de dez. de 2026 |
| Downloads por semana | 18.711.336, de 16 de dez. de 2026 a 22 de dez. de 2026 ([fonte](https://api.npmjs.org/downloads/point/last-week/idb-keyval)) | 220, de 16 de dez. de 2026 a 22 de dez. de 2026 ([fonte](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Nós mesmos medimos os dois tamanhos em 24 de dez. de 2026: esbuild 0.28.2, a entrada principal inteira, minificada, sem as dependências peer, e depois gzip.
