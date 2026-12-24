---
title: "Pasar de localForage a Strata Storage"
sidebar_label: "Desde localForage"
description: "Cambia getItem y setItem de localForage por llamadas de Strata Storage, copia los valores de IndexedDB y compruébalos antes de vaciar el almacén anterior."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# Pasar desde localForage

localForage y Strata Storage te dan llamadas asíncronas de clave y valor sobre IndexedDB. Si tu app solo se ejecuta en un navegador y estás a gusto con localForage, no hay motivo para cambiar. Empieza a valer la pena cuando el mismo código también sale con Capacitor, o cuando quieres `sessionStorage`, cookies o la URL detrás de la misma llamada.

## Las llamadas de localForage, con otro nombre {#localforage-calls-renamed}

| localForage | Strata Storage |
|---|---|
| `localforage.setItem(key, value)` | `storage.set(key, value)` |
| `localforage.getItem(key)` | `storage.get(key)` |
| `localforage.removeItem(key)` | `storage.remove(key)` |
| `localforage.keys()` | `storage.keys()` |
| `localforage.clear()` | `storage.clear()` |
| `localforage.config({ driver })` | `defineStorage({ defaultStorages })` |

No hay `iterate()`: llama a `keys()` y `get()` en un bucle, o usa [`query()`](../guides/features/queries.md) cuando filtres por un campo del valor.

## Llevar los valores existentes {#carry-existing-values-over}

Las dos bibliotecas no comparten una base de datos. El adaptador IndexedDB de Strata abre la suya (`StrataStorage`, salvo que configures `dbName`), así que los valores existentes hay que copiarlos una vez. Ejecuta esto al arrancar, antes de que algo lea las claves movidas.

```ts
import localforage from 'localforage';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'localStorage', 'memory'] });

export async function moveFromLocalForage(): Promise<void> {
  if (await storage.get<boolean>('moved:localforage')) return;
  for (const key of await localforage.keys()) {
    await storage.set(key, await localforage.getItem(key));
  }
  await storage.set('moved:localforage', true);
}
```

La marca va al final, así que una pestaña cerrada a la mitad repite la copia en el próximo arranque en lugar de saltarse lo que falta.

## Antes de vaciar el almacén anterior {#before-you-clear-the-old-store}

Vuelve a leer algunas claves reales con `storage.get()`. Si guardas valores `Blob`, lee también uno de esos: IndexedDB puede guardarlo, pero un respaldo en `localStorage` no. Cuando estés conforme, publica `await localforage.clear()` en una versión posterior, para que, si vuelves atrás, los datos sigan ahí.

Agregar almacenes nativos es un paso aparte: mira la [preparación de Capacitor](../migration.md#capacitor-setup) y comprueba la lectura en un [dispositivo](../guides/platforms/device-verification.md).

## Qué dicen las páginas de localForage {#what-localforages-pages-say}

Leído el 24 dic 2026, en el README de localForage y su ficha de npm. Ninguno dice nada sobre sessionStorage, cookies, la URL, Keychain de iOS, el almacenamiento seguro de Android ni las preferencias nativas, así que esas filas no aparecen; Strata tiene un adaptador para cada uno. Ese silencio no prueba que la biblioteca no pueda. [Comprueba localForage por tu cuenta](https://github.com/localForage/localForage) para confirmarlo o compara en la [página comparativa](https://stratastorage.aoneahsan.com/compare/localforage).

| Almacén o capacidad | localForage | Strata Storage |
|---|---|---|
| localStorage | Sí ([fuente](https://github.com/localForage/localForage/blob/master/README.md), 24 dic 2026) | Sí |
| IndexedDB | Sí ([fuente](https://github.com/localForage/localForage/blob/master/README.md), 24 dic 2026) | Sí |
| Almacenes web y nativos detrás de una sola API | No. El README dice que está pensado para ejecutarse en el navegador; no describe ningún almacén nativo ([fuente](https://github.com/localForage/localForage/blob/master/README.md), 24 dic 2026) | Sí |
| Sin dependencias de ejecución | No. Depende de lie ([fuente](https://registry.npmjs.org/localforage/latest), 24 dic 2026) | Sí |

| Dato del paquete | localForage | Strata Storage |
|---|---|---|
| Licencia | Apache-2.0 ([fuente](https://registry.npmjs.org/localforage/latest)) | MIT ([fuente](https://registry.npmjs.org/strata-storage/latest)) |
| Versión en npm | 1.10.0 | 5.0.0 |
| Tamaño del bundle | 9,904 bytes con gzip, 30,559 minificado, versión 1.10.0, 24 dic 2026 | 23,101 bytes con gzip, 83,615 minificado, versión 5.0.0, 24 dic 2026 |
| Descargas semanales | 10,120,037, del 16 dic 2026 al 22 dic 2026 ([fuente](https://api.npmjs.org/downloads/point/last-week/localforage)) | 220, del 16 dic 2026 al 22 dic 2026 ([fuente](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Medimos ambos tamaños el 24 dic 2026: esbuild 0.28.2, la entrada principal completa, minificada, sin las dependencias peer y luego con gzip.
