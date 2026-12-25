---
title: "Desde capacitor-secure-storage-plugin"
sidebar_label: "Desde capacitor-secure-storage-plugin"
description: "Reemplaza las llamadas de SecureStoragePlugin por el adaptador secure de Strata Storage y copia los secretos en el dispositivo, con los límites del adaptador."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# Pasar desde capacitor-secure-storage-plugin

Este plugin hace una sola cosa: guardar secretos de texto en Keychain y en preferencias protegidas con Keystore. Si eso es todo lo que guarda tu app, consérvalo. Cambia cuando el almacén seguro convive con otros y quieres una misma forma de llamada para todos.

## Sin el envoltorio `{ value }` {#unwrapping--value-}

| capacitor-secure-storage-plugin | Strata Storage |
|---|---|
| `SecureStoragePlugin.set({ key, value })` | `storage.set(key, value, { storage: 'secure' })` |
| `SecureStoragePlugin.get({ key })` devuelve `{ value }` | `storage.get(key, { storage: 'secure' })` devuelve el valor |
| `SecureStoragePlugin.remove({ key })` | `storage.remove(key, { storage: 'secure' })` |
| `SecureStoragePlugin.keys()` devuelve `{ value }` | `storage.keys(undefined, { storage: 'secure' })` devuelve el arreglo |
| `SecureStoragePlugin.clear()` | `storage.clear({ storage: 'secure' })` |

Aquí, `get()` sobre una clave que no existe devuelve `null`. Si tu código captura un rechazo del plugin para detectar una clave ausente, cambia esa comprobación.

## Copiar en el dispositivo {#copy-on-the-device}

```ts
import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

export const storage = defineStorage();

export async function moveSecrets(): Promise<void> {
  await registerCapacitorAdapters(storage);
  if (await storage.get<boolean>('moved:secure-plugin', { storage: 'secure' })) return;
  const { value: keys } = await SecureStoragePlugin.keys();
  for (const key of keys) {
    const { value } = await SecureStoragePlugin.get({ key });
    await storage.set(key, value, { storage: 'secure' });
  }
  await storage.set('moved:secure-plugin', true, { storage: 'secure' });
}
```

No registres estos valores mientras pruebas la copia. Ejecuta `npx cap sync` después de instalar, o el módulo nativo nunca llegará a tus proyectos.

## Límites que conviene leer antes {#limits-to-read-first}

El adaptador `secure` no expone la accesibilidad de Keychain, un requisito biométrico ni un aviso de autenticación ([adaptador secure](../api/adapters/capacitor/secure.md)). Además, es solo nativo. Una prueba en el navegador no lo ejercita, así que comprueba la lectura en [cada dispositivo](../guides/platforms/device-verification.md), y solo entonces elimina las entradas del plugin con `SecureStoragePlugin.clear()`, en una versión posterior.

## El plugin, según su README {#the-plugin-per-its-readme}

Del README y la ficha de npm, 24 dic 2026. Cinco filas dicen "No se indica en las páginas que revisamos": las páginas del plugin no tocan esos puntos, lo que no dice nada sobre si podría hacerlo. [Comprueba capacitor-secure-storage-plugin por tu cuenta](https://github.com/martinkasa/capacitor-secure-storage-plugin) o abre la [página comparativa](https://stratastorage.aoneahsan.com/compare/capacitor-secure-storage-plugin).

| Almacén o capacidad | capacitor-secure-storage-plugin | Strata Storage |
|---|---|---|
| localStorage | En parte. En la web, los valores van a localStorage codificados en base64; el README dice que el navegador no tiene almacenamiento seguro ([fuente](https://github.com/martinkasa/capacitor-secure-storage-plugin/blob/master/README.md), 24 dic 2026) | Sí |
| IndexedDB | No se indica en las páginas que revisamos | Sí |
| sessionStorage | No se indica en las páginas que revisamos | Sí |
| Cookies | No se indica en las páginas que revisamos | Sí |
| Parámetros de URL como almacén | No se indica en las páginas que revisamos | Sí |
| Keychain de iOS | Sí ([fuente](https://github.com/martinkasa/capacitor-secure-storage-plugin/blob/master/README.md), 24 dic 2026) | Sí |
| Almacenamiento seguro de Android (con Keystore) | Sí ([fuente](https://github.com/martinkasa/capacitor-secure-storage-plugin/blob/master/README.md), 24 dic 2026) | Sí |
| Preferencias nativas (UserDefaults / SharedPreferences) | No se indica en las páginas que revisamos | Sí |
| Almacenes web y nativos detrás de una sola API | En parte. Una sola API, solo para el almacén seguro, con valores de texto ([fuente](https://github.com/martinkasa/capacitor-secure-storage-plugin/blob/master/README.md), 24 dic 2026) | Sí |
| Sin dependencias de ejecución | Sí. @capacitor/core es una dependencia peer ([fuente](https://registry.npmjs.org/capacitor-secure-storage-plugin/latest), 24 dic 2026) | Sí |

| Dato del paquete | capacitor-secure-storage-plugin | Strata Storage |
|---|---|---|
| Licencia | MIT ([fuente](https://registry.npmjs.org/capacitor-secure-storage-plugin/latest)) | MIT ([fuente](https://registry.npmjs.org/strata-storage/latest)) |
| Versión en npm | 0.15.0 | 5.0.1 |
| Tamaño del bundle | 657 bytes con gzip, 1,424 minificado, versión 0.15.0, 24 dic 2026. Solo la parte de JavaScript; el código nativo no se cuenta | 23,285 bytes con gzip, 83,954 minificado, versión 5.0.1, 25 dic 2026 |
| Descargas semanales | 360,708, del 16 dic 2026 al 22 dic 2026 ([fuente](https://api.npmjs.org/downloads/point/last-week/capacitor-secure-storage-plugin)) | 220, del 16 dic 2026 al 22 dic 2026 ([fuente](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Medimos ambos tamaños el 24 dic 2026: esbuild 0.28.2, la entrada principal completa, minificada, sin las dependencias peer y luego con gzip.
