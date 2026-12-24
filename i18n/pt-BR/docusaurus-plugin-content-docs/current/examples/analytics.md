---
title: "Enfileirar eventos de analytics com consentimento"
topics: [examples, analytics]
description: "Guarde uma pequena fila de eventos no Strata Storage até o seu endpoint aceitá-los: registre um evento, reenvie a fila, consulte e apague os registros locais."
---

# Enfileirar eventos de analytics com consentimento

O Strata Storage é uma camada local de chave e valor, não um provedor de analytics. Você pode usá-lo para guardar uma pequena fila de eventos até o seu próprio endpoint aceitá-los. Colete só depois que o usuário der o consentimento que o seu produto exige, e mantenha valores sensíveis fora das propriedades dos eventos.

- [Registrar um evento](#record)
- [Reenviar a fila](#replay)
- [Consultar e apagar os registros locais](#query)

<a id="record"></a>
## 📝 Registrar um evento {#record}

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

O evento guarda um caminho, não a URL completa com os parâmetros. O TTL de 7 dias limita a fila local; um evento que expira antes da entrega se perde. Escolha a retenção pela política de privacidade do seu produto e pelas necessidades de operação.

<a id="replay"></a>
## 📤 Reenviar a fila {#replay}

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

`/api/analytics` é o seu próprio endpoint. Ele deve validar o evento, exigir o consentimento e eliminar duplicatas pelo identificador da operação antes de aceitá-lo. Um status HTTP de falha deixa o evento na fila. Calcule contagens e gráficos no servidor; uma varredura dos eventos locais no cliente não representa todos os usuários.

<a id="query"></a>
## 🔎 Consultar e apagar os registros locais {#query}

```typescript
const docsViews = await storage.query<PageEvent>({
  name: 'page_view',
  path: '/docs',
}, { storage: 'indexedDB' });

// When consent is withdrawn, stop tracking and clear this local outbox.
await storage.clear({ storage: 'indexedDB', prefix: 'event:' });
```

`query()` compara `name` e `path` porque os dois campos estão no valor armazenado. O resultado traz só os registros locais deste navegador. Se o seu app também envia eventos a outros provedores, a retirada do consentimento deve cobrir esses caminhos também.
