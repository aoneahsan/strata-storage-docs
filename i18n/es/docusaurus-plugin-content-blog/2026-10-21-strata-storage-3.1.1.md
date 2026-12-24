---
slug: strata-storage-3-1-1
title: "Strata Storage 3.1.1"
date: 2026-10-21
description: "Strata Storage 3.1.1 corrige la importación sobre la misma clave: importar una entrada con su propio nombre conserva el valor migrado (ISSUE-14)."
---

Importar sobre la misma clave conserva el valor migrado (ISSUE-14).

<!-- truncate -->

## Corregido {#fixed}

- **Importar sobre la misma clave conserva el valor migrado** (ISSUE-14). Cuando `keyPrefix: false` hace que el origen y el destino indicados sean la misma clave física, `importRawSync` conserva ahora el sobre de Strata recién escrito en lugar de borrarlo. Con claves distintas, el origen se sigue quitando solo después de que la escritura en el destino sale bien.

Historial completo: [el registro de cambios](/reference/changelog). Instalación: `yarn add strata-storage@3.1.1`.

La [referencia de `importRawSync()`](/api/core/strata#importrawsync) muestra cómo funciona una importación directa, incluido el caso de la misma clave que corrige esta versión.
