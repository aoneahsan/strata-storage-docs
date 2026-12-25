---
title: "Migrar desde @ionic/storage"
sidebar_label: "Desde @ionic/storage"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "De @ionic/storage a Strata Storage: las llamadas equivalen una a una salvo create(), cómo copiar las claves y qué cambia en almacenes nativos y cifrado."
---

# Pasar desde @ionic/storage

`@ionic/storage` se apoya en localForage y tiene la misma forma de clave y valor, así que las llamadas equivalen una a una. Si usas Ionic con su módulo de Angular y piensas usar Ionic Secure Storage, quedarte es razonable. Strata tiene más sentido si prefieres obtener el cifrado y los almacenes nativos de un solo paquete, sin drivers que agregar.

## Una a una, salvo `create()` {#one-to-one-apart-from-create}

| @ionic/storage | Strata Storage |
|---|---|
| `await store.create()` | No hace falta: la instancia arranca en el primer uso |
| `store.set(key, value)` | `storage.set(key, value)` |
| `store.get(key)` | `storage.get(key)` |
| `store.remove(key)` | `storage.remove(key)` |
| `store.keys()` | `storage.keys()` |
| `store.clear()` | `storage.clear()` |
| `store.forEach(fn)` | `keys()` y `get()` en un bucle |
| `store.length()` | `(await storage.keys()).length` |
| `defineDriver(CordovaSQLiteDriver)` | `registerCapacitorAdapters(storage)` |

## Copiar las claves existentes {#copy-the-existing-keys}

```ts
import { Storage } from '@ionic/storage';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'localStorage', 'memory'] });

export async function moveFromIonicStorage(): Promise<void> {
  if (await storage.get<boolean>('moved:ionic-storage')) return;
  const old = new Storage();
  await old.create();
  for (const key of await old.keys()) {
    await storage.set(key, await old.get(key));
  }
  await storage.set('moved:ionic-storage', true);
}
```

Si configuraste un `name`, `storeName` o `driverOrder` propios, pasa las mismas opciones a `new Storage()`, o abrirás un almacén vacío y no copiarás nada. Ejecuta esto dentro de la app en el dispositivo, porque ahí están los datos anteriores.

## Almacenes nativos y cifrado {#native-stores-and-encryption}

En una versión nativa, registra los adaptadores y elige `sqlite`, `preferences` o `secure` en cada llamada ([preparación de Capacitor](../migration.md#capacitor-setup)). El cifrado es parte del paquete y viene apagado: `{ encrypt: true }` en un `set()`, con una contraseña en la configuración `encryption` de la instancia ([guía de cifrado](../guides/features/encryption.md)). Es un formato distinto del de Ionic Secure Storage, así que todo lo que se cifró allí hay que leerlo primero con ese producto.

## Leído en el README de @ionic/storage {#read-from-ionicstorages-readme}

Leído el 24 dic 2026. El README y la ficha de npm cubren localStorage, IndexedDB, la API basada en drivers y la dependencia de localforage. No mencionan sessionStorage, cookies, la URL, Keychain, el almacenamiento seguro de Android ni las preferencias nativas, así que esas filas no aparecen. [Comprueba @ionic/storage por tu cuenta](https://github.com/ionic-team/ionic-storage) o compara en la [página comparativa](https://stratastorage.aoneahsan.com/compare/ionic-storage).

| Almacén o capacidad | @ionic/storage | Strata Storage |
|---|---|---|
| localStorage | Sí ([fuente](https://github.com/ionic-team/ionic-storage/blob/main/README.md), 24 dic 2026) | Sí |
| IndexedDB | Sí ([fuente](https://github.com/ionic-team/ionic-storage/blob/main/README.md), 24 dic 2026) | Sí |
| Almacenes web y nativos detrás de una sola API | En parte. Una sola API con un orden de drivers; SQLite nativo necesita un driver de Cordova instalado aparte o Ionic Secure Storage ([fuente](https://github.com/ionic-team/ionic-storage/blob/main/README.md), 24 dic 2026) | Sí |
| Sin dependencias de ejecución | No. Depende de localforage ([fuente](https://registry.npmjs.org/@ionic/storage/latest), 24 dic 2026) | Sí |

| Dato del paquete | @ionic/storage | Strata Storage |
|---|---|---|
| Licencia | MIT ([fuente](https://registry.npmjs.org/@ionic/storage/latest)) | MIT ([fuente](https://registry.npmjs.org/strata-storage/latest)) |
| Versión en npm | 4.0.0 | 5.0.1 |
| Tamaño del bundle | 10,394 bytes con gzip, 31,983 minificado, versión 4.0.0, 24 dic 2026 | 23,285 bytes con gzip, 83,954 minificado, versión 5.0.1, 25 dic 2026 |
| Descargas semanales | 149,004, del 16 dic 2026 al 22 dic 2026 ([fuente](https://api.npmjs.org/downloads/point/last-week/@ionic/storage)) | 220, del 16 dic 2026 al 22 dic 2026 ([fuente](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Medimos ambos tamaños el 24 dic 2026: esbuild 0.28.2, la entrada principal completa, minificada, sin las dependencias peer y luego con gzip.
