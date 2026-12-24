---
slug: strata-storage-3-0-1
title: "Strata Storage 3.0.1"
date: 2026-09-24
description: "O Strata Storage 3.0.1 corrige o build Android: apps com um Android Gradle Plugin atual voltam a configurar strata-storage (ISSUE-12). API e dados não mudam."
---

Android: apps com o AGP atual voltam a configurar strata-storage (ISSUE-12).

<!-- truncate -->

## Corrigido {#fixed}

- **Android: apps com o AGP atual não conseguiam configurar `:strata-storage`** (ISSUE-12). `android/build.gradle` fazia referência a `getDefaultProguardFile('proguard-android.txt')`, que as versões atuais do Android Gradle Plugin recusam na configuração porque inclui `-dontoptimize`; o build inteiro do app falhava, embora a biblioteca defina `minifyEnabled false`. Agora usa `proguard-android-optimize.txt`, como todos os plugins oficiais do Capacitor. Sem mudança de JavaScript nem de API.

Histórico completo: [o registro de alterações](/reference/changelog). Instalação: `yarn add strata-storage@3.0.1`.

Vai configurar os adaptadores nativos no Android? O [guia do Android](/guides/platforms/android) trata do plugin Capacitor e do armazenamento que cada adaptador usa.
