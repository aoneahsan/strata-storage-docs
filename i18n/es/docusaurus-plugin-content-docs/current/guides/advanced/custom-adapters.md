---
title: "Registrar un adaptador propio"
topics: [adapters, advanced]
description: "Escribe un adaptador propio para Strata Storage: regístralo antes de la primera llamada, implementa el contrato StorageAdapter y valídalo antes de publicarlo."
---

# Guía de adaptadores propios

`Strata.registerAdapter()` acepta un objeto que implementa el contrato `StorageAdapter`. El constructor de la clase **no** registra ningún adaptador, así que el registro manual debe hacerse antes de la primera operación.

## Registro manual {#manual-registration}

```typescript
import { Strata, MemoryAdapter } from 'strata-storage';

const storage = new Strata({ defaultStorages: ['memory'] });
storage.registerAdapter(new MemoryAdapter());
await storage.initialize();

await storage.set('draft', { title: 'First draft' }, { storage: 'memory' });
const draft = await storage.get<{ title: string }>('draft', {
  storage: 'memory',
});
```

Si registras otro adaptador después de la inicialización, llama a `await storage.refreshAdapters()` para conectarlo y actualizar la elección predeterminada.

## Contrato del adaptador {#adapter-contract}

`BaseAdapter` implementa el comportamiento común de `clear`, `has`, las consultas, la observación, el TTL y el ciclo de vida. Una subclase aporta `name`, `capabilities`, `isAvailable`, `initialize`, `get`, `set`, `remove` y `keys`. `get()` y `set()` intercambian un envoltorio `StorageValue<T>` completo, con marcas de tiempo y, si las hay, vencimiento, etiquetas y metadatos; un valor suelto no cumple el contrato.

El `StorageType` publicado es una unión fija de los nombres de adaptadores incluidos. Un nombre nuevo cualquiera, como `'redis'`, **no es seguro en tipos** con las definiciones públicas actuales de `StorageType` y `StorageOptions.storage`. No lo fuerces dentro de la unión con un cast ni lo presentes como admitido. Si necesitas un adaptador con un nombre nuevo, amplía primero el contrato de tipos y de ejecución del paquete; esta guía documenta el registro de los nombres que el paquete acepta hoy.

## Validación {#validation}

Registra el adaptador en una `Strata` nueva, ejecuta `set` → `get` → `remove` → `get` y luego comprueba `keys`, `clear`, el TTL y `close`. Haz las pruebas de disponibilidad y persistencia en la plataforma de destino. La [referencia de adaptadores](../../api/adapters/README.md) enumera los nombres incluidos.
