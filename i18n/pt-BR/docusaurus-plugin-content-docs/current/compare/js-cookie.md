---
title: "Migrar do js-cookie para o Strata Storage"
sidebar_label: "Do js-cookie"
description: "Troque leituras e gravações do js-cookie pelo adaptador de cookies do Strata Storage, veja os atributos e por que cookies lidos pelo servidor devem ficar."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# Migrar do js-cookie

Leia isto antes de mudar qualquer coisa: o adaptador de cookies do Strata guarda um envelope JSON sob o prefixo `strata_`, não o seu valor puro. Um servidor, ou qualquer outro script que leia `theme=dark`, não vai encontrá-lo. Os cookies que outra coisa lê devem ficar no js-cookie. Mude só os que apenas o seu código no cliente lê.

## Cada chamada do js-cookie e a forma dela no Strata {#each-js-cookie-call-and-its-strata-form}

| js-cookie | Strata Storage |
|---|---|
| `Cookies.set(name, value)` | `storage.set(name, value, { storage: 'cookies' })` |
| `Cookies.get(name)` | `storage.get(name, { storage: 'cookies' })` |
| `Cookies.remove(name)` | `storage.remove(name, { storage: 'cookies' })` |
| `Cookies.set(name, value, { expires: 7 })` | `storage.set(name, value, { storage: 'cookies', ttl: 7 * 86_400_000 })` |
| `{ secure, sameSite }` | `adapters: { cookies: { secure, sameSite } }`, definido uma vez na instância |
| `{ domain, path }` | `new CookieAdapter('strata_', { domain, path })` ([adaptador cookie](../api/adapters/web/cookies.md)) |

No js-cookie, `expires` conta dias; `ttl` conta milissegundos. `secure` e `sameSite` não são opções por chamada aqui.

## Mover cookies pelo nome {#move-named-cookies}

`Cookies.get()` retorna todos os cookies que a página enxerga, inclusive os que não são seus; então liste os seus pelo nome.

```ts
import Cookies from 'js-cookie';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ adapters: { cookies: { secure: true, sameSite: 'lax' } } });

const OURS = ['theme', 'language'];

export async function moveCookies(): Promise<void> {
  for (const name of OURS) {
    const value = Cookies.get(name);
    if (value === undefined) continue;
    await storage.set(name, value, { storage: 'cookies', ttl: 30 * 86_400_000 });
    Cookies.remove(name);
  }
}
```

O js-cookie não informa a expiração de um cookie, por isso a cópia precisa escolher uma. Remover o cookie antigo na mesma passada torna o laço seguro para repetir. Se você definiu um `path` ou `domain` ao gravar, passe os mesmos a `Cookies.remove`, ou o cookie antigo continua lá.

O adaptador informa um limite de 4 KB por cookie, e o envelope ocupa uma parte; teste o seu valor mais longo. O JavaScript não consegue gravar cookies `HttpOnly` com nenhuma das duas bibliotecas, e segredos de sessão não têm lugar neles.

## js-cookie no papel {#js-cookie-on-paper}

Conferido em 24 de dez. de 2026. O README do js-cookie trata de cookies e de mais nada: não diz nada sobre localStorage, IndexedDB, sessionStorage, URL, armazenamentos nativos ou uma só API para web e nativo. Tiramos essas linhas em vez de preenchê-las com "não informado". [Confira você mesmo o js-cookie](https://github.com/js-cookie/js-cookie) ou veja os dois juntos na [página lado a lado](https://stratastorage.aoneahsan.com/compare/js-cookie).

| Armazenamento ou capacidade | js-cookie | Strata Storage |
|---|---|---|
| Cookies | Sim ([fonte](https://github.com/js-cookie/js-cookie/blob/main/README.md), 24 de dez. de 2026) | Sim |
| Sem dependências de execução | Sim ([fonte](https://registry.npmjs.org/js-cookie/latest), 24 de dez. de 2026) | Sim |

| Dado do pacote | js-cookie | Strata Storage |
|---|---|---|
| Licença | MIT ([fonte](https://registry.npmjs.org/js-cookie/latest)) | MIT ([fonte](https://registry.npmjs.org/strata-storage/latest)) |
| Versão no npm | 3.0.8 | 5.0.0 |
| Tamanho do bundle | 876 bytes com gzip, 1.639 minificado, versão 3.0.8, 24 de dez. de 2026 | 23.101 bytes com gzip, 83.615 minificado, versão 5.0.0, 24 de dez. de 2026 |
| Downloads por semana | 48.285.252, de 16 de dez. de 2026 a 22 de dez. de 2026 ([fonte](https://api.npmjs.org/downloads/point/last-week/js-cookie)) | 220, de 16 de dez. de 2026 a 22 de dez. de 2026 ([fonte](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Nós mesmos medimos os dois tamanhos em 24 de dez. de 2026: esbuild 0.28.2, a entrada principal inteira, minificada, sem as dependências peer, e depois gzip.
