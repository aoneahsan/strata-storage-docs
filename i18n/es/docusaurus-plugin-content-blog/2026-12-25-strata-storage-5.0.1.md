---
slug: strata-storage-5-0-1
title: "Strata Storage 5.0.1"
description: "Las escrituras cifradas ya no guardan en memoria cada clave derivada, y seis opciones que nunca hicieron nada quedan marcadas como obsoletas."
date: 2026-12-25
authors:
  - name: Equipo de Strata Storage
    title: Colaboradores del paquete
---

## ¿Qué cambió en Strata Storage 5.0.1? {#what-changed-in-strata-storage-501}

La caché de claves de cifrado tiene un límite. [Cada escritura cifrada](/guides/features/encryption/) usa una sal nueva, así que cada una añadía una clave derivada que se quedaba en memoria hasta cerrar la página. Ahora se conservan las 100 más recientes.

<!-- truncate -->

[Las opciones que nunca hicieron nada](/configuration/) quedan marcadas como tales: `native`, `cache` en el nivel superior, `performance`, `debug.logOperations`, `debug.logPerformance` y `sync.interval`. Siguen pasando la comprobación de tipos y siguen sin efecto; la próxima versión principal las elimina.

`rxjs`, que importa `strata-storage/angular`, se declara como dependencia peer opcional. Los archivos de código más grandes se dividen en otros más pequeños. Lo que exporta el paquete y cómo se comporta no cambian.

Actualiza una app de Capacitor 9 con:

```bash
yarn add strata-storage@5.0.1
```

Lee el [registro de cambios completo](https://stratastorage-docs.aoneahsan.com/reference/changelog/) para ver el detalle de la versión.
