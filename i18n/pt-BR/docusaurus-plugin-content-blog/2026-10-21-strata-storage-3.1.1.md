---
slug: strata-storage-3-1-1
title: "Strata Storage 3.1.1"
date: 2026-10-21
description: "O Strata Storage 3.1.1 corrige importações brutas com a mesma chave: importar uma entrada sob a própria chave mantém o valor migrado, sem perdê-lo (ISSUE-14)."
---

As importações brutas com a mesma chave mantêm o valor migrado (ISSUE-14).

<!-- truncate -->

## Corrigido {#fixed}

- **As importações brutas com a mesma chave preservam o valor migrado** (ISSUE-14). Quando `keyPrefix: false` faz a origem bruta indicada e o destino serem a mesma chave física, `importRawSync` agora mantém o envelope Strata recém-gravado em vez de excluí-lo. Importações com chaves diferentes continuam removendo a origem só depois que a gravação no destino dá certo.

Histórico completo: [o registro de alterações](/reference/changelog). Instalação: `yarn add strata-storage@3.1.1`.

A [referência de `importRawSync()`](/api/core/strata#importrawsync) mostra como funciona uma importação bruta, incluindo o caso da mesma chave que esta versão corrige.
