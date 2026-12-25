---
title: "Desde @aparajita/capacitor-secure-storage"
sidebar_label: "Desde @aparajita/capacitor-secure-storage"
description: "Reemplaza las llamadas de SecureStorage por el adaptador secure de Strata Storage y copia los valores JSON; y cuándo iCloud Keychain es motivo para quedarte."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# Pasar desde @aparajita/capacitor-secure-storage

Quédate si usas la sincronización con iCloud Keychain o el acceso a Keychain por elemento. El adaptador `secure` de Strata no ofrece ninguna de las dos cosas, y copiar los datos no las traería. Si no las necesitas, el cambio tiene sentido cuando el almacén seguro es uno de varios en los que escribe tu app.

## Llamadas seguras, con el almacén indicado {#secure-calls-with-the-store-named}

| @aparajita/capacitor-secure-storage | Strata Storage |
|---|---|
| `SecureStorage.set(key, data)` | `storage.set(key, data, { storage: 'secure' })` |
| `SecureStorage.get(key)` | `storage.get(key, { storage: 'secure' })` |
| `SecureStorage.remove(key)` | `storage.remove(key, { storage: 'secure' })` |
| `SecureStorage.keys()` | `storage.keys(undefined, { storage: 'secure' })` |
| `SecureStorage.clear()` | `storage.clear({ storage: 'secure' })` |
| `SecureStorage.setKeyPrefix(prefix)` | `{ namespace }` en cada llamada |

Ambos aceptan datos al estilo de JSON, así que no hay que cambiar la forma de los valores.

## Copiar en el dispositivo {#copy-on-the-device}

```ts
import { SecureStorage } from '@aparajita/capacitor-secure-storage';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

export const storage = defineStorage();

export async function moveSecrets(): Promise<void> {
  await registerCapacitorAdapters(storage);
  if (await storage.get<boolean>('moved:aparajita', { storage: 'secure' })) return;
  for (const key of await SecureStorage.keys()) {
    const value = await SecureStorage.get(key);
    if (value !== null) await storage.set(key, value, { storage: 'secure' });
  }
  await storage.set('moved:aparajita', true, { storage: 'secure' });
}
```

Si definiste un prefijo de clave o una opción de sincronización en el plugin anterior, define los mismos antes de ejecutar esto: `keys()` solo enumera el prefijo actual.

## En la web {#on-the-web}

El README del plugin dice que no se use en la web en producción. En Strata, el adaptador `secure` también es solo nativo. Para una versión web, elige un almacén del navegador y activa el [cifrado](../guides/features/encryption.md). El cifrado necesita una contraseña que venga de algún lugar, y una incluida en tu bundle no protege nada, así que es una decisión de diseño que tendrás que tomar.

Comprueba los valores movidos en [cada dispositivo](../guides/platforms/device-verification.md) antes de borrar las entradas antiguas en una versión posterior.

## Qué dicen el README y la ficha de npm {#what-the-readme-and-npm-entry-say}

Comprobado el 24 dic 2026 con el README del plugin y su ficha de npm. Donde una fila dice "No se indica en las páginas que revisamos", esas páginas no lo mencionaban en ningún sentido. [Comprueba @aparajita/capacitor-secure-storage por tu cuenta](https://github.com/aparajita/capacitor-secure-storage) o mira la [página comparativa](https://stratastorage.aoneahsan.com/compare/aparajita-capacitor-secure-storage).

| Almacén o capacidad | @aparajita/capacitor-secure-storage | Strata Storage |
|---|---|---|
| localStorage | En parte. En la web, los datos se guardan sin cifrar en localStorage solo para depurar; el README dice que no se use en la web en producción ([fuente](https://github.com/aparajita/capacitor-secure-storage/blob/main/README.md), 24 dic 2026) | Sí |
| IndexedDB | No se indica en las páginas que revisamos | Sí |
| sessionStorage | No se indica en las páginas que revisamos | Sí |
| Cookies | No se indica en las páginas que revisamos | Sí |
| Parámetros de URL como almacén | No se indica en las páginas que revisamos | Sí |
| Keychain de iOS | Sí ([fuente](https://github.com/aparajita/capacitor-secure-storage/blob/main/README.md), 24 dic 2026) | Sí |
| Almacenamiento seguro de Android (con Keystore) | Sí ([fuente](https://github.com/aparajita/capacitor-secure-storage/blob/main/README.md), 24 dic 2026) | Sí |
| Preferencias nativas (UserDefaults / SharedPreferences) | No se indica en las páginas que revisamos | Sí |
| Almacenes web y nativos detrás de una sola API | En parte. Una sola API, solo para el almacén seguro ([fuente](https://github.com/aparajita/capacitor-secure-storage/blob/main/README.md), 24 dic 2026) | Sí |
| Sin dependencias de ejecución | Sí. @capacitor/core es una dependencia peer desde 9.0.0 ([fuente](https://registry.npmjs.org/@aparajita/capacitor-secure-storage/latest), 24 dic 2026) | Sí |

| Dato del paquete | @aparajita/capacitor-secure-storage | Strata Storage |
|---|---|---|
| Licencia | MIT ([fuente](https://registry.npmjs.org/@aparajita/capacitor-secure-storage/latest)) | MIT ([fuente](https://registry.npmjs.org/strata-storage/latest)) |
| Versión en npm | 9.0.0 | 5.0.1 |
| Tamaño del bundle | 1,684 bytes con gzip, 5,023 minificado, versión 9.0.0, 24 dic 2026. Solo la parte de JavaScript; el código nativo no se cuenta | 23,285 bytes con gzip, 83,954 minificado, versión 5.0.1, 25 dic 2026 |
| Descargas semanales | 677,217, del 16 dic 2026 al 22 dic 2026 ([fuente](https://api.npmjs.org/downloads/point/last-week/@aparajita/capacitor-secure-storage)) | 220, del 16 dic 2026 al 22 dic 2026 ([fuente](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Medimos ambos tamaños el 24 dic 2026: esbuild 0.28.2, la entrada principal completa, minificada, sin las dependencias peer y luego con gzip.
