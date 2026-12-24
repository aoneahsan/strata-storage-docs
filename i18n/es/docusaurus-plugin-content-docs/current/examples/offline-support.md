---
description: "Pon escrituras en cola en IndexedDB con Strata Storage sin conexión y reenvíalas con una clave de idempotencia para que el servidor aplique cada una una vez."
---

# Ejemplos de funcionamiento sin conexión

Strata puede conservar un borrador local mientras la red no está disponible. Enviar ese borrador a un servidor es un protocolo de la aplicación: el servidor debe aceptar una clave de idempotencia y devolver un estado HTTP correcto antes de que el cliente quite la escritura en cola.

## Una cola de salida acotada {#a-bounded-write-outbox}

Este ejemplo para el navegador guarda cada escritura en cola bajo su propia clave de IndexedDB. Agregar una escritura nueva durante un reenvío no sobrescribe la cola actual. Reemplaza `/api/notes` por tu propio endpoint y haz que el servidor trate los valores repetidos de `Idempotency-Key` como la misma operación.

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();

type PendingNote = {
  id: string;
  title: string;
};

async function queueNote(title: string): Promise<string> {
  const id = crypto.randomUUID();
  await storage.set(`outbox:${id}`, { id, title } satisfies PendingNote, {
    storage: 'indexedDB',
  });
  return id;
}

async function replayNotes(): Promise<void> {
  const keys = await storage.keys(/^outbox:/, { storage: 'indexedDB' });

  for (const key of keys) {
    const note = await storage.get<PendingNote>(key, { storage: 'indexedDB' });
    if (!note) continue;

    try {
      const response = await fetch('/api/notes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': note.id,
        },
        body: JSON.stringify({ title: note.title }),
      });
      if (!response.ok) continue;
      await storage.remove(key, { storage: 'indexedDB' });
    } catch {
      // Keep the write for a later retry after a network error.
    }
  }
}

window.addEventListener('online', () => { void replayNotes(); });
```

Llama a `replayNotes()` también al arrancar la app y al volver a ella. El evento `online` solo señala una posible conexión; una petición puede fallar igual. Un servidor que no elimina duplicados por `Idempotency-Key` puede crear notas duplicadas tras un reintento, así que no uses este patrón sin ese acuerdo con el servidor. Si varias pestañas escriben, también hace falta coordinarlas cuando la misma clave en cola puede reenviarse en dos pestañas a la vez.

## Caché de respuestas en un service worker {#service-worker-response-cache}

Un service worker puede guardar respuestas HTTP con la API Cache del navegador. El adaptador Cache de Strata necesita `window` y no funciona en un service worker.

```javascript
// In a service worker, for same-origin GET requests you choose to cache.
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' ||
      new URL(event.request.url).origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open('app-responses-v1');
    const cached = await cache.match(event.request);
    if (cached) return cached;

    const response = await fetch(event.request);
    if (response.ok) await cache.put(event.request, response.clone());
    return response;
  })());
});
```

Elige a conciencia las rutas que se guardan en caché. Una respuesta en caché puede estar desactualizada, y este ejemplo no tiene una política para descartar entradas. Para los datos de Strata, usa un adaptador adecuado para la página del navegador y prueba la lectura después de recargar.
