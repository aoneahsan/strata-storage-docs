---
title: "Guía de tiempo de vida"
topics: [ttl, expiry]
description: "Haz que venzan claves de Strata Storage con un TTL relativo, una fecha absoluta o un vencimiento deslizante, cambia el vencimiento y ajusta la limpieza."
---

# Guía de tiempo de vida (TTL)

`ttl` es una duración en milisegundos. `expireAt` es una `Date` o una marca de tiempo absoluta en milisegundos. Leer una clave vencida devuelve `null`.

## Inicio rápido {#quick-start}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  ttl: { autoCleanup: true, cleanupInterval: 60_000 },
});

await storage.set('draft', { title: 'First draft' }, {
  ttl: 3_600_000,
});
const draft = await storage.get<{ title: string }>('draft');
```

`defineStorage()` registra los adaptadores web y se inicializa en el primer uso. Llama a `registerCapacitorAdapters(storage)` antes de elegir un adaptador nativo en una app de Capacitor.

## Opciones de vencimiento {#expiration-options}

```typescript
await storage.set('short_cache', data, { ttl: 300_000 });
await storage.set('daily_cache', data, {
  expireAt: new Date('2027-01-01T00:00:00Z'),
});
await storage.set('active_session', data, {
  ttl: 1_800_000,
  sliding: true,
});
```

`sliding: true` alarga el vencimiento de un elemento con cada acceso. `expireAfter` es un alias de `expireAt` **absoluto** que se conserva por compatibilidad; para una duración desde ahora, usa `ttl`.

## Consultar y cambiar el vencimiento {#inspect-and-change-expiry}

```typescript
const remainingMs = await storage.getTTL('short_cache');
await storage.extendTTL('short_cache', 60_000);
const expiring = await storage.getExpiring(300_000);
await storage.persist('short_cache');
const removed = await storage.cleanupExpired();
```

`getTTL()` devuelve `null` para una clave sin vencimiento. `extendTTL()` necesita una clave que exista. `persist()` quita su vencimiento. `getExpiring()` devuelve las claves y los valores `expiresIn` dentro del plazo pedido. `cleanupExpired()` devuelve cuántos quitó. No hay un método `setTTL()` en la instancia pública `Strata`; vuelve a escribir el valor con un `ttl` o `expireAt` nuevo cuando sea eso lo que necesitas.

## Configuración de la limpieza {#cleanup-configuration}

`StrataConfig.ttl` acepta `defaultTTL`, `cleanupInterval`, `autoCleanup`, `batchSize`, `slidingTTL` y `onExpire`. El intervalo de limpieza predeterminado es de 60 segundos; `autoCleanup: false` desactiva el barrido periódico. Un valor se sigue tratando como vencido al leerlo.

## Ver también {#see-also}

- [Referencia de la API de TTL](../../api/features/ttl.md)
- [Patrones de caché](../patterns/caching.md)
