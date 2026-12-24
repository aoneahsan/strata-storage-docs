---
description: "Una instancia de Strata Storage para una app de Capacitor: registra los adaptadores nativos, elige almacén por plataforma y pruébala en un teléfono."
---

# Ejemplos de una app de Capacitor

Una app de Capacitor puede usar las mismas llamadas `set()` y `get()` en web, iOS y Android después de registrar los adaptadores nativos. Una versión de navegador ejercita los adaptadores web; la persistencia nativa hay que probarla en dispositivos.

## Preparación básica con Capacitor {#basic-capacitor-setup}

```typescript
import { Capacitor } from '@capacitor/core';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const native = Capacitor.isNativePlatform();
const storage = defineStorage({
  namespace: 'my-app',
  defaultStorages: native
    ? ['sqlite', 'preferences', 'memory']
    : ['indexedDB', 'localStorage', 'memory'],
});
if (native) await registerCapacitorAdapters(storage);

await storage.set('draft', { title: 'First pass' });
const draft = await storage.get<{ title: string }>('draft');
```

Crea esta instancia una sola vez en el arranque de la app y compártela con las pantallas. Llama a `registerCapacitorAdapters()` antes de la primera operación nativa.

## Almacenamiento según la plataforma {#platform-specific-storage}

```typescript
if (native) {
  await storage.set('theme', 'dark', { storage: 'preferences' });
  await storage.set('offline-draft', draft, { storage: 'sqlite' });
  await storage.set('device-credential', credential, { storage: 'secure' });
} else {
  await storage.set('theme', 'dark', { storage: 'localStorage' });
  await storage.set('offline-draft', draft, { storage: 'indexedDB' });
}
```

Un tipo de almacenamiento nativo indicado de forma explícita no está disponible en un navegador normal. Elige una alternativa de respaldo para el navegador en el código compartido; comprueba la disponibilidad nativa y la escritura y lectura en ambos dispositivos.

## Autenticación biométrica {#biometric-authentication}

El adaptador `secure` de Strata no ofrece un aviso biométrico ni una opción `biometricOnly`. Si la app anfitriona necesita una comprobación biométrica, debe elegir y verificar un mecanismo de autenticación aparte. Esa comprobación no garantiza que un valor escrito con Strata siga exigiendo biometría en lecturas posteriores.

## Persistencia del estado de la app {#app-state-persistence}

```typescript
import { App } from '@capacitor/app';

const listener = await App.addListener('appStateChange', async ({ isActive }) => {
  if (!isActive) {
    await storage.set('lastPauseAt', Date.now(), {
      storage: native ? 'preferences' : 'localStorage',
    });
  }
});

// Remove the listener when the app shell is disposed.
await listener.remove();
```

Usa la [guía de verificación en dispositivos](../guides/platforms/device-verification.md) para probar la persistencia tras un reinicio y cada adaptador. Un evento de estado de la app no sustituye a esperar a que termine una escritura cuando los datos deben perdurar.

## Ver también {#see-also}

- [Guía de la plataforma Capacitor](../guides/platforms/capacitor.md)
- [Referencia de los adaptadores nativos](../api/adapters/README.md)
