---
slug: strata-storage-5-0-1
title: "Strata Storage 5.0.1"
description: "Gravações criptografadas não guardam mais cada chave derivada na memória, e seis opções que nunca fizeram nada estão marcadas como obsoletas."
date: 2026-12-25
authors:
  - name: Equipe do Strata Storage
    title: Colaboradores do pacote
---

## O que mudou no Strata Storage 5.0.1? {#what-changed-in-strata-storage-501}

O cache de chaves de criptografia tem um limite. [Cada gravação criptografada](/guides/features/encryption/) usa um sal novo, então cada uma acrescentava uma chave derivada que ficava na memória até a página fechar. Agora ficam as 100 mais recentes.

<!-- truncate -->

[As opções que nunca fizeram nada](/configuration/) estão marcadas como tais: `native`, `cache` no nível superior, `performance`, `debug.logOperations`, `debug.logPerformance` e `sync.interval`. Elas ainda passam na verificação de tipos e continuam sem efeito; a próxima versão principal as remove.

`rxjs`, que `strata-storage/angular` importa, está declarado como dependência peer opcional. Os maiores arquivos de código foram divididos em arquivos menores. O que o pacote exporta e como ele se comporta não mudam.

Atualize um app no Capacitor 9 com:

```bash
yarn add strata-storage@5.0.1
```

Leia o [registro de alterações completo](https://stratastorage-docs.aoneahsan.com/reference/changelog/) para ver os detalhes da versão.
