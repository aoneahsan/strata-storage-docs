---
title: "Hacer que venzan valores locales"
topics: [examples, ttl]
description: "Ejemplos de vencimiento en Strata Storage: TTL relativo y absoluto, vencimiento deslizante y cómo ver o cambiar el de una clave. No es una sesión de servidor."
---

# Hacer que venzan valores locales

Un TTL da a un valor guardado un momento de vencimiento. Strata devuelve `null` pasado ese momento y puede limpiar los registros vencidos de los adaptadores. El vencimiento es una regla de caché local, no una sesión del servidor ni un límite de autorización.

- [Vencimiento relativo y absoluto](#expiry)
- [Vencimiento deslizante](#sliding)
- [Ver y cambiar el vencimiento](#inspect)

<a id="expiry"></a>
## ⏱️ Vencimiento relativo y absoluto {#expiry}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
const options = { storage: 'memory' as const };

await storage.set('preview', { title: 'Working copy' }, {
  ...options,
  ttl: 5 * 60 * 1000,
});

await storage.set('event-data', { count: 3 }, {
  ...options,
  expireAt: Date.now() + 60 * 60 * 1000,
});

const preview = await storage.get<{ title: string }>('preview', options);
// After its expiry, preview is null.
```

`ttl` es una duración en milisegundos desde la escritura. `expireAt` es una `Date` futura o una marca de tiempo en milisegundos. Un `expireAt` pasado no crea un vencimiento futuro; usa una expresión relativa cuando el ejemplo deba seguir funcionando el año que viene.

<a id="sliding"></a>
## 🔄 Vencimiento deslizante {#sliding}

```typescript
const slidingStorage = defineStorage({
  defaultStorages: ['memory'],
  ttl: {
    defaultTTL: 30 * 60 * 1000,
    slidingTTL: true,
  },
});

await slidingStorage.set('draft', 'In progress', {
  storage: 'memory',
});
const draft = await slidingStorage.get<string>('draft', {
  storage: 'memory',
});
```

Con `slidingTTL` y un `defaultTTL` configurado, cada lectura correcta de un valor vigente renueva su vencimiento. Un indicador `sliding: true` en una escritura no aporta por sí solo la duración que una lectura posterior necesita para ampliarlo.

<a id="inspect"></a>
## 🔎 Ver y cambiar el vencimiento {#inspect}

```typescript
const remainingMs = await storage.getTTL('preview', options);
const soon = await storage.getExpiring(10 * 60 * 1000, options);
for (const item of soon) {
  const key = item.key;
  const expiresInMs = item.expiresIn;
  // Use key and expiresInMs in your UI.
}

await storage.extendTTL('preview', 5 * 60 * 1000, options);
await storage.persist('preview', options);
```

`getTTL()` devuelve `null` para una clave sin vencimiento o que no existe. `getExpiring()` devuelve `{ key, expiresIn }`, no `{ key, ttl }`. `extendTTL()` suma tiempo al vencimiento actual; `persist()` quita el vencimiento, pero un valor en memoria desaparece igual al recargar. Ejecuta `cleanupExpired(options)` cuando necesites quitar de inmediato los registros vencidos en lugar de esperar a una lectura o a la limpieza programada.

Consulta la [guía de TTL](../guides/features/ttl.md) para ver la configuración y el comportamiento de cada adaptador.
