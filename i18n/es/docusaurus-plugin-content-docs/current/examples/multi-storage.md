---
description: "Usa varios adaptadores en una instancia de Strata Storage: respaldo, adaptadores por llamada y por plataforma, y por qué una escritura fallida no se reintenta."
---

# Ejemplos con varios almacenes

Una instancia de Strata puede elegir entre sus adaptadores registrados. La lista predeterminada escoge el primero disponible al inicializarse; un error de escritura posterior no se reintenta solo en otro lugar.

## Cadena de respaldo {#storage-fallback-chain}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'sessionStorage', 'memory'],
});
await storage.set('draft', { title: 'First pass' });
```

Usa un arreglo explícito en una operación cuando quien llama necesita su propio orden de preferencia:

```typescript
await storage.set('draft', draft, {
  storage: ['indexedDB', 'localStorage'],
});
```

## Operaciones en un almacén concreto {#storage-specific-operations}

```typescript
await storage.set('profile', profile, { storage: 'indexedDB' });
await storage.set('tab', 'details', { storage: 'sessionStorage' });
await storage.set('temporary-filter', filter, { storage: 'memory', ttl: 300_000 });
```

Elige el adaptador según cuánto debe durar el valor y su cuota. `memory` se pierde cuando termina la página; `sessionStorage` se limita a la pestaña.

## Almacenamiento que se adapta a la plataforma {#platform-adaptive-storage}

```typescript
import { Capacitor } from '@capacitor/core';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const native = Capacitor.isNativePlatform();
const storage = defineStorage({
  defaultStorages: native
    ? ['sqlite', 'preferences', 'memory']
    : ['indexedDB', 'localStorage', 'memory'],
});
if (native) await registerCapacitorAdapters(storage);
```

Los almacenes nativos necesitan que registres sus adaptadores y los verifiques en dispositivos. `secure` no es un respaldo para el navegador.

## Migración entre almacenes {#storage-migration}

```typescript
const keys = await storage.keys(/^draft:/, { storage: 'localStorage' });
for (const key of keys) {
  const value = await storage.get(key, { storage: 'localStorage' });
  if (value === null) continue;
  await storage.set(key, value, { storage: 'indexedDB' });
  const copied = await storage.get(key, { storage: 'indexedDB' });
  if (copied !== null) await storage.remove(key, { storage: 'localStorage' });
}
```

Prueba las migraciones con datos reales antes de quitar la clave anterior. Que una lectura no sea null no demuestra por sí solo que los objetos sean iguales; agrega una verificación propia de tu aplicación cuando eso importe.

## Reparto entre almacenes {#storage-load-balancing}

Strata no mueve valores entre adaptadores según su uso actual. Elige el adaptador de forma explícita con las reglas de cuota y retención de tu aplicación.

## Estrategia de sincronización {#storage-sync-strategy}

Para recibir avisos entre pestañas, configura `sync` y suscríbete a los cambios. No es una fusión atómica de escrituras simultáneas. Consulta la [guía de sincronización entre pestañas](../guides/features/sync.md).

## Elegir almacén según el dato {#storage-type-routing}

```typescript
function storageForKey(key: string): 'indexedDB' | 'memory' {
  return key.startsWith('draft:') ? 'indexedDB' : 'memory';
}

await storage.set(key, value, { storage: storageForKey(key) });
```

No envíes un valor del navegador a un adaptador nativo que no está registrado, ni trates el almacenamiento local como la autoridad de autenticación del servidor.

## Ver también {#see-also}

- [Adaptadores de almacenamiento](../api/adapters/README.md)
- [Guía de configuración](../configuration.md)
