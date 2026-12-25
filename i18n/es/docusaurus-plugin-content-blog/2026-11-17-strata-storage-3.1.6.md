---
slug: strata-storage-3-1-6
title: "Strata Storage 3.1.6"
description: "Strata Storage 3.1.6 deja fuera de tu bundle el código de cifrado, compresión y sincronización hasta que lo actives: unos 11 kB minificados menos."
date: 2026-11-17
authors:
  - name: Equipo de Strata Storage
    title: Colaboradores del paquete
---

Los almacenes que no usan [cifrado](/guides/features/encryption), [compresión](/guides/features/compression) ni [sincronización](/guides/features/sync) ya no llevan ese código.

<!-- truncate -->

`Strata` carga ahora esos tres gestores durante `initialize()`, y solo cuando tu configuración activa la función. Son unos 11 kB de código minificado. En una app que usa el paquete, la primera carga bajó 3.3 kB con gzip. La API y el comportamiento en ejecución no cambian, y los tres gestores se siguen exportando.

Escrito el 24 de diciembre de 2026 a partir del registro de cambios. Para la versión actual, consulta el [registro de cambios](/reference/changelog).
