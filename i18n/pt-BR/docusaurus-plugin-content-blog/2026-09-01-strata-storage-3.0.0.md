---
slug: strata-storage-3-0-0
title: "Strata Storage 3.0.0"
date: 2026-09-01
description: "O Strata Storage 3.0.0 põe o prefixo strata: nas chaves de localStorage e sessionStorage e move as chaves da 2.x na leitura, com os passos da migração."
---

Os adaptadores web agora põem o prefixo strata: nas chaves e migram os dados existentes automaticamente.

<!-- truncate -->

**Mudança incompatível: os adaptadores web agora põem o prefixo `strata:` nas chaves.** Uma linha restaura o comportamento antigo, e os dados existentes migram sozinhos na leitura; mas leia as notas de migração antes de atualizar, porque um código que lê uma chave física de fora desta biblioteca precisa recusar o prefixo.

## Mudanças incompatíveis {#breaking}

- **As chaves de `localStorage` e `sessionStorage` agora são gravadas sob `strata:`.** `DEFAULT_WEB_KEY_PREFIX` é exportado. Antes desta versão, o prefixo padrão era a string vazia; as chaves desta biblioteca ficavam sem prefixo entre as de todos os outros scripts da origem. A 2.9.0 tornou isso *seguro* (uma chave só é nossa se o valor for um envelope `StorageValue`), e esta versão torna *organizado*: nossas chaves também são reconhecíveis pelo nome.
  - `cookies` não muda: já usava `strata_` por padrão, e mover quebraria os cookies existentes sem nenhum ganho.
  - `indexedDB` e `cache` têm um armazenamento com nome, `memory` tem o próprio Map, e o adaptador URL já põe prefixo nos parâmetros. Nenhum deles pode colidir com as chaves de outro script; nenhum muda.
  - `namespace` é um mecanismo separado e não é afetado. A chave física é `<keyPrefix><namespace>:<key>`.

## Adicionado {#added}

- **`keyPrefix`**: defina `false` (ou `''`) para o comportamento anterior à 3.0, ou uma string para o seu próprio prefixo. Um `adapters.localStorage.prefix` por adaptador continua prevalecendo.
- **`migrateLegacyKeys`** (padrão `true`): adota na leitura as entradas sem prefixo anteriores à 3.0.

## Migração {#migration}

**A maioria não precisa fazer nada.** Se falta `strata:<key>`, o adaptador procura a chave pura `<key>` e, se o valor é um dos nossos, move-o para baixo do prefixo e o retorna. Os seus dados continuam acessíveis.

Três propriedades dessa migração, cada uma verificada em um navegador:

- **Acontece chave por chave, na leitura, nunca em uma varredura geral.** Uma varredura adotaria todos os envelopes sem prefixo da origem, inclusive chaves de uma instância que recusou o prefixo ou de um app vizinho ainda na 2.x.
- **Nunca adota um valor que não é nosso**: a verificação do envelope da 2.9.0 é o que a torna segura. Uma `_cltk` posta ali de propósito fica exatamente onde está.
- **Nunca sobrescreve.** Um valor já presente na chave com prefixo prevalece, e a entrada antiga fica como está.

🔴 **Use `keyPrefix: false` se algo fora desta biblioteca lê uma chave física diretamente**: um script de tema que roda antes de qualquer módulo carregar, ou um log que lê o próprio nível. Esses leitores conhecem o nome exato da chave, e um prefixo o muda sem avisar. A migração mantém os *dados* acessíveis por esta biblioteca; não consegue corrigir um leitor com o nome fixo no código.

```typescript
// Frozen physical key names, or an external reader — keep 2.x behaviour:
export const storage = defineStorage({ keyPrefix: false });
```

🔴 **Dois apps que compartilham uma origem, um deles ainda na 2.x:** defina `migrateLegacyKeys: false` no que foi atualizado, para que ele não mova chaves que o outro ainda lê. Melhor ainda, dê um `namespace` a cada app; eles já colidiam antes desta versão.

## Corrigido {#fixed}

- **Um temporizador ativo não mantém mais um processo Node vivo.** `setInterval` mantém o event loop aberto; um script curto (uma etapa de build, uma CLI, um aquecimento de SSR) que criava uma instância nunca terminava se não chamasse também `close()`. Medido: um script com um só `set`/`get` ficava parado até ser encerrado aos 120s; agora termina na hora. Os três temporizadores (TTL do adaptador, limpeza entre adaptadores, backup automático) usam `unref`; nos navegadores isso não tem efeito.

Histórico completo: [o registro de alterações](/reference/changelog). Instalação: `yarn add strata-storage@3.0.0`.

Antes de atualizar, leia [o prefixo das chaves e a migração da 3.0.0](/configuration#key-prefix): explica quando uma chave antiga se move e como manter uma chave bruta com `keyPrefix: false`.
