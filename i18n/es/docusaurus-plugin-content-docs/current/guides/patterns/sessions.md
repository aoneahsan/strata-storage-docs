---
title: "Patrones de estado de sesión"
topics: [session, ttl, web]
description: "Mantén el estado de sesión del cliente con Strata Storage, por pestaña o entre recargas, límpialo al cerrar sesión y deja la autorización al servidor."
---

# Patrones de estado de sesión

Strata Storage puede conservar **estado del cliente** para una pestaña del navegador o entre recargas. No crea, valida, revoca ni sincroniza una sesión de autenticación del servidor. Deja la autenticación y la autorización en el servidor; emite allí una cookie `HttpOnly` si la aplicación necesita una credencial de sesión en el navegador.

## Estado limitado a la pestaña {#tab-scoped-state}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  namespace: 'checkout-draft',
  defaultStorages: ['sessionStorage', 'memory'],
});

await storage.set('step', 2, {
  storage: 'sessionStorage',
  ttl: 1_800_000,
});
const step = await storage.get<number>('step', {
  storage: 'sessionStorage',
});
```

`sessionStorage` sobrevive a una recarga en la misma pestaña, pero se limita a ella. Si quieres un estado que siga ahí después de cerrar la pestaña, elige `localStorage` o `indexedDB` de forma explícita y ten en cuenta que se conserva más tiempo.

## Limpieza al cerrar sesión {#sign-out-cleanup}

```typescript
const keys = await storage.keys(/^draft:/, { storage: 'sessionStorage' });
for (const key of keys) {
  await storage.remove(key, { storage: 'sessionStorage' });
}
```

Borra el estado de la aplicación al cerrar sesión, después de que el servidor termine la sesión de autenticación. `clear({ storage: 'sessionStorage', prefix: 'draft:' })` también sirve cuando todo el conjunto que coincide pertenece a esta instancia.

## Estado nativo {#native-state}

Una app de Capacitor puede elegir `secure` para un valor local sensible después de llamar a `registerCapacitorAdapters(storage)`. El `StorageOptions` público no tiene una opción de aviso biométrico ni de accesibilidad de Keychain; las guías de [iOS](../platforms/ios.md) y [Android](../platforms/android.md) describen hasta dónde llega. Verifica la persistencia nativa en un dispositivo.

## Ver también {#see-also}

- [Guía de TTL](../features/ttl.md)
- [Guía de sincronización](../features/sync.md)
- [Ejemplo de autenticación de usuarios](../../examples/user-auth.md)
- [Carrito de compras local](../../examples/shopping-cart.md)
