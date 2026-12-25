---
slug: strata-storage-4-0-1
title: "Strata Storage 4.0.1"
description: "O Strata Storage 4.0.1 atualiza as ferramentas de desenvolvimento e da demonstração Android para apps no Capacitor 9, sem mudar a API nem os formatos."
date: 2026-12-03
authors:
  - name: Equipe do Strata Storage
    title: Colaboradores do pacote
---

## O que mudou no Strata Storage 4.0.1? {#what-changed-in-strata-storage-401}

O Strata Storage 4.0.1 atualiza as ferramentas de desenvolvimento e da demonstração Android para apps no Capacitor 9, sem mudar a API de armazenamento nem os formatos de dados. O Android Gradle Plugin passa para a 9.5.3, o Gradle para a 9.9.3, o Google Services para a 4.6.0 e o AndroidX WebKit para a 1.18.0.

<!-- truncate -->

Os builds da biblioteca Android agora falham quando há erros de lint. A versão de produção da demonstração reduz os recursos, para que o relatório de lint termine. As dependências de execução continuam em zero. A faixa peer do Capacitor 9 não muda. Se o seu app usa o Capacitor 8, ele pode ficar na 3.x, que não recebe mais versões.

Atualize um app no Capacitor 9 com:

```bash
yarn add strata-storage@4.0.1
```

Leia o [registro de alterações completo](https://stratastorage-docs.aoneahsan.com/reference/changelog/) para ver os detalhes da versão.

Para a configuração do Capacitor 9, siga o [guia do Capacitor](https://stratastorage-docs.aoneahsan.com/guides/platforms/capacitor/) e depois a [verificação em dispositivo](https://stratastorage-docs.aoneahsan.com/guides/platforms/device-verification/).
