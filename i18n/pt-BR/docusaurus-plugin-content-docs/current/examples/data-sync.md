---
title: "Sincronizar uma fila local"
topics: [examples, sync]
description: "Enfileire gravações do navegador no Strata Storage e reenvie-as a um endpoint idempotente; veja o que cabe ao seu servidor: autenticação e conflitos."
---

# Sincronizar uma fila local

O Strata Storage pode guardar gravações pendentes. Ele não fornece um servidor, uma política de conflitos nem uma garantia de entrega. O seu servidor deve validar a requisição, autorizar o usuário e tratar um identificador de operação repetido como a mesma gravação.

- [Enfileirar e reenviar](#outbox)
- [Limites da recuperação](#boundaries)

<a id="outbox"></a>
## 🔄 Enfileirar e reenviar {#outbox}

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

`/api/drafts` representa o seu próprio endpoint autenticado. Ele deve eliminar duplicatas de `Idempotency-Key` e retornar 2xx só depois de aceitar a gravação; uma resposta 4xx/5xx deixa o registro local na fila. Chame `replayDrafts()` ao iniciar, ao retomar e em uma possível reconexão. Um evento `online` é um indício, não prova de que a requisição vai dar certo.

<a id="boundaries"></a>
## ⚠️ Limites da recuperação {#boundaries}

Cada operação tem a própria chave de armazenamento; assim, o reenvio não substitui uma fila inteira nem apaga gravações adicionadas durante o laço. Duas abas ainda podem reenviar a mesma chave, e uma falha pode acontecer depois do sucesso no servidor e antes da remoção local. A idempotência do servidor resolve os dois casos. Para edições simultâneas do mesmo rascunho, defina no servidor uma revisão e uma política de conflitos; este exemplo não os resolve.

`query()` compara campos do valor decodificado, não nomes de chaves físicas nem caminhos `value.*`. Use `keys(/^outbox:/, { storage: 'indexedDB' })` para encontrar a fila, e mantenha os tokens de conta na sessão do seu servidor, não neste armazenamento do cliente.
