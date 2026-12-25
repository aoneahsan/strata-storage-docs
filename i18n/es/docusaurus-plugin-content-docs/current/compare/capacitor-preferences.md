---
title: "Migrar desde @capacitor/preferences"
sidebar_label: "Desde @capacitor/preferences"
description: "Reemplaza las llamadas de Capacitor Preferences por el adaptador preferences de Strata Storage, deja de convertir valores a texto y copia las claves."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# Pasar desde @capacitor/preferences

`@capacitor/preferences` guarda cadenas en UserDefaults, SharedPreferences y, en la web, en `localStorage`. Para unos pocos ajustes de texto es la opción más simple, y la mantiene el equipo de Capacitor. Conviene cambiar cuando las preferencias pasan a ser un almacén entre varios, o después de un `JSON.stringify` de más.

## Llamadas de preferencias sin el envoltorio `{ key }` {#preferences-calls-without-the--key--wrapper}

| @capacitor/preferences | Strata Storage |
|---|---|
| `Preferences.set({ key, value })` | `storage.set(key, value, { storage: 'preferences' })` |
| `Preferences.get({ key })` devuelve `{ value }` | `storage.get(key, { storage: 'preferences' })` devuelve el valor |
| `Preferences.remove({ key })` | `storage.remove(key, { storage: 'preferences' })` |
| `Preferences.keys()` devuelve `{ keys }` | `storage.keys(undefined, { storage: 'preferences' })` devuelve el arreglo |
| `Preferences.clear()` | `storage.clear({ storage: 'preferences' })` |

Los valores no tienen que ser cadenas. Los objetos entran y vuelven como objetos.

## Preparar y copiar {#setup-and-copy}

Los adaptadores nativos se registran en ejecución y necesitan `npx cap sync` después de instalar el paquete. Sin eso, el módulo nativo nunca llega a tus proyectos de iOS y Android.

```ts
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const target = Capacitor.isNativePlatform() ? 'preferences' : 'localStorage';

export const storage = defineStorage({ defaultStorages: [target, 'memory'] });

export async function moveFromPreferences(): Promise<void> {
  await registerCapacitorAdapters(storage);
  if (await storage.get<boolean>('moved:preferences')) return;
  const { keys } = await Preferences.keys();
  for (const key of keys) {
    const { value } = await Preferences.get({ key });
    if (value !== null) await storage.set(key, value);
  }
  await storage.set('moved:preferences', true);
}
```

Esto copia cada valor como la cadena que era. Si guardabas JSON, pásalo antes por `JSON.parse` para no arrastrar la conversión a texto.

No des por hecho que las claves antiguas y las nuevas son las mismas entradas, aunque ambas terminen en UserDefaults o SharedPreferences. Copia y luego vuelve a leer.

## Comprobarlo en un dispositivo {#check-it-on-a-device}

Una prueba en el navegador ejercita `localStorage`, no la ruta nativa. Instala una versión con datos antiguos, actualiza a la nueva y lee una clave movida tanto en iOS como en Android ([verificación en dispositivos](../guides/platforms/device-verification.md)). Quita el plugin en una versión posterior.

## Qué dice la documentación de Capacitor {#what-the-capacitor-docs-say}

Leído en la página de la documentación de Capacitor y en el registro de npm el 24 dic 2026. No cubren IndexedDB, sessionStorage, cookies, la URL, Keychain de iOS ni el almacenamiento seguro de Android, así que esas filas no aparecen. [Comprueba @capacitor/preferences por tu cuenta](https://capacitorjs.com/docs/apis/preferences) o mira la [página comparativa](https://stratastorage.aoneahsan.com/compare/capacitor-preferences).

| Almacén o capacidad | @capacitor/preferences | Strata Storage |
|---|---|---|
| localStorage | En parte. Se usa como respaldo cuando se ejecuta como PWA, no se elige directamente ([fuente](https://capacitorjs.com/docs/apis/preferences), 24 dic 2026) | Sí |
| Preferencias nativas (UserDefaults / SharedPreferences) | Sí ([fuente](https://capacitorjs.com/docs/apis/preferences), 24 dic 2026) | Sí |
| Almacenes web y nativos detrás de una sola API | En parte. Una sola API sobre un almacén por plataforma, solo con cadenas; la página dice que no está pensado como base de datos local ([fuente](https://capacitorjs.com/docs/apis/preferences), 24 dic 2026) | Sí |
| Sin dependencias de ejecución | Sí. @capacitor/core es una dependencia peer ([fuente](https://registry.npmjs.org/@capacitor/preferences/latest), 24 dic 2026) | Sí |

| Dato del paquete | @capacitor/preferences | Strata Storage |
|---|---|---|
| Licencia | MIT ([fuente](https://registry.npmjs.org/@capacitor/preferences/latest)) | MIT ([fuente](https://registry.npmjs.org/strata-storage/latest)) |
| Versión en npm | 9.0.3 | 5.0.1 |
| Tamaño del bundle | 807 bytes con gzip, 1,641 minificado, versión 9.0.3, 24 dic 2026. Solo la parte de JavaScript; el código nativo no se cuenta | 23,285 bytes con gzip, 83,954 minificado, versión 5.0.1, 25 dic 2026 |
| Descargas semanales | 1,887,294, del 16 dic 2026 al 22 dic 2026 ([fuente](https://api.npmjs.org/downloads/point/last-week/@capacitor/preferences)) | 220, del 16 dic 2026 al 22 dic 2026 ([fuente](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Medimos ambos tamaños el 24 dic 2026: esbuild 0.28.2, la entrada principal completa, minificada, sin las dependencias peer y luego con gzip.
