---
slug: strata-storage-3-1-0
title: "Strata Storage 3.1.0"
date: 2026-09-24
description: "Strata Storage 3.1.0 agrega importRawSync, que adopta una entrada ajena de localStorage o sessionStorage en el formato de Strata, además de correcciones."
---

importRawSync adopta una entrada ajena de localStorage o sessionStorage; las claves de sessionStorage vuelven a llevar prefijo (ISSUE-13).

<!-- truncate -->

## Agregado {#added}

- **`importRawSync(rawKey, key, options)`**: adopta UNA entrada ajena de `localStorage` / `sessionStorage`, indicada por su clave física exacta, en una clave de Strata, y borra la original. Es la vía de migración para datos escritos por algo distinto de esta biblioteca (un store de zustand anterior a Strata, un `setItem` directo), que las vías implícitas no adoptan nunca, a propósito. La cadena original se conserva tal cual; un valor existente en `key` tiene prioridad y no se mueve nada. Surgió al pasar los 22 stores de zustand de ZTools a Strata.

## Corregido {#fixed}

- **Las claves de `sessionStorage` no llevaban prefijo** (ISSUE-13). 3.0.0 documentaba que ambas áreas web se escriben con `strata:`, pero el constructor de `SessionStorageAdapter` dejaba su prefijo en `''` de forma predeterminada y anulaba el valor compartido. Ahora usa `DEFAULT_WEB_KEY_PREFIX`; las claves con sobre y sin prefijo que ya existían se migran solas al leerlas.

Historial completo: [el registro de cambios](/reference/changelog). Instalación: `yarn add strata-storage@3.1.0`.

La [referencia de `importRawSync()`](/api/core/strata#importrawsync) tiene la firma, el valor que devuelve y los casos en los que devuelve `null`.
