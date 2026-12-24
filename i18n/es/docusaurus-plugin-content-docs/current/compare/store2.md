---
title: "Pasar de store2 a Strata Storage"
sidebar_label: "Desde store2"
description: "Cambia store.get y store.set de store2 por las llamadas síncronas de Strata Storage y copia los valores de localStorage sin tocar las claves propias de Strata."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# Pasar desde store2

store2 es síncrono, y también lo son las llamadas de Strata a `localStorage` y `sessionStorage`, así que casi todo es un cambio de nombres. Para un sitio que solo toca esas dos áreas, store2 es el paquete más pequeño y cambiar no te aporta nada. El cambio solo se justifica cuando los valores también necesitan IndexedDB, una cookie, la URL o un almacén nativo.

## El cambio de nombres, llamada por llamada {#the-rename-call-by-call}

| store2 | Strata Storage |
|---|---|
| `store.set(key, value)` | `storage.setSync(key, value, { storage: 'localStorage' })` |
| `store.get(key)` | `storage.getSync(key, { storage: 'localStorage' })` |
| `store.remove(key)` | `storage.removeSync(key, { storage: 'localStorage' })` |
| `store.has(key)` | `storage.hasSync(key, { storage: 'localStorage' })` |
| `store.keys()` | `storage.keysSync(undefined, { storage: 'localStorage' })` |
| `store.session.set(key, value)` | `storage.setSync(key, value, { storage: 'sessionStorage' })` |
| `store.namespace('cart').set(key, value)` | `storage.setSync(key, value, { storage: 'localStorage', namespace: 'cart' })` |

Las llamadas síncronas no pueden cifrar ni comprimir. Para eso hacen falta `set()` y `get()` asíncronos.

## Copiar lo que hay {#copy-whats-there}

store2 guarda cadenas JSON simples bajo tu clave. Strata escribe con el prefijo `strata:` y dentro de su propio sobre, así que los dos pueden compartir `localStorage` mientras copias. `store.getAll()` ve todas las claves del área, incluidas las de Strata, así que omite esas.

```ts
import store from 'store2';
import { DEFAULT_WEB_KEY_PREFIX, defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['localStorage', 'memory'] });

export function moveFromStore2(): void {
  if (storage.getSync<boolean>('moved:store2')) return;
  for (const [key, value] of Object.entries(store.getAll())) {
    if (!key.startsWith(DEFAULT_WEB_KEY_PREFIX)) storage.setSync(key, value);
  }
  storage.setSync('moved:store2', true);
}
```

Tus claves anteriores siguen en su sitio hasta que las quites, y algunas pueden ser de otro código, así que enumera por nombre las que vas a borrar. [A quién pertenece una clave](../configuration.md#key-ownership) explica qué toca Strata y qué no.

Si prefieres mover un solo valor directo y quitar el original en el mismo paso, `storage.importRawSync('theme', 'theme', { storage: 'localStorage' })` lo hace, pero conserva la cadena original, así que tendrías que llamar a `JSON.parse` sobre lo que devuelve.

## Cómo se describe store2 {#store2s-own-description}

Del README de store2 y su ficha de npm, leídos el 24 dic 2026: localStorage, sessionStorage y ninguna dependencia de ejecución. El README de su rama principal ahora también describe un área de cookies y un área asíncrona de IndexedDB para las versiones candidatas de 3.0.0; 2.14.4, la versión que te da `npm install store2`, no las tiene. No mencionan la URL, los almacenes nativos ni una sola API para web y nativo, así que esas filas no se muestran aquí. No mencionado no es lo mismo que ausente. [Comprueba store2 por tu cuenta](https://github.com/nbubna/store) o abre la [página comparativa](https://stratastorage.aoneahsan.com/compare/store2).

| Almacén o capacidad | store2 | Strata Storage |
|---|---|---|
| localStorage | Sí ([fuente](https://github.com/nbubna/store/blob/main/README.md), 24 dic 2026) | Sí |
| IndexedDB | En parte. El README de la rama principal describe un área asíncrona de IndexedDB, `store2/indexeddb`, junto a las versiones candidatas de 3.0.0 en la etiqueta `next` de npm; 2.14.4, la versión `latest`, no lo indica ([fuente](https://github.com/nbubna/store/blob/main/README.md), 24 dic 2026) | Sí |
| sessionStorage | Sí ([fuente](https://github.com/nbubna/store/blob/main/README.md), 24 dic 2026) | Sí |
| Cookies | En parte. El README de la rama principal describe dos áreas de cookies, `store2/cookie` y `store2/cookies`, junto a las versiones candidatas de 3.0.0 en la etiqueta `next` de npm; 2.14.4, la versión `latest`, no lo indica ([fuente](https://github.com/nbubna/store/blob/main/README.md), 24 dic 2026) | Sí |
| Sin dependencias de ejecución | Sí ([fuente](https://registry.npmjs.org/store2/latest), 24 dic 2026) | Sí |

| Dato del paquete | store2 | Strata Storage |
|---|---|---|
| Licencia | MIT ([fuente](https://registry.npmjs.org/store2/latest)) | MIT ([fuente](https://registry.npmjs.org/strata-storage/latest)) |
| Versión en npm | 2.14.4 | 5.0.0 |
| Tamaño del bundle | 1,984 bytes con gzip, 5,096 minificado, versión 2.14.4, 24 dic 2026 | 23,101 bytes con gzip, 83,615 minificado, versión 5.0.0, 24 dic 2026 |
| Descargas semanales | 2,905,942, del 16 dic 2026 al 22 dic 2026 ([fuente](https://api.npmjs.org/downloads/point/last-week/store2)) | 220, del 16 dic 2026 al 22 dic 2026 ([fuente](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Medimos ambos tamaños el 24 dic 2026: esbuild 0.28.2, la entrada principal completa, minificada, sin las dependencias peer y luego con gzip.
