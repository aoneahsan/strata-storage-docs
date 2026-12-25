---
title: "Pasar de Dexie.js a Strata Storage"
sidebar_label: "Desde Dexie.js"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "Cuándo una base de Dexie.js puede pasar a datos de clave y valor en Strata Storage: equivalencias, copia y lectura de una tabla, y cuándo seguir con Dexie."
---

# Pasar desde Dexie.js

Dexie.js es una base de datos: esquemas con versiones, índices, escrituras en bloque, consultas en vivo. Strata Storage es una capa de clave y valor. Si tus consultas se apoyan en índices o tus tablas tienen muchos miles de filas, sigue con Dexie: `storage.query()` lee y decodifica cada clave del almacén en lugar de usar un índice. Esta guía es para un caso más pequeño, en el que Dexie terminó guardando ajustes, borradores y cachés y además necesitas almacenes nativos.

## De llamadas a tablas a claves {#from-table-calls-to-keys}

| Dexie.js | Strata Storage |
|---|---|
| `db.table('drafts').put(row)` | `storage.set('draft:' + row.id, row)` |
| `db.table('drafts').get(id)` | `storage.get('draft:' + id)` |
| `db.table('drafts').delete(id)` | `storage.remove('draft:' + id)` |
| `db.table('drafts').where(...)` | `storage.query({ type: 'draft', ... })` |
| `liveQuery(...)` | `storage.subscribe(callback)` |
| `db.version(n).stores(...)` | Sin equivalente: no hay esquema |

Las consultas comparan campos del valor que guardaste, no su clave ni sus etiquetas, así que un campo `type` en cada valor es la forma de elegir un tipo de registro ([guía de consultas](../guides/features/queries.md)).

## Copiar una tabla {#copy-one-table}

```ts
import Dexie from 'dexie';
import { defineStorage } from 'strata-storage';

interface Draft {
  id: number;
  title: string;
  updatedAt: number;
}

const db = new Dexie('app');
db.version(1).stores({ drafts: 'id,updatedAt' });

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'memory'] });

export async function moveDrafts(): Promise<void> {
  if (await storage.get<boolean>('moved:dexie-drafts')) return;
  const rows = await db.table<Draft, number>('drafts').toArray();
  for (const row of rows) {
    await storage.set(`draft:${row.id}`, { ...row, type: 'draft' }, { tags: ['drafts'] });
  }
  await storage.set('moved:dexie-drafts', true);
}
```

## Volver a leerla {#reading-it-back}

```ts
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ defaultStorages: ['indexedDB', 'memory'] });
const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

const recent = await storage.query<{ title: string }>({ type: 'draft', updatedAt: { $gt: weekAgo } });
console.log(recent.map(({ key, value }) => `${key}: ${value.title}`));

await storage.clear({ tags: ['drafts'] });
```

Los resultados no vienen ordenados por un índice, así que ordénalos tú. Mide una consulta con una cantidad realista de tus datos antes de borrar el código de Dexie.

## Dexie.js, según sus propias páginas {#dexiejs-from-its-own-pages}

Al 24 dic 2026, el README de Dexie y su ficha de npm confirman IndexedDB y ninguna dependencia de ejecución. No mencionan localStorage, sessionStorage, cookies, la URL, Keychain, el almacenamiento seguro de Android, las preferencias nativas ni una sola API para almacenes web y nativos, así que esas filas no aparecen. Que una página no hable de algo no significa que la biblioteca no lo tenga: [Comprueba Dexie.js por tu cuenta](https://dexie.org) o abre la [página comparativa](https://stratastorage.aoneahsan.com/compare/dexie).

| Almacén o capacidad | Dexie.js | Strata Storage |
|---|---|---|
| IndexedDB | Sí ([fuente](https://github.com/dexie/Dexie.js/blob/master/README.md), 24 dic 2026) | Sí |
| Sin dependencias de ejecución | Sí ([fuente](https://registry.npmjs.org/dexie/latest), 24 dic 2026) | Sí |

| Dato del paquete | Dexie.js | Strata Storage |
|---|---|---|
| Licencia | Apache-2.0 ([fuente](https://registry.npmjs.org/dexie/latest)) | MIT ([fuente](https://registry.npmjs.org/strata-storage/latest)) |
| Versión en npm | 4.4.7 | 5.0.1 |
| Tamaño del bundle | 32,804 bytes con gzip, 100,611 minificado, versión 4.4.7, 24 dic 2026 | 23,285 bytes con gzip, 83,954 minificado, versión 5.0.1, 25 dic 2026 |
| Descargas semanales | 3,783,372, del 16 dic 2026 al 22 dic 2026 ([fuente](https://api.npmjs.org/downloads/point/last-week/dexie)) | 220, del 16 dic 2026 al 22 dic 2026 ([fuente](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Medimos ambos tamaños el 24 dic 2026: esbuild 0.28.2, la entrada principal completa, minificada, sin las dependencias peer y luego con gzip.
