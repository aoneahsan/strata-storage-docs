---
title: "Migrar do store2 para o Strata Storage"
sidebar_label: "Do store2"
description: "Troque store.get e store.set do store2 pelas chamadas síncronas do Strata Storage, ajuste os namespaces e copie o localStorage sem tocar nas chaves novas."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# Migrar do store2

O store2 é síncrono, e as chamadas de `localStorage` e `sessionStorage` do Strata também; por isso, a maior parte é só trocar nomes. Em um site que só usa essas duas áreas, o store2 é o pacote menor e mudar não traz nada. A mudança só compensa quando os valores também precisam de IndexedDB, de um cookie, da URL ou de um armazenamento nativo.

## A troca de nomes, chamada por chamada {#the-rename-call-by-call}

| store2 | Strata Storage |
|---|---|
| `store.set(key, value)` | `storage.setSync(key, value, { storage: 'localStorage' })` |
| `store.get(key)` | `storage.getSync(key, { storage: 'localStorage' })` |
| `store.remove(key)` | `storage.removeSync(key, { storage: 'localStorage' })` |
| `store.has(key)` | `storage.hasSync(key, { storage: 'localStorage' })` |
| `store.keys()` | `storage.keysSync(undefined, { storage: 'localStorage' })` |
| `store.session.set(key, value)` | `storage.setSync(key, value, { storage: 'sessionStorage' })` |
| `store.namespace('cart').set(key, value)` | `storage.setSync(key, value, { storage: 'localStorage', namespace: 'cart' })` |

As chamadas síncronas não conseguem criptografar nem comprimir. Para isso, use `set()` e `get()` assíncronos.

## Copiar o que já existe {#copy-whats-there}

O store2 guarda strings JSON simples sob a sua chave. O Strata grava sob o prefixo `strata:`, dentro do próprio envelope; assim, os dois podem compartilhar o `localStorage` enquanto você copia. `store.getAll()` enxerga todas as chaves da área, inclusive as do Strata; pule essas.

```ts
import store from 'store2';
import { DEFAULT_WEB_KEY_PREFIX, defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['localStorage', 'memory'] });

export function moveFromStore2(): void {
  if (storage.getSync<boolean>('moved:store2')) return;
  for (const [key, value] of Object.entries(store.getAll())) {
    if (!key.startsWith(DEFAULT_WEB_KEY_PREFIX)) storage.setSync(key, value);
  }
  storage.setSync('moved:store2', true);
}
```

As suas chaves antigas ficam no lugar até você removê-las, e algumas podem ser de outro código; liste pelo nome as que vai excluir. [De quem são as chaves](../configuration.md#key-ownership) explica em que o Strata toca e em que não toca.

Se você prefere mover um valor bruto e excluir o original na mesma etapa, `storage.importRawSync('theme', 'theme', { storage: 'localStorage' })` faz isso, mas mantém a string bruta; você teria de aplicar `JSON.parse` ao que volta.

## O store2, descrito por ele mesmo {#store2s-own-description}

Do README e da página do store2 no npm, lidos em 24 de dez. de 2026: localStorage, sessionStorage e nenhuma dependência de execução. O README do branch principal agora também descreve uma área de cookies e uma área IndexedDB assíncrona para as versões candidatas da 3.0.0; a 2.14.4, versão que `npm install store2` instala, não as tem. Eles não falam da URL, de armazenamentos nativos nem de uma só API para web e nativo; por isso essas linhas estão ocultas aqui. Não mencionar não é o mesmo que não ter. [Confira você mesmo o store2](https://github.com/nbubna/store) ou abra a [página lado a lado](https://stratastorage.aoneahsan.com/compare/store2).

| Armazenamento ou capacidade | store2 | Strata Storage |
|---|---|---|
| localStorage | Sim ([fonte](https://github.com/nbubna/store/blob/main/README.md), 24 de dez. de 2026) | Sim |
| IndexedDB | Em parte. O README do branch principal descreve uma área IndexedDB assíncrona, `store2/indexeddb`, junto com as versões candidatas da 3.0.0 na tag `next` do npm; a 2.14.4, a versão `latest`, não informa isso ([fonte](https://github.com/nbubna/store/blob/main/README.md), 24 de dez. de 2026) | Sim |
| sessionStorage | Sim ([fonte](https://github.com/nbubna/store/blob/main/README.md), 24 de dez. de 2026) | Sim |
| Cookies | Em parte. O README do branch principal descreve duas áreas de cookies, `store2/cookie` e `store2/cookies`, junto com as versões candidatas da 3.0.0 na tag `next` do npm; a 2.14.4, a versão `latest`, não informa isso ([fonte](https://github.com/nbubna/store/blob/main/README.md), 24 de dez. de 2026) | Sim |
| Sem dependências de execução | Sim ([fonte](https://registry.npmjs.org/store2/latest), 24 de dez. de 2026) | Sim |

| Dado do pacote | store2 | Strata Storage |
|---|---|---|
| Licença | MIT ([fonte](https://registry.npmjs.org/store2/latest)) | MIT ([fonte](https://registry.npmjs.org/strata-storage/latest)) |
| Versão no npm | 2.14.4 | 5.0.1 |
| Tamanho do bundle | 1.984 bytes com gzip, 5.096 minificado, versão 2.14.4, 24 de dez. de 2026 | 23.285 bytes com gzip, 83.954 minificado, versão 5.0.1, 25 de dez. de 2026 |
| Downloads por semana | 2.905.942, de 16 de dez. de 2026 a 22 de dez. de 2026 ([fonte](https://api.npmjs.org/downloads/point/last-week/store2)) | 220, de 16 de dez. de 2026 a 22 de dez. de 2026 ([fonte](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Nós mesmos medimos os dois tamanhos em 24 de dez. de 2026: esbuild 0.28.2, a entrada principal inteira, minificada, sem as dependências peer, e depois gzip.
