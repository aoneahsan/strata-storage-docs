---
title: "Instalar Strata Storage"
sidebar_position: 2
topics: [installation, capacitor]
description: "Instala Strata Storage 5.0.0 con Node 24.13 o posterior, verifica una escritura en el navegador y agrega un binding, Capacitor o Firebase si hace falta."
---

# Instalación

Strata Storage 5.0.0 necesita Node 24.13 o posterior en tus herramientas y se publica como ESM. El paquete principal no tiene dependencias de ejecución. Las integraciones con frameworks, Firebase y Capacitor son importaciones opcionales por subruta, con sus propios requisitos peer. Su plugin nativo está hecho para Capacitor 9. 5.x es la línea que se mantiene: 4.x y las anteriores ya no reciben versiones. Si vienes de 4.x, lee antes la [guía de migración](./migration.md#from-4x-to-50).

## Agregar el paquete {#add-the-package}

```bash
yarn add strata-storage
```

Con otro gestor de paquetes, usa su comando normal para agregar paquetes. La entrada principal para el navegador es `strata-storage`.

## Verificar una escritura en el navegador {#verify-a-browser-write}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('installation-check', 'ready', { storage: 'memory' });
const result = await storage.get<string>('installation-check', {
  storage: 'memory',
});
console.log(result); // ready
```

`defineStorage()` registra los adaptadores web estándar y se inicializa de forma diferida. La prueba con memory funciona en una página del navegador sin pedir almacenamiento persistente. Después, sigue el [Inicio rápido](./quick-start.md) con el adaptador que usará tu app.

## Agregar un binding de framework solo si hace falta {#add-a-framework-binding-only-when-needed}

El paquete exporta `strata-storage/react`, `strata-storage/vue` y `strata-storage/angular`. Instala en tu app la dependencia peer del framework correspondiente y sigue su [ejemplo de integración](./examples/README.md). Una llamada básica a `defineStorage()` no necesita un Provider ni un plugin del framework.

## Agregar los adaptadores de Capacitor solo en una app de Capacitor {#add-capacitor-adapters-only-in-a-capacitor-app}

Instala la dependencia peer opcional `@capacitor/core` con el gestor de paquetes de tu app y sincroniza el proyecto nativo después de instalar el paquete. Registra los adaptadores antes de elegir un almacén nativo:

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage();
await registerCapacitorAdapters(storage);
await storage.set('device-setting', 'ready', { storage: 'preferences' });
const result = await storage.get<string>('device-setting', {
  storage: 'preferences',
});
```

Este fragmento necesita una app de Capacitor en ejecución en iOS o Android. En una pestaña del navegador, la función de registro termina sin agregar adaptadores nativos. Sigue la [secuencia de verificación en dispositivos](./guides/platforms/device-verification.md), incluida una lectura después de reiniciar la app. El adaptador Secure usa el almacenamiento de la plataforma, pero no expone una opción de aviso biométrico; no agregues el texto de uso de Face ID solo por este paquete.

## Integración opcional con Firebase {#optional-firebase-integration}

Instala la dependencia peer `firebase` solo si tu app usa la [integración con Firebase](./guides/platforms/firebase.md). Su preparación y su autenticación siguen siendo responsabilidad de tu app. El paquete principal no ofrece una cuenta alojada ni sincronización automática entre dispositivos.

## Contraseñas de cifrado {#encryption-passwords}

No pongas una contraseña de cifrado en un archivo `.env` del navegador ni en una configuración compilada: las herramientas de compilación pueden incluirla en JavaScript público. Una escritura cifrada necesita una instancia con el cifrado activado **y** una contraseña que aporte el usuario u otro flujo adecuado en tiempo de ejecución. Sigue la [guía de cifrado](./guides/features/encryption.md) para ver las opciones exactas y qué implica para la recuperación. Un secreto del servidor solo debe estar en el servidor.

## Solución de problemas {#troubleshooting}

- "No available storage adapters" suele significar que una instancia `new Strata()` creada a mano no tiene adaptadores registrados. Usa `defineStorage()` para el conjunto estándar del navegador o registra el adaptador de forma explícita.
- No se puede elegir un adaptador nativo desde una página de navegador normal. Comprueba el registro de Capacitor y el entorno del dispositivo.
- Si una escritura cifrada lanza un error porque falta la contraseña, proporciónala en el flujo de la aplicación; no silencies el fallo ni incluyas una contraseña fija en el bundle.

Consulta [solución de problemas](./reference/troubleshooting.md) para ver otros casos de error.
