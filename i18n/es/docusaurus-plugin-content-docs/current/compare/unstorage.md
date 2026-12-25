---
title: "Pasar de unstorage a Strata Storage"
sidebar_label: "Desde unstorage"
description: "Cambia getItem y setItem de unstorage por llamadas de Strata Storage en el cliente, relaciona drivers con adaptadores y mira cuándo conviene quedarte."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# Pasar desde unstorage

Quédate en unstorage si el mismo código se ejecuta en servidores o entornos edge, o si montas Redis, S3 o Cloudflare KV. Strata no tiene drivers de servidor ni pretende tenerlos. Strata es para almacenamiento que vive por completo en el dispositivo, donde quieres Keychain, el cifrado con Android Keystore, SQLite, cookies o la URL.

## Casi los mismos nombres {#mostly-the-same-names}

| unstorage | Strata Storage |
|---|---|
| `store.setItem(key, value)` | `storage.set(key, value)` |
| `store.getItem(key)` | `storage.get(key)` |
| `store.hasItem(key)` | `storage.has(key)` |
| `store.removeItem(key)` | `storage.remove(key)` |
| `store.getKeys()` | `storage.keys()` |
| `store.clear()` | `storage.clear()` |
| `store.watch(callback)` | `storage.subscribe(callback)` |
| `driver: localStorageDriver()` | `{ storage: 'localStorage' }` |
| `driver: indexedDbDriver()` | `{ storage: 'indexedDB' }` |
| `store.mount('prefs', driver)` | `{ storage: 'preferences' }` en las llamadas que lo necesiten |

En lugar de montar un driver en una ruta, nombras el adaptador en la llamada, o defines el orden una vez con `defaultStorages`.

## Copiar entre drivers {#copying-across-drivers}

```ts
import { createStorage } from 'unstorage';
import localStorageDriver from 'unstorage/drivers/localstorage';
import { DEFAULT_WEB_KEY_PREFIX, defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['localStorage', 'memory'] });

export async function moveFromUnstorage(): Promise<void> {
  if (await storage.get<boolean>('moved:unstorage')) return;
  const old = createStorage({ driver: localStorageDriver({}) });
  for (const key of await old.getKeys()) {
    if (!key.startsWith(DEFAULT_WEB_KEY_PREFIX)) await storage.set(key, await old.getItem(key));
  }
  await storage.set('moved:unstorage', true);
}
```

La comprobación del prefijo evita que la copia tome las entradas propias de Strata cuando ambas bibliotecas comparten `localStorage`. unstorage normaliza los separadores a `:`, así que una clave escrita como `a/b` llega como `a:b`. Actualiza cualquier código que arme esas claves a mano.

Define un `base` en el driver anterior si usabas uno, o enumerarás claves fuera de tu propia área. Vuelve a leer claves reales antes de quitarlas.

## Los drivers de unstorage, según su documentación {#unstorages-drivers-as-documented}

Leímos la lista de drivers, la guía y la ficha de npm el 24 dic 2026. Cuatro filas no están cubiertas por esas páginas, y así lo dicen; es un vacío en lo escrito, no un veredicto. [Comprueba unstorage por tu cuenta](https://unstorage.unjs.io) o mira ambos en la [página comparativa](https://stratastorage.aoneahsan.com/compare/unstorage).

| Almacén o capacidad | unstorage | Strata Storage |
|---|---|---|
| localStorage | Sí ([fuente](https://unstorage.unjs.io/drivers), 24 dic 2026) | Sí |
| IndexedDB | Sí. Mediante idb-keyval ([fuente](https://unstorage.unjs.io/drivers), 24 dic 2026) | Sí |
| sessionStorage | Sí ([fuente](https://unstorage.unjs.io/drivers), 24 dic 2026) | Sí |
| Cookies | No se indica en las páginas que revisamos | Sí |
| Parámetros de URL como almacén | No se indica en las páginas que revisamos | Sí |
| Keychain de iOS | No se indica en las páginas que revisamos | Sí |
| Almacenamiento seguro de Android (con Keystore) | No se indica en las páginas que revisamos | Sí |
| Preferencias nativas (UserDefaults / SharedPreferences) | Sí. Requiere instalar @capacitor/preferences aparte ([fuente](https://unstorage.unjs.io/drivers/capacitor-preferences), 24 dic 2026) | Sí |
| Almacenes web y nativos detrás de una sola API | Sí. Los drivers se montan en una sola instancia; el driver nativo cubre solo preferencias ([fuente](https://unstorage.unjs.io/guide), 24 dic 2026) | Sí |
| Sin dependencias de ejecución | Sí. Sin campo dependencies; tú instalas el paquete que necesita cada driver ([fuente](https://registry.npmjs.org/unstorage/latest), 24 dic 2026) | Sí |

| Dato del paquete | unstorage | Strata Storage |
|---|---|---|
| Licencia | MIT ([fuente](https://registry.npmjs.org/unstorage/latest)) | MIT ([fuente](https://registry.npmjs.org/strata-storage/latest)) |
| Versión en npm | 2.0.0-beta.0. La etiqueta latest del registro apuntaba a 2.0.0-beta.0 el 24 dic 2026 | 5.0.1 |
| Tamaño del bundle | 5,594 bytes con gzip, 18,101 minificado, versión 2.0.0-beta.0, 24 dic 2026 | 23,285 bytes con gzip, 83,954 minificado, versión 5.0.1, 25 dic 2026 |
| Descargas semanales | 30,061,634, del 16 dic 2026 al 22 dic 2026 ([fuente](https://api.npmjs.org/downloads/point/last-week/unstorage)) | 220, del 16 dic 2026 al 22 dic 2026 ([fuente](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Medimos ambos tamaños el 24 dic 2026: esbuild 0.28.2, la entrada principal completa, minificada, sin las dependencias peer y luego con gzip.
