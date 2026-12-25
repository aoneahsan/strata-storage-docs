---
title: "Guía de la plataforma Capacitor"
topics: [capacitor, ios, android]
description: "Usa Strata Storage en una app de Capacitor: registra los adaptadores nativos preferences, sqlite, secure y filesystem desde strata-storage/capacitor."
---

# Guía de la plataforma Capacitor

Strata Storage incluye los adaptadores web en su entrada principal. Los adaptadores nativos `preferences`, `sqlite`, `secure` y `filesystem` son opcionales y se activan con `strata-storage/capacitor`.

Strata Storage 5.x está hecho para Capacitor 9. El plugin nativo necesita la API 26 de Android o una más reciente e iOS 16 o posterior.

## Instalación {#installation}

```bash
yarn add strata-storage @capacitor/core
yarn cap sync
```

Compila y sincroniza los proyectos nativos de la app anfitriona después de instalar el paquete. El plugin nativo solo funciona dentro de una app de Capacitor en iOS o Android.

## Preparación básica {#basic-setup}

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
const draft = await storage.get<{ title: string }>('draft');
```

`defineStorage()` registra los adaptadores web. `registerCapacitorAdapters()` agrega los adaptadores nativos y actualiza la instancia en una plataforma nativa; en un navegador termina sin registrarlos. Llámala antes de la primera operación nativa. Usa una sola instancia preparada en tu app en lugar de crear una por pantalla.

## Detección de la plataforma {#platform-detection}

```typescript
import { Capacitor } from '@capacitor/core';

const platform = Capacitor.getPlatform(); // 'web', 'ios' or 'android'
const native = Capacitor.isNativePlatform();
```

Elige un adaptador de forma explícita cuando un valor tenga un requisito de almacenamiento concreto:

```typescript
await storage.set('theme', 'dark', { storage: 'preferences' });
await storage.set('session_token', token, { storage: 'secure', ttl: 3_600_000 });
```

La opción `storage` elige un adaptador registrado. No hace que `preferences` esté disponible en el navegador. Mantén alternativas web en tu lista `defaultStorages` para el código compartido y prueba cada vía nativa explícita en un dispositivo.

## Configuración de los adaptadores nativos {#native-adapter-configuration}

`StrataConfig.adapters.preferences` y `.secure` aceptan booleanos. El `StorageOptions` principal no expone avisos biométricos, directorios del sistema de archivos por llamada ni nombres de archivos de preferencias de Android. Para tener bases de datos SQLite separadas, crea instancias distintas de `SqliteAdapter`, registra cada una con su propia instancia de `Strata` y luego llama a `refreshAdapters()`; consulta la [referencia del adaptador SQLite](../../api/adapters/capacitor/sqlite.md).

## Pruebas {#testing}

Usa la [guía de verificación en dispositivos](./device-verification.md) tanto en iOS como en Android. Una prueba en el navegador ejercita los adaptadores web y el respaldo del plugin, no la persistencia nativa. Después de cambiar código nativo, sincroniza y vuelve a compilar la app anfitriona antes de probar.

## Ver también {#see-also}

- [Guía de Android](./android.md)
- [Guía de iOS](./ios.md)
- [Guía web](./web.md)
- [Ejemplos con varios almacenes](../../examples/multi-storage.md)
