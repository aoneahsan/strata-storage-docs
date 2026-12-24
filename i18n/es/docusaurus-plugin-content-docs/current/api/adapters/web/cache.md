---
description: "Guarda valores JSON en Cache Storage del navegador con el adaptador cache de Strata Storage: disponibilidad, nombres y en qué difiere de guardar peticiones."
---

# Adaptador Cache

Guarda los datos de clave y valor de Strata en la API Cache del navegador.

## Preparación {#setup}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  adapters: { cache: { cacheName: 'myapp-data-v1' } },
});

await storage.set('api:/items', { items: ['one', 'two'] }, {
  storage: 'cache',
  ttl: 300_000,
});

const cached = await storage.get<{ items: string[] }>('api:/items', {
  storage: 'cache',
});
```

El adaptador usa **claves de texto y valores serializables en JSON**. Serializa los datos dentro de respuestas de la API Cache; no guarda un `Request` ni un `Response` como el valor que recibes de `storage.get()`. Usa directamente la API Cache del navegador cuando necesites comparar peticiones HTTP o un objeto `Response`.

## Disponibilidad y comportamiento {#availability-and-behavior}

El adaptador actual necesita `window` y `window.caches`. Está disponible desde una página de un navegador compatible, no desde el ámbito global de un service worker. La disponibilidad de la API Cache y la cuota dependen del navegador y del origen. Los valores vencen con el TTL de Strata; un valor vencido no sirve como respuesta antigua de respaldo.

`StrataConfig.adapters.cache` acepta `cacheName`. Las `StorageOptions` de cada llamada no aceptan indicadores de comparación de la API Cache como `ignoreSearch`, `ignoreMethod` o `ignoreVary`.

```typescript
const keys = await storage.keys(/^api:/, { storage: 'cache' });
for (const key of keys) {
  await storage.remove(key, { storage: 'cache' });
}
```

## Ver también {#see-also}

- [Ejemplo de uso sin conexión](../../../examples/offline-support.md)
- [Guía del TTL](../../../guides/features/ttl.md)
