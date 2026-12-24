---
slug: strata-storage-3-1-2
title: "Strata Storage 3.1.2"
date: 2026-10-30
description: "O Strata Storage 3.1.2 não muda a API: o script de instalação saiu, a CLI passou para bin/ e os SDKs Android de reserva agora são 36. O que muda para você."
---

Sem mudança de API: o script de instalação saiu, a CLI passou para bin/ e os SDKs Android de reserva são 36.

<!-- truncate -->

Sem mudança de JavaScript nem de API: `dist/` equivale ao da 3.1.1.

## Removido {#removed}

- **O script `postinstall`.** Instalar o pacote não executa mais nada no seu projeto; os passos de configuração que ele mostrava (incluindo `npx cap sync` para apps Capacitor) estão no início rápido do README.

## Alterado {#changed}

- **A CLI `npx strata-storage` passou de `scripts/` para `bin/`.** O comando não muda.
- **Android:** os valores de reserva `compileSdkVersion` e `targetSdkVersion` (usados só quando o seu app não os define) agora são 36. Os valores do seu app continuam prevalecendo.
- **Build e verificações:** `tsc` + `tsc-alias` substituem o script de build próprio, e `yarn gates` roda typecheck, lint, build e uma suíte Vitest sobre o `dist/` compilado (a regra que reconhece os dados próprios e a linha de versão do README).

Histórico completo: [o registro de alterações](/reference/changelog). Instalação: `yarn add strata-storage@3.1.2`.

A [página de instalação](/installation) traz os passos atuais para o pacote e os adaptadores Capacitor opcionais.
