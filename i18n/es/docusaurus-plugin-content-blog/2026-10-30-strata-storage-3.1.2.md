---
slug: strata-storage-3-1-2
title: "Strata Storage 3.1.2"
date: 2026-10-30
description: "Strata Storage 3.1.2 no cambia la API: ya no hay script de instalación, la CLI pasó a bin/ y los valores de respaldo del SDK de Android son ahora 36."
---

Sin cambios en la API: ya no hay script de instalación, la CLI pasó a bin/ y los valores de respaldo del SDK de Android son 36.

<!-- truncate -->

Sin cambios de JavaScript ni de API: `dist/` equivale al de 3.1.1.

## Eliminado {#removed}

- **El script `postinstall`.** Instalar el paquete ya no ejecuta nada en tu proyecto; los pasos de preparación que mostraba (incluido `npx cap sync` para apps de Capacitor) están en el inicio rápido del README.

## Cambiado {#changed}

- **La CLI `npx strata-storage` pasó de `scripts/` a `bin/`.** El comando no cambia.
- **Android:** los `compileSdkVersion` y `targetSdkVersion` de respaldo (que se usan solo cuando tu app no los define) son ahora 36. Los valores de tu app siguen teniendo prioridad.
- **Compilación y controles:** `tsc` + `tsc-alias` reemplazan el script de compilación propio, y `yarn gates` ejecuta typecheck, lint, build y una suite de Vitest sobre el `dist/` compilado (la regla que decide a quién pertenece una clave y la fila de versión del README).

Historial completo: [el registro de cambios](/reference/changelog). Instalación: `yarn add strata-storage@3.1.2`.

La [página de instalación](/installation) tiene los pasos actuales para el paquete y los adaptadores opcionales de Capacitor.
