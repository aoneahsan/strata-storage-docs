---
title: "Sincronizar una cola de salida local"
topics: [examples, sync]
description: "Pon en cola escrituras del navegador con Strata Storage y reenvíalas a un endpoint idempotente; qué debe resolver tu backend: autorización y conflictos."
---

# Sincronizar una cola de salida local

Strata Storage puede guardar escrituras pendientes. No pone un servidor, una política de conflictos ni una garantía de entrega. Tu backend debe validar la petición, autorizar al usuario y tratar un ID de operación repetido como la misma escritura.

- [Poner en cola y reenviar](#outbox)
- [Límites de la recuperación](#boundaries)

<a id="outbox"></a>
## 🔄 Poner en cola y reenviar {#outbox}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ namespace: 'draft-sync' });

type PendingDraft = {
  id: string;
  draftId: string;
  title: string;
};

async function queueDraft(draftId: string, title: string): Promise<string> {
  const id = crypto.randomUUID();
  const pending: PendingDraft = { id, draftId, title };
  await storage.set(`outbox:${id}`, pending, { storage: 'indexedDB' });
  return id;
}

async function replayDrafts(): Promise<void> {
  const keys = await storage.keys(/^outbox:/, { storage: 'indexedDB' });

  for (const key of keys) {
    const pending = await storage.get<PendingDraft>(key, {
      storage: 'indexedDB',
    });
    if (!pending) continue;

    try {
      const response = await fetch('/api/drafts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': pending.id,
        },
        body: JSON.stringify({
          draftId: pending.draftId,
          title: pending.title,
        }),
      });
      if (!response.ok) continue;
      await storage.remove(key, { storage: 'indexedDB' });
    } catch {
      // Keep this write for the next retry.
    }
  }
}
```

`/api/drafts` representa tu propio endpoint autenticado. Debe eliminar duplicados por `Idempotency-Key` y devolver 2xx solo después de aceptar la escritura; una respuesta 4xx/5xx deja el registro local en la cola. Llama a `replayDrafts()` al arrancar, al volver a la app y cuando parezca que hay conexión de nuevo. Un evento `online` es un indicio, no una prueba de que la petición saldrá bien.

<a id="boundaries"></a>
## ⚠️ Límites de la recuperación {#boundaries}

Cada operación tiene su propia clave, así que reenviar no reemplaza una cola entera ni borra escrituras agregadas durante el bucle. Aun así, dos pestañas pueden reenviar la misma clave, y la app puede cerrarse después de que el servidor acepte y antes del borrado local. La idempotencia del servidor cubre ambos casos. Para ediciones simultáneas del mismo borrador, define en el servidor una revisión y una política de conflictos; este ejemplo no los resuelve.

`query()` compara campos del valor decodificado, no nombres de claves físicas ni rutas `value.*`. Usa `keys(/^outbox:/, { storage: 'indexedDB' })` para encontrar la cola de salida, y deja los tokens de la cuenta en la sesión que controla tu servidor, no en este almacén del cliente.
