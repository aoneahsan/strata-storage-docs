---
title: "Migrar do localForage para o Strata Storage"
sidebar_label: "Do localForage"
description: "Troque getItem e setItem do localForage por chamadas do Strata Storage, copie os valores do IndexedDB e confira tudo antes de apagar o armazenamento antigo."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# Migrar do localForage

O localForage e o Strata Storage oferecem chamadas assíncronas de chave e valor sobre IndexedDB. Se o seu app só roda em um navegador e você está satisfeito com o localForage, não há motivo para mudar. A mudança começa a compensar quando o mesmo código também vai para o Capacitor, ou quando você quer `sessionStorage`, cookies ou a URL por trás da mesma chamada.

## Chamadas do localForage, renomeadas {#localforage-calls-renamed}

| localForage | Strata Storage |
|---|---|
| `localforage.setItem(key, value)` | `storage.set(key, value)` |
| `localforage.getItem(key)` | `storage.get(key)` |
| `localforage.removeItem(key)` | `storage.remove(key)` |
| `localforage.keys()` | `storage.keys()` |
| `localforage.clear()` | `storage.clear()` |
| `localforage.config({ driver })` | `defineStorage({ defaultStorages })` |

Não existe `iterate()`: use `keys()` e `get()` em um laço, ou [`query()`](../guides/features/queries.md) quando estiver filtrando por um campo do valor.

## Levar os valores existentes {#carry-existing-values-over}

As duas bibliotecas não compartilham um banco. O adaptador IndexedDB do Strata abre o próprio (`StrataStorage`, a menos que você configure `dbName`), então os valores existentes precisam ser copiados uma vez. Rode isto na inicialização, antes que algo leia as chaves movidas.

```ts
import localforage from 'localforage';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'localStorage', 'memory'] });

export async function moveFromLocalForage(): Promise<void> {
  if (await storage.get<boolean>('moved:localforage')) return;
  for (const key of await localforage.keys()) {
    await storage.set(key, await localforage.getItem(key));
  }
  await storage.set('moved:localforage', true);
}
```

A marca de controle vem por último; assim, uma aba fechada no meio repete a cópia no próximo início em vez de pular o que faltou.

## Antes de apagar o armazenamento antigo {#before-you-clear-the-old-store}

Leia de volta algumas chaves reais com `storage.get()`. Se você guarda valores `Blob`, leia um deles também: o IndexedDB consegue guardá-lo, mas um `localStorage` de reserva não. Quando estiver satisfeito, publique `await localforage.clear()` em uma versão posterior, para que uma volta atrás ainda encontre seus dados.

Adicionar armazenamentos nativos é uma etapa à parte: veja a [configuração do Capacitor](../migration.md#capacitor-setup) e confira a leitura em um [dispositivo](../guides/platforms/device-verification.md).

## O que dizem as páginas do localForage {#what-localforages-pages-say}

Lido em 24 de dez. de 2026, no README do localForage e na página dele no npm. Nenhum dos dois fala de sessionStorage, cookies, URL, Keychain do iOS, armazenamento seguro do Android ou preferências nativas; por isso essas linhas ficaram de fora. O Strata tem um adaptador para cada um. Esse silêncio não prova que a biblioteca não consiga. [Confira você mesmo o localForage](https://github.com/localForage/localForage) ou compare na [página lado a lado](https://stratastorage.aoneahsan.com/compare/localforage).

| Armazenamento ou capacidade | localForage | Strata Storage |
|---|---|---|
| localStorage | Sim ([fonte](https://github.com/localForage/localForage/blob/master/README.md), 24 de dez. de 2026) | Sim |
| IndexedDB | Sim ([fonte](https://github.com/localForage/localForage/blob/master/README.md), 24 de dez. de 2026) | Sim |
| Armazenamentos web e nativos em uma só API | Não. O README diz que ele foi feito para rodar no navegador; nenhum armazenamento nativo é descrito ([fonte](https://github.com/localForage/localForage/blob/master/README.md), 24 de dez. de 2026) | Sim |
| Sem dependências de execução | Não. Depende de lie ([fonte](https://registry.npmjs.org/localforage/latest), 24 de dez. de 2026) | Sim |

| Dado do pacote | localForage | Strata Storage |
|---|---|---|
| Licença | Apache-2.0 ([fonte](https://registry.npmjs.org/localforage/latest)) | MIT ([fonte](https://registry.npmjs.org/strata-storage/latest)) |
| Versão no npm | 1.10.0 | 5.0.1 |
| Tamanho do bundle | 9.904 bytes com gzip, 30.559 minificado, versão 1.10.0, 24 de dez. de 2026 | 23.285 bytes com gzip, 83.954 minificado, versão 5.0.1, 25 de dez. de 2026 |
| Downloads por semana | 10.120.037, de 16 de dez. de 2026 a 22 de dez. de 2026 ([fonte](https://api.npmjs.org/downloads/point/last-week/localforage)) | 220, de 16 de dez. de 2026 a 22 de dez. de 2026 ([fonte](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Nós mesmos medimos os dois tamanhos em 24 de dez. de 2026: esbuild 0.28.2, a entrada principal inteira, minificada, sem as dependências peer, e depois gzip.
