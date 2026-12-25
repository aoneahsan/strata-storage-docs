---
slug: strata-storage-4-0-1
title: "Strata Storage 4.0.1"
description: "Strata Storage 4.0.1 actualiza las herramientas de desarrollo y de la demo de Android para apps con Capacitor 9, sin cambiar la API ni los formatos."
date: 2026-12-03
authors:
  - name: Equipo de Strata Storage
    title: Colaboradores del paquete
---

## ¿Qué cambió en Strata Storage 4.0.1? {#what-changed-in-strata-storage-401}

Strata Storage 4.0.1 actualiza las herramientas de desarrollo y de la demo de Android para apps con Capacitor 9, sin cambiar la API de almacenamiento ni los formatos de datos. Android Gradle Plugin pasa a 9.5.3, Gradle a 9.9.3, Google Services a 4.6.0 y AndroidX WebKit a 1.18.0.

<!-- truncate -->

La compilación de la biblioteca de Android ahora falla si hay errores de lint. La versión de publicación de la demo reduce los recursos para que termine su informe de lint. Sigue sin haber dependencias de ejecución. El rango peer de Capacitor 9 no cambia. Si tu app usa Capacitor 8, puede quedarse en 3.x, que ya no recibe versiones.

Actualiza una app de Capacitor 9 con:

```bash
yarn add strata-storage@4.0.1
```

Lee el [registro de cambios completo](https://stratastorage-docs.aoneahsan.com/reference/changelog/) para ver el detalle de la versión.

Para preparar Capacitor 9, sigue la [guía de Capacitor](https://stratastorage-docs.aoneahsan.com/guides/platforms/capacitor/) y luego la [verificación en dispositivos](https://stratastorage-docs.aoneahsan.com/guides/platforms/device-verification/).
