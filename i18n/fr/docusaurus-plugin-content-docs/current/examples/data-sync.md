---
title: "Synchroniser une file locale"
topics: [examples, sync]
description: "Mettez en file les écritures du navigateur avec Strata Storage et renvoyez-les à un serveur idempotent, avec ce qui revient au backend : accès et conflits."
---

# Synchroniser une file d’envoi locale

Strata Storage peut garder des écritures en attente. Il ne fournit ni serveur, ni politique de conflits, ni garantie de livraison. Votre backend doit valider la requête, autoriser l’utilisateur et traiter un identifiant d’opération répété comme la même écriture.

- [Mettre en file et renvoyer](#outbox)
- [Les limites de la récupération](#boundaries)

<a id="outbox"></a>
## 🔄 Mettre en file et renvoyer {#outbox}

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

`/api/drafts` représente votre propre point d’accès authentifié. Il doit éliminer les doublons par `Idempotency-Key` et ne renvoyer 2xx qu’après avoir accepté l’écriture ; une réponse 4xx/5xx laisse l’enregistrement local dans la file. Appelez `replayDrafts()` au démarrage, à la reprise et lors d’une reconnexion possible. Un événement `online` est un indice, pas la preuve que la requête réussira.

<a id="boundaries"></a>
## ⚠️ Les limites de la récupération {#boundaries}

Chaque opération a sa propre clé de stockage : le renvoi ne remplace donc pas toute une file et n’efface pas les écritures ajoutées pendant la boucle. Deux onglets peuvent toujours renvoyer la même clé, et une panne peut survenir après le succès du serveur mais avant la suppression locale. L’idempotence du serveur couvre les deux cas. Pour des modifications simultanées du même brouillon, définissez une révision et une politique de conflits sur le serveur ; cet exemple ne les résout pas.

`query()` compare les champs de la valeur décodée, pas les noms de clés physiques ni les chemins `value.*`. Utilisez `keys(/^outbox:/, { storage: 'indexedDB' })` pour retrouver la file, et gardez les jetons de compte dans votre session côté serveur plutôt que dans ce stockage client.
