---
title: "Patrones de caché"
topics: [cache, ttl, web]
description: "Guarda valores en caché con Strata Storage: lecturas cache-aside, vigencia con TTL, invalidación, el adaptador de la API Cache y los límites de plataforma."
---

# Patrones de caché con Strata Storage

Una entrada de caché debe tener una clave, un límite de vigencia y una forma de invalidarla cuando cambia el origen. Strata Storage aporta las operaciones de clave y valor y el TTL; tu aplicación decide cuándo es seguro usar un valor en caché.

## Patrón cache-aside {#cache-aside-pattern}

```typescript
import { defineStorage } from 'strata-storage';

const cache = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

async function getCached<T>(
  key: string,
  fetchFresh: () => Promise<T>,
  ttl: number,
): Promise<T> {
  const cached = await cache.get<T>(key);
  if (cached !== null) return cached;

  const value = await fetchFresh();
  await cache.set(key, value, { ttl });
  return value;
}
```

`defineStorage()` registra los adaptadores web. La primera entrada disponible de `defaultStorages` pasa a ser la predeterminada. Una clave vencida se lee como `null`; la siguiente petición llama a `fetchFresh`.

## Invalidación {#invalidation}

```typescript
await cache.remove('product:123');

const keys = await cache.keys(/^product:/);
for (const key of keys) {
  await cache.remove(key);
}
```

Si una sola instancia de Strata tiene varios adaptadores registrados, pasa `{ storage: 'indexedDB' }` en cada llamada cuando necesites apuntar exactamente a ese almacén. El espacio de nombres y el prefijo físico de una clave son algo aparte de un patrón de invalidación de caché.

## Adaptador de la API Cache {#cache-api-adapter}

El adaptador `cache` de Strata usa Cache storage del navegador para **valores serializables en JSON con claves de texto**. No guarda ni devuelve objetos nativos `Request` o `Response`. Usa directamente la API Cache del navegador para emparejar peticiones y respuestas HTTP, o guarda el cuerpo de la respuesta como un valor serializable en Strata.

```typescript
await cache.set('api:/items', { items: ['one', 'two'] }, {
  storage: 'cache',
  ttl: 300_000,
});
```

El adaptador está disponible en una página de un navegador compatible con `window.caches`; la implementación actual no funciona en el ámbito global de un service worker.

## Límites de plataforma {#platform-limits}

El paquete es almacenamiento de clave y valor en el cliente. No ofrece una caché compartida en el servidor ni un almacén SQLite para Node. En una app de Capacitor, registra los adaptadores nativos antes de elegir `sqlite` o `preferences`; consulta la [guía de Capacitor](../platforms/capacitor.md).

## Ver también {#see-also}

- [Guía de TTL](../features/ttl.md)
- [Adaptador Cache](../../api/adapters/web/cache.md)
- [Medir el trabajo de almacenamiento](../../examples/performance.md)
