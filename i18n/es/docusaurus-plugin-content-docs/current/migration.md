---
title: "Guía de migración de Strata Storage"
sidebar_position: 9
topics: [migration, capacitor, web]
description: "Actualiza a la forma actual de Strata Storage: defineStorage() en la web, registro de los adaptadores de Capacitor y qué pasa con las claves que ya tienes."
---

# Guía de migración de Strata Storage

El paquete principal exporta la clase `Strata`, pero `new Strata()` empieza **sin adaptadores registrados**. Usa `defineStorage()` para el conjunto web estándar, o registra los adaptadores de forma explícita antes de llamar a los métodos de almacenamiento. Los adaptadores nativos están en la entrada `strata-storage/capacitor`.

## De 4.x a 5.0 {#from-4x-to-50}

**4.x está cerrada y no recibe más versiones.** Usa 5.x.

**Una lectura fallida lanza un error.** En los cuatro almacenes nativos, `localStorage`, `sessionStorage` y la API Cache, `get()` respondía `null` tanto si no había nada guardado como si la lectura fallaba. Ahora un fallo se rechaza con el nuevo `StorageReadError` (`code: 'STORAGE_READ_FAILED'`); `null` significa que no hay nada guardado. Si tratas `null` como "sesión cerrada", ya no cerrarás la sesión de nadie porque el almacén de claves esté bloqueado.

```typescript
import { StorageReadError } from 'strata-storage';

try {
  const session = await storage.get('session', { storage: 'secure' });
  if (session === null) showSignIn();
} catch (error) {
  if (error instanceof StorageReadError) retryLater();
  else throw error;
}
```

**`secure` nunca recurre a un almacén sin cifrar.** Con `defaultStorages: ['secure', 'localStorage']` y sin adaptadores nativos registrados, 4.x escribía el valor en `localStorage`. 5.0 lanza un error. Define `allowInsecureFallback: 'web'` para permitirlo solo en navegadores, o `true` para permitirlo en todas partes. Cualquier otro almacén de la lista que nadie haya registrado se sigue omitiendo, con un aviso en la consola.

```typescript
const storage = defineStorage({
  defaultStorages: ['secure', 'localStorage'],
  allowInsecureFallback: 'web',
});
await registerCapacitorAdapters(storage);
```

**La instancia `storage` ya preparada pasó a `strata-storage/default`,** con `ensureInitialized` y la exportación predeterminada. Importar `strata-storage` ya no crea una instancia. Tomar de él una sola exportación pequeña ahora cuesta 0.3 kB con gzip, frente a 20.4 kB antes. Una app que llama a `defineStorage()` sigue incluyendo los adaptadores web y crece 0.9 kB.

```diff
- import { storage } from 'strata-storage';
+ import { storage } from 'strata-storage/default';
```

**`strata-storage/capacitor` importa `@capacitor/core` por sí mismo.** Antes buscaba el plugin en `window.Capacitor`, lo que solo funciona después de que la app haya cargado `@capacitor/core`. Antes de eso, todos los almacenes nativos se declaraban no disponibles, para siempre.

**La versión del plugin para navegador ya no ofrece `secure`.** Guardaba esos valores en IndexedDB sin cifrar.

**El cifrado en Android usa claves guardadas en Android Keystore** (AES-256-GCM para las entradas, HMAC-SHA256 para sus nombres) en lugar de `EncryptedSharedPreferences` de Jetpack, que está en desuso. Los valores escritos por 4.x pasan al archivo nuevo la primera vez que se lee cada uno; la copia anterior se borra solo después de que la nueva está en el disco. El aviso de Gradle sobre la API en desuso ya no aparece. Si tu propio código nativo abre el archivo anterior directamente, lee esos valores con Strata.

## Preparación web {#web-setup}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await storage.set('draft', { title: 'First draft' });
const draft = await storage.get<{ title: string }>('draft');
```

La fábrica registra los adaptadores web y se inicializa de forma diferida en la primera operación. Llamar tú mismo a `initialize()` es opcional. Una preparación manual con `new Strata()` debe llamar a `registerWebAdapters(storage)` o `storage.registerAdapter(...)` antes de usarse.

## Preparación de Capacitor {#capacitor-setup}

```typescript
import { Capacitor } from '@capacitor/core';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: Capacitor.isNativePlatform()
    ? ['sqlite', 'preferences', 'memory']
    : ['indexedDB', 'localStorage', 'memory'],
});
await registerCapacitorAdapters(storage);

await storage.set('draft', { title: 'First draft' });
```

`registerCapacitorAdapters()` registra Preferences, SQLite, Secure y Filesystem en una plataforma nativa de Capacitor y luego actualiza la instancia. En un navegador no registra nada nativo. Impórtala desde la subruta de Capacitor, no desde la raíz del paquete.

## Claves existentes {#existing-keys}

Los adaptadores web `localStorage` y `sessionStorage` ahora escriben con el prefijo físico `strata:`. La biblioteca puede adoptar al leer sus propios sobres antiguos sin prefijo. Si un script externo lee una clave física directamente antes de que cargue Strata, configura `keyPrefix: false` y prueba ese lector antes de actualizar; [configuración](./configuration.md#key-ownership) explica cómo se comprueba a quién pertenece una clave.

## Verificar la migración {#verify-the-migration}

1. Compila con las exportaciones actuales del paquete y revisa el registro de adaptadores en cada instancia `new Strata()` propia.
2. Lee una clave conocida anterior a la actualización, escribe un valor nuevo, recarga y vuelve a leerlo.
3. En iOS y Android, sincroniza el proyecto nativo y sigue la [guía de verificación en dispositivos](./guides/platforms/device-verification.md). Las pruebas en el navegador no pueden demostrar la persistencia nativa.
