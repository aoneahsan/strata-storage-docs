---
description: "Guarda valores estructurados más grandes en IndexedDB con el adaptador indexedDB de Strata Storage: preparación, operaciones de clave y valor, y sus límites."
---

# Adaptador IndexedDB

Guarda datos estructurados de clave y valor en la base de datos IndexedDB del navegador.

## Preparación {#setup}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  adapters: {
    indexedDB: { dbName: 'MyAppDB', version: 1 },
  },
});

await storage.set('draft:123', { title: 'First draft' }, {
  storage: 'indexedDB',
});
const draft = await storage.get<{ title: string }>('draft:123', {
  storage: 'indexedDB',
});
```

`StrataConfig.adapters.indexedDB` acepta `dbName` y `version`. El adaptador administra la organización de su almacén. No acepta un esquema de object store propio, un callback de actualización ni un callback `onBlocked`.

## Operaciones de clave y valor {#key-value-operations}

```typescript
await storage.set('draft:124', { title: 'Second draft' }, {
  storage: 'indexedDB',
  ttl: 86_400_000,
});

const draftKeys = await storage.keys(/^draft:/, {
  storage: 'indexedDB',
});

for (const key of draftKeys) {
  const value = await storage.get(key, { storage: 'indexedDB' });
  // Use the value in your application.
}
```

La instancia `Strata` no expone un método `transaction()`. Varias llamadas seguidas a `set()` no forman un grupo atómico. Para actualizar varios registros de forma atómica, usar índices propios o recibir eventos de actualización bloqueada, usa directamente la API IndexedDB del navegador.

El navegador controla las cuotas de IndexedDB y las decisiones de almacenamiento persistente. Las aplicaciones pueden consultar `navigator.storage.estimate()` y pedir persistencia con `navigator.storage.persist()` donde se admita.

## Ver también {#see-also}

- [Adaptadores de almacenamiento](../README.md)
- [Guía de consultas](../../../guides/features/queries.md)
- [Ejemplos con varios almacenes](../../../examples/multi-storage.md)
