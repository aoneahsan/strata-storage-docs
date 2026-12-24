---
description: "Enfileire gravações no IndexedDB com o Strata Storage enquanto a rede está fora e reenvie com uma chave de idempotência: cada gravação vale uma só vez."
---

# Exemplos de suporte off-line

O Strata pode manter um rascunho local enquanto a rede não está disponível. Enviar esse rascunho a um servidor é um protocolo do seu app: o servidor deve aceitar uma chave de idempotência e retornar um status HTTP de sucesso antes que o cliente remova a gravação da fila.

## Uma fila de gravações limitada {#a-bounded-write-outbox}

Este exemplo de navegador mantém cada gravação da fila sob a própria chave do IndexedDB. Adicionar uma gravação durante um reenvio não sobrescreve a fila atual. Troque `/api/notes` pelo seu próprio endpoint e faça o servidor tratar valores repetidos de `Idempotency-Key` como a mesma operação.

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

Chame `replayNotes()` também ao iniciar o app e ao retomá-lo. O evento `online` só indica uma possível conexão; uma requisição ainda pode falhar. Um servidor que não elimina duplicatas de `Idempotency-Key` pode criar notas duplicadas depois de uma nova tentativa; não use este padrão sem esse contrato no servidor. Quando várias abas gravam, também é preciso coordenação se a mesma chave da fila puder ser reenviada em duas abas ao mesmo tempo.

## Cache de respostas em um service worker {#service-worker-response-cache}

Um service worker pode colocar respostas HTTP em cache com a Cache API do navegador. O adaptador Cache do Strata exige `window` e não roda em um service worker.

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

Escolha de propósito as rotas que vão para o cache. Uma resposta em cache pode estar desatualizada, e este exemplo não tem política de descarte. Para dados do Strata, use um adaptador adequado à página do navegador e teste o caminho de leitura depois de recarregar.
