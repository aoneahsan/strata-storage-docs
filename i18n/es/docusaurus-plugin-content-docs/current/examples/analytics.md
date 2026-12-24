---
title: "Poner en cola eventos de analítica con consentimiento"
topics: [examples, analytics]
description: "Guarda en Strata Storage una pequeña cola de eventos hasta que tu endpoint la acepte: registra un evento, reenvía la cola y consulta y borra los datos locales."
---

# Poner en cola eventos de analítica con consentimiento

Strata Storage es una capa local de clave y valor, no un proveedor de analítica. Puedes usarla para guardar una pequeña cola de salida hasta que tu propio endpoint acepte los eventos. Recopila solo después de que el usuario haya dado el consentimiento que tu producto exige, y no pongas valores sensibles en las propiedades de los eventos.

- [Registrar un evento](#record)
- [Reenviar la cola de salida](#replay)
- [Consultar y borrar los registros locales](#query)

<a id="record"></a>
## 📝 Registrar un evento {#record}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ namespace: 'analytics-example' });

type PageEvent = {
  id: string;
  name: 'page_view';
  path: string;
  occurredAt: number;
};

async function trackPageView(hasConsent: boolean): Promise<void> {
  if (!hasConsent) return;

  const event: PageEvent = {
    id: crypto.randomUUID(),
    name: 'page_view',
    path: window.location.pathname,
    occurredAt: Date.now(),
  };
  await storage.set(`event:${event.id}`, event, {
    storage: 'indexedDB',
    ttl: 7 * 24 * 60 * 60 * 1000,
  });
}
```

El evento guarda una ruta, no la URL completa con parámetros de consulta. El TTL de 7 días limita la cola local; un evento que vence antes de entregarse se pierde. Elige la retención según la política de privacidad de tu producto y lo que necesitas para operar.

<a id="replay"></a>
## 📤 Reenviar la cola de salida {#replay}

```typescript
async function sendPendingEvents(): Promise<void> {
  const keys = await storage.keys(/^event:/, { storage: 'indexedDB' });

  for (const key of keys) {
    const event = await storage.get<PageEvent>(key, { storage: 'indexedDB' });
    if (!event) continue;

    try {
      const response = await fetch('/api/analytics', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': event.id,
        },
        body: JSON.stringify(event),
      });
      if (response.ok) await storage.remove(key, { storage: 'indexedDB' });
    } catch {
      // Keep the event for a later attempt.
    }
  }
}
```

`/api/analytics` es tu propio endpoint. Debe validar el evento, exigir el consentimiento y eliminar duplicados por el ID de operación antes de aceptarlo. Un estado HTTP de error deja el evento en la cola. Calcula los totales y las gráficas en el servidor; un recorrido de los eventos locales en el cliente no puede representar a todos los usuarios.

<a id="query"></a>
## 🔎 Consultar y borrar los registros locales {#query}

```typescript
const docsViews = await storage.query<PageEvent>({
  name: 'page_view',
  path: '/docs',
}, { storage: 'indexedDB' });

// When consent is withdrawn, stop tracking and clear this local outbox.
await storage.clear({ storage: 'indexedDB', prefix: 'event:' });
```

`query()` encuentra por `name` y `path` porque ambos campos están en el valor guardado. El resultado son solo los registros locales de este navegador. Si tu app también envía eventos a otros proveedores, retirar el consentimiento debe cubrir también esas vías.
