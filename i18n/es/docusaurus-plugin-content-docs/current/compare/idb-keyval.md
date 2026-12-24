---
title: "Pasar de idb-keyval a Strata Storage"
sidebar_label: "Desde idb-keyval"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "De idb-keyval a Strata Storage: los mismos verbos get, set y del, cómo llevar las entradas que ya tienes y cuánto tamaño cuestan el vencimiento y el cifrado."
---

# Pasar desde idb-keyval

idb-keyval pesa una fracción de lo que pesa Strata Storage (las cifras están más abajo). Si solo necesitas clave y valor en IndexedDB, consérvalo. El motivo para cambiar es el vencimiento, el cifrado o la sincronización entre pestañas que de otro modo escribirías tú alrededor, o valores que también deben llegar a un almacén nativo.

## Los mismos verbos, una opción más {#same-verbs-one-extra-option}

| idb-keyval | Strata Storage |
|---|---|
| `set(key, value)` | `storage.set(key, value, { storage: 'indexedDB' })` |
| `get(key)` | `storage.get(key, { storage: 'indexedDB' })` |
| `del(key)` | `storage.remove(key, { storage: 'indexedDB' })` |
| `keys()` | `storage.keys(undefined, { storage: 'indexedDB' })` |
| `clear()` | `storage.clear({ storage: 'indexedDB' })` |
| `createStore(db, store)` | `defineStorage({ adapters: { indexedDB: { dbName } } })` |

`defaultStorages: ['indexedDB']` te ahorra repetir la opción `storage` en cada llamada. `setMany`, `getMany` y `update` no tienen un equivalente directo: recorre los datos con `set()` y `get()`.

## Llevar las entradas existentes {#carry-existing-entries-over}

idb-keyval acepta cualquier clave válida de IndexedDB: números, fechas y arreglos además de cadenas. Las claves de Strata son cadenas, así que decide en qué se convierten las demás. Esto conserva las cadenas y convierte los números en cadenas.

```ts
import { entries } from 'idb-keyval';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'memory'] });

export async function moveFromIdbKeyval(): Promise<void> {
  if (await storage.get<boolean>('moved:idb-keyval')) return;
  for (const [key, value] of await entries()) {
    if (typeof key === 'string' || typeof key === 'number') {
      await storage.set(String(key), value);
    }
  }
  await storage.set('moved:idb-keyval', true);
}
```

## Lo que asumes {#what-you-take-on}

Cambias 830 bytes por un paquete más grande; la tabla de abajo tiene ambas mediciones. Funciones como el [TTL](../guides/features/ttl.md) y el [cifrado](../guides/features/encryption.md) están apagadas hasta que las pides, así que un `set()` simple se comporta como antes.

Borra la base de datos anterior con el `clear()` de idb-keyval en una versión posterior, después de haber vuelto a leer claves reales.

## idb-keyval, según su README {#idb-keyval-as-its-readme-puts-it}

Comprobado el 24 dic 2026. El README de idb-keyval cubre IndexedDB y su ficha de npm no indica dependencias. Nada allí menciona localStorage, sessionStorage, cookies, la URL, ningún almacén nativo ni una sola API para web y nativo, así que esas ocho filas no aparecen. [Comprueba idb-keyval por tu cuenta](https://github.com/jakearchibald/idb-keyval) para confirmarlo; la [página comparativa](https://stratastorage.aoneahsan.com/compare/idb-keyval) muestra ambas bibliotecas completas.

| Almacén o capacidad | idb-keyval | Strata Storage |
|---|---|---|
| IndexedDB | Sí ([fuente](https://github.com/jakearchibald/idb-keyval/blob/main/README.md), 24 dic 2026) | Sí |
| Sin dependencias de ejecución | Sí ([fuente](https://registry.npmjs.org/idb-keyval/latest), 24 dic 2026) | Sí |

| Dato del paquete | idb-keyval | Strata Storage |
|---|---|---|
| Licencia | Apache-2.0 ([fuente](https://registry.npmjs.org/idb-keyval/latest)) | MIT ([fuente](https://registry.npmjs.org/strata-storage/latest)) |
| Versión en npm | 6.3.0 | 5.0.0 |
| Tamaño del bundle | 830 bytes con gzip, 2,085 minificado, versión 6.3.0, 24 dic 2026 | 23,101 bytes con gzip, 83,615 minificado, versión 5.0.0, 24 dic 2026 |
| Descargas semanales | 18,711,336, del 16 dic 2026 al 22 dic 2026 ([fuente](https://api.npmjs.org/downloads/point/last-week/idb-keyval)) | 220, del 16 dic 2026 al 22 dic 2026 ([fuente](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Medimos ambos tamaños el 24 dic 2026: esbuild 0.28.2, la entrada principal completa, minificada, sin las dependencias peer y luego con gzip.
