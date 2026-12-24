---
title: "Pasar de idb a Strata Storage"
sidebar_label: "Desde idb"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "Cuándo cambiar el IndexedDB con promesas de idb por llamadas de clave y valor: almacén y clave en una sola cadena, copia de un object store y qué pierdes."
---

# Pasar desde idb

idb es IndexedDB con promesas: los object stores, índices, cursores y transacciones siguen en tus manos. Strata oculta todo eso, así que si lo usas a propósito, este no es el cambio correcto. Encaja cuando solo llamas a `get` y `put`, y no quieres pensar en términos de IndexedDB o también necesitas el valor en otro lugar.

## Almacén y clave se vuelven una sola cadena {#store-and-key-become-one-string}

| idb | Strata Storage |
|---|---|
| `db.put('drafts', value, key)` | `storage.set('drafts:' + key, value)` |
| `db.get('drafts', key)` | `storage.get('drafts:' + key)` |
| `db.delete('drafts', key)` | `storage.remove('drafts:' + key)` |
| `db.getAllKeys('drafts')` | `storage.keys(/^drafts:/)` |
| `db.getFromIndex(...)` | `storage.query({ field: value })`, un recorrido sin índice |
| `db.transaction(...)` | Sin equivalente: cada llamada va por su cuenta |
| `upgrade()` en `openDB` | No hace falta: no hay un esquema que versionar |

Si dos escrituras deben salir bien o fallar juntas, conserva idb para esos datos. El prefijo en la clave existe porque Strata tiene un solo espacio de claves por adaptador en lugar de object stores con nombre; [`namespace`](../configuration.md) es la otra forma de separarlos.

## Copiar un object store {#copy-one-object-store}

```ts
import { openDB } from 'idb';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'memory'] });

export async function moveDrafts(): Promise<void> {
  if (await storage.get<boolean>('moved:idb-drafts')) return;
  const db = await openDB('app');
  for (const key of await db.getAllKeys('drafts')) {
    await storage.set(`drafts:${String(key)}`, await db.get('drafts', key));
  }
  db.close();
  await storage.set('moved:idb-drafts', true);
}
```

Llamar a `openDB` sin versión abre la base de datos tal como está y no ejecuta ninguna actualización. La base de datos propia de Strata tiene otro nombre, así que la tuya queda intacta hasta que llames a `deleteDB` de idb, en una versión posterior, cuando las claves reales ya se hayan leído bien.

## Qué documenta idb {#what-idb-documents}

Leímos el README de idb y su ficha de npm el 24 dic 2026. Describen IndexedDB, sin dependencias de ejecución, y hasta ahí llegan. No aparecen otros almacenes web, la URL, los almacenes nativos ni una API compartida para web y nativo, así que esas filas no están en esta tabla. [Comprueba idb por tu cuenta](https://github.com/jakearchibald/idb) o compara en la [página comparativa](https://stratastorage.aoneahsan.com/compare/idb).

| Almacén o capacidad | idb | Strata Storage |
|---|---|---|
| IndexedDB | Sí ([fuente](https://github.com/jakearchibald/idb/blob/main/README.md), 24 dic 2026) | Sí |
| Sin dependencias de ejecución | Sí ([fuente](https://registry.npmjs.org/idb/latest), 24 dic 2026) | Sí |

| Dato del paquete | idb | Strata Storage |
|---|---|---|
| Licencia | ISC ([fuente](https://registry.npmjs.org/idb/latest)) | MIT ([fuente](https://registry.npmjs.org/strata-storage/latest)) |
| Versión en npm | 8.0.4 | 5.0.0 |
| Tamaño del bundle | 1,488 bytes con gzip, 3,599 minificado, versión 8.0.4, 24 dic 2026 | 23,101 bytes con gzip, 83,615 minificado, versión 5.0.0, 24 dic 2026 |
| Descargas semanales | 40,982,312, del 16 dic 2026 al 22 dic 2026 ([fuente](https://api.npmjs.org/downloads/point/last-week/idb)) | 220, del 16 dic 2026 al 22 dic 2026 ([fuente](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Medimos ambos tamaños el 24 dic 2026: esbuild 0.28.2, la entrada principal completa, minificada, sin las dependencias peer y luego con gzip.
