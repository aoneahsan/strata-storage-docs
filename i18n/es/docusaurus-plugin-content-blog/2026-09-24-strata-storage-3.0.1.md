---
slug: strata-storage-3-0-1
title: "Strata Storage 3.0.1"
date: 2026-09-24
description: "Strata Storage 3.0.1 corrige la compilación en Android: las apps con un Android Gradle Plugin actual vuelven a configurar strata-storage (ISSUE-12)."
---

Android: las apps con un AGP actual vuelven a configurar strata-storage (ISSUE-12).

<!-- truncate -->

## Corregido {#fixed}

- **Android: las apps con un AGP actual no podían configurar `:strata-storage`** (ISSUE-12). `android/build.gradle` usaba `getDefaultProguardFile('proguard-android.txt')`, que las versiones actuales de Android Gradle Plugin rechazan al configurar porque incluye `-dontoptimize`, así que fallaba la compilación de toda la app aunque la biblioteca defina `minifyEnabled false`. Ahora usa `proguard-android-optimize.txt`, como todos los plugins oficiales de Capacitor. Sin cambios de JavaScript ni de API.

Historial completo: [el registro de cambios](/reference/changelog). Instalación: `yarn add strata-storage@3.0.1`.

¿Vas a preparar los adaptadores nativos en Android? La [guía de Android](/guides/platforms/android) cubre el plugin de Capacitor y qué almacén usa cada adaptador.
