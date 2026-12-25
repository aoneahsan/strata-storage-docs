---
slug: strata-storage-5-0-0
title: "Strata Storage 5.0.0"
description: "Cinco arreglos para casos en los que Strata seguía adelante en silencio con datos inaccesibles o sin cifrar. Cuatro cambian lo que ve tu código."
date: 2026-12-24
authors:
  - name: Equipo de Strata Storage
    title: Colaboradores del paquete
---

## ¿Qué cambió en Strata Storage 5.0.0? {#what-changed-in-strata-storage-500}

Cinco arreglos para casos en los que Strata seguía adelante en silencio mientras los datos no se podían alcanzar o estaban sin cifrar. Cuatro cambian lo que ve tu código, así que esta es una versión principal.

<!-- truncate -->

### Cambios incompatibles {#breaking}

- **Una lectura fallida lanza un error.** En los cuatro almacenes nativos, `localStorage`, `sessionStorage` y la API Cache, `get()` respondía `null` tanto si no había nada guardado como si la lectura fallaba. Ahora un fallo se rechaza con el nuevo `StorageReadError` (`code: 'STORAGE_READ_FAILED'`); `null` significa que no hay nada guardado. Si tratas `null` como "sesión cerrada", ya no cerrarás la sesión de nadie porque el almacén de claves esté bloqueado.
- **`secure` nunca recurre a un almacén sin cifrar.** Con `defaultStorages: ['secure', 'localStorage']` y sin adaptadores nativos registrados, 4.x escribía el valor en `localStorage`. 5.0 lanza un error. Define `allowInsecureFallback: 'web'` para permitirlo solo en navegadores, o `true` para permitirlo en todas partes. Cualquier otro almacén de la lista que nadie haya registrado se sigue omitiendo, con un aviso en la consola.
- **La instancia `storage` ya preparada pasó a `strata-storage/default`,** con `ensureInitialized` y la exportación predeterminada. Importar `strata-storage` ya no crea una instancia. Tomar de él una sola exportación pequeña ahora cuesta 0.3 kB con gzip, frente a 20.4 kB antes. Una app que llama a `defineStorage()` sigue incluyendo los adaptadores web y crece 0.9 kB.
- **`strata-storage/capacitor` importa `@capacitor/core` por sí mismo.** Antes buscaba el plugin en `window.Capacitor`, lo que solo funciona después de que la app haya cargado `@capacitor/core`. Antes de eso, todos los almacenes nativos se declaraban no disponibles, para siempre.
- **La versión del plugin para navegador ya no ofrece `secure`.** Guardaba esos valores en IndexedDB sin cifrar.

### Cambiado {#changed}

- **El cifrado en Android usa claves guardadas en Android Keystore** (AES-256-GCM para las entradas, HMAC-SHA256 para sus nombres) en lugar de `EncryptedSharedPreferences` de Jetpack, que está en desuso. Los valores escritos por 4.x pasan al archivo nuevo la primera vez que se lee cada uno; la copia anterior se borra solo después de que la nueva está en el disco. El aviso de Gradle sobre la API en desuso ya no aparece. Si tu propio código nativo abre el archivo anterior directamente, lee esos valores con Strata.
- Los errores nativos incluyen su causa en el mensaje.
- Las dependencias de desarrollo y la app de demostración usan versiones actuales.

### Corregido {#fixed}

- Una pestaña cuya conexión de IndexedDB o Cache cerró otra pestaña la vuelve a abrir en la siguiente llamada. Antes fallaba hasta recargar la página.
- iOS: las clases de almacenamiento ya no marcan con `@objc` métodos que Objective-C no puede representar, algo que el compilador de Swift rechaza. El código de iOS de esta versión no se ha compilado; si tu compilación muestra un error, abre un issue.
- Android e iOS informan de una fila de SQLite o un archivo dañados en lugar de tratarlos como ausentes.

### En desuso {#deprecated}

- **4.x está cerrada y no recibe más versiones.** Usa 5.x. Sigue los [pasos de migración](https://stratastorage-docs.aoneahsan.com/migration/#from-4x-to-50).

```bash
yarn add strata-storage@5.0.0
```

Lee el [registro de cambios completo](https://stratastorage-docs.aoneahsan.com/reference/changelog/) para ver el detalle de la versión.
