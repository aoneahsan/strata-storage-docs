---
slug: strata-storage-3-1-6
title: "Strata Storage 3.1.6"
description: "O Strata Storage 3.1.6 deixa fora do bundle a criptografia, a compressão e a sincronização até você ativá-las: cerca de 11 kB minificados. A API não muda."
date: 2026-11-17
authors:
  - name: Equipe do Strata Storage
    title: Colaboradores do pacote
---

Instâncias que deixam desligadas a [criptografia](/guides/features/encryption), a [compressão](/guides/features/compression) e a [sincronização](/guides/features/sync) não carregam mais o código delas.

<!-- truncate -->

`Strata` agora carrega esses três gerenciadores durante `initialize()`, e só quando a sua configuração ativa o recurso. São cerca de 11 kB de código minificado. Em um app que usa o pacote, o primeiro carregamento caiu 3,3 kB com gzip. A API e o comportamento em execução não mudam, e os três gerenciadores continuam exportados.

Escrito em 24 de dezembro de 2026 a partir do registro de alterações. Para a versão atual, veja o [registro de alterações](/reference/changelog).
