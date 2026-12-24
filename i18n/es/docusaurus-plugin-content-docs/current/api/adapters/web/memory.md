---
description: "El adaptador memory de Strata Storage guarda valores en un Map de JavaScript que se vacía al recargar. Úsalo en vistas previas, pruebas y servidor."
---

# Adaptador Memory

El adaptador memory guarda los valores en un `Map` de JavaScript. Desaparecen cuando se recarga la página o el proceso. Úsalo para datos que puedes regenerar, vistas previas breves y pruebas.

## Cómo usarlo {#use-it}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('draft', { title: 'First pass' }, { storage: 'memory' });
const draft = await storage.get<{ title: string }>('draft', {
  storage: 'memory',
});
```

`defineStorage()` registra memory junto con los adaptadores estándar del navegador. Una instancia manual `new Strata()` necesita un `MemoryAdapter` registrado antes de usarse.

## Configurar un límite {#configure-a-limit}

```typescript
const limitedStorage = defineStorage({
  adapters: { memory: { maxSize: 50 * 1024 * 1024 } },
});
```

`maxSize` es un límite en bytes que tú configuras, no una reserva predeterminada ni una capacidad medida. Una escritura que lo supera lanza un error; el adaptador no expulsa entradas antiguas. Sin un límite configurado, el tope práctico es la memoria heap de JavaScript disponible.

## Vencimiento y consultas {#expiry-and-queries}

```typescript
await storage.set('report:1', {
  tags: ['important'],
  score: 85,
}, {
  storage: 'memory',
  ttl: 300_000,
});

const matches = await storage.query<{ tags: string[]; score: number }>({
  tags: { $in: ['important'] },
  score: { $gte: 80 },
}, { storage: 'memory' });
```

`query()` compara el valor decodificado, no los metadatos internos de Strata. Los nombres de campo de la condición son los campos del valor que guardaste. Consulta la [API de consultas](../../features/query.md) para ver los operadores.

Para eliminar solo una familia de claves, usa un filtro admitido por `clear`:

```typescript
await storage.clear({ storage: 'memory', prefix: 'report:' });
```

En el nivel del adaptador, memory lee y escribe de forma síncrona, y Strata también ofrece los métodos asíncronos. El rendimiento depende del tamaño del valor y de la aplicación que lo rodea; mide tu carga real en lugar de suponer una latencia fija.

## Límites {#limits}

- Recargar o reiniciar vacía el adaptador.
- Otra pestaña u otro proceso tiene su propio mapa en memoria.
- El adaptador no tiene una API de transacciones atómicas ni una política automática de expulsión.
- Usa un adaptador persistente cuando el valor deba sobrevivir a una recarga.
