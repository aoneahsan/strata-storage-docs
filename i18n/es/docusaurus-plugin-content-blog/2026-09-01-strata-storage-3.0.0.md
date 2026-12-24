---
slug: strata-storage-3-0-0
title: "Strata Storage 3.0.0"
date: 2026-09-01
description: "Strata Storage 3.0.0 pone el prefijo strata: en las claves de localStorage y sessionStorage y mueve al leer las claves de 2.x, con los pasos para migrar."
---

Los adaptadores web ahora ponen el prefijo strata: a sus claves y migran automáticamente los datos existentes.

<!-- truncate -->

**Incompatible: los adaptadores web ahora ponen el prefijo `strata:` a sus claves.** Una línea recupera el comportamiento anterior, y los datos existentes se migran solos al leerlos, pero lee las notas de migración antes de actualizar: si algo fuera de esta biblioteca lee una clave física, tienes que desactivar el prefijo.

## Cambios incompatibles {#breaking}

- **Las claves de `localStorage` y `sessionStorage` ahora se escriben con `strata:`.** `DEFAULT_WEB_KEY_PREFIX` se exporta. Antes de esta versión el prefijo predeterminado era la cadena vacía, así que las claves de esta biblioteca estaban sin prefijo entre las de todos los demás scripts del origen. 2.9.0 hizo que eso fuera *seguro* (una clave es nuestra solo si su valor es un sobre `StorageValue`), y esta versión además lo *ordena*: nuestras claves también se reconocen por el nombre.
  - `cookies` no cambia: ya usaba `strata_` de forma predeterminada, y moverlas rompería cookies existentes sin ganar nada.
  - `indexedDB` y `cache` tienen su propio almacén con nombre, `memory` tiene su propio Map, y el adaptador URL ya pone prefijo a sus parámetros. Ninguno puede chocar con las claves de otro script, así que ninguno cambia.
  - `namespace` es un mecanismo aparte y no se ve afectado. La clave física es `<keyPrefix><namespace>:<key>`.

## Agregado {#added}

- **`keyPrefix`**: ponlo en `false` (o `''`) para el comportamiento anterior a 3.0, o en una cadena para tu propio prefijo. Un `adapters.localStorage.prefix` por adaptador sigue teniendo prioridad.
- **`migrateLegacyKeys`** (predeterminado `true`): adopta al leer las entradas sin prefijo anteriores a 3.0.

## Migración {#migration}

**La mayoría no tiene que hacer nada.** Si no hay nada en `strata:<key>`, el adaptador busca `<key>` sin prefijo y, si el valor es uno de los nuestros, lo mueve bajo el prefijo y lo devuelve. Tus datos siguen accesibles.

Tres propiedades de esa migración, cada una verificada en un navegador:

- **Es clave por clave, al leer; nunca un barrido masivo.** Un barrido adoptaría todos los sobres sin prefijo del origen, incluidas las claves de una instancia que renunció al prefijo o de una app vecina que sigue en 2.x.
- **Nunca adopta un valor que no es nuestro**: la comprobación del sobre de 2.9.0 es lo que la hace segura. Un `_cltk` puesto a propósito se queda exactamente donde está.
- **Nunca sobrescribe.** Un valor que ya está en la clave con prefijo tiene prioridad, y la entrada antigua no se toca.

🔴 **Usa `keyPrefix: false` si algo fuera de esta biblioteca lee una clave física directamente**: un script de tema que se ejecuta antes de que cargue cualquier módulo, o un logger que lee su propio nivel. Esos lectores conocen el nombre exacto de la clave, y un prefijo se lo cambia sin avisar. La migración mantiene los *datos* accesibles a través de esta biblioteca; no puede arreglar un lector con la clave escrita a mano.

```typescript
// Frozen physical key names, or an external reader — keep 2.x behaviour:
export const storage = defineStorage({ keyPrefix: false });
```

🔴 **Dos aplicaciones que comparten un origen, una de ellas todavía en 2.x:** define `migrateLegacyKeys: false` en la actualizada, para que no mueva claves que la otra aún lee. Mejor todavía, da a cada app un `namespace`; ya chocaban antes de esta versión.

## Corregido {#fixed}

- **Un temporizador activo ya no mantiene vivo un proceso de Node.** `setInterval` mantiene abierto el bucle de eventos, así que un script breve (un paso de compilación, una CLI, un precalentamiento de SSR) que creaba una instancia no terminaba nunca, a menos que también llamara a `close()`. Lo medimos: un script con un solo `set`/`get` seguía colgado hasta cerrarlo a los 120 s, y ahora termina de inmediato. Los tres temporizadores (TTL de los adaptadores, limpieza entre adaptadores y copia automática) usan `unref`; en los navegadores no tiene efecto.

Historial completo: [el registro de cambios](/reference/changelog). Instalación: `yarn add strata-storage@3.0.0`.

Antes de actualizar, lee [el prefijo de clave y la migración de 3.0.0](/configuration#key-prefix): explica cuándo se mueve una clave antigua y cómo conservar una clave sin prefijo con `keyPrefix: false`.
