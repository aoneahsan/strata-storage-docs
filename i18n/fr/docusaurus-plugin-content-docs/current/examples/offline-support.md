---
description: "Mettez les écritures en file dans IndexedDB avec Strata Storage sans réseau, puis renvoyez-les avec une clé d’idempotence pour une seule application."
---

# Exemples de prise en charge hors ligne

Strata peut garder un brouillon local quand le réseau est indisponible. Envoyer ce brouillon à un serveur est un protocole de l’application : le serveur doit accepter une clé d’idempotence et renvoyer un statut HTTP de succès avant que le client retire l’écriture de sa file.

## Une file d’écritures limitée {#a-bounded-write-outbox}

Cet exemple pour navigateur garde chaque écriture en attente sous sa propre clé IndexedDB. Ajouter une écriture pendant un renvoi n’écrase pas la file en cours. Remplacez `/api/notes` par votre propre point d’accès, et faites en sorte que le serveur traite les valeurs `Idempotency-Key` répétées comme la même opération.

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

Appelez `replayNotes()` au démarrage de l’application et aussi à la reprise. L’événement `online` ne signale qu’une connexion possible ; une requête peut toujours échouer. Un serveur qui n’élimine pas les doublons par `Idempotency-Key` peut créer des notes en double après un nouvel essai : n’utilisez donc pas ce modèle sans ce contrat côté serveur. Plusieurs onglets qui écrivent doivent aussi se coordonner si la même clé en file peut être renvoyée dans deux onglets à la fois.

## Cache de réponses d’un service worker {#service-worker-response-cache}

Un service worker peut mettre en cache des réponses HTTP avec l’API Cache du navigateur. L’adaptateur Cache de Strata demande `window` et ne fonctionne pas dans un service worker.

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

Choisissez avec soin les routes à mettre en cache. Une réponse en cache peut être périmée, et cet exemple n’a pas de politique d’éviction. Pour les données Strata, utilisez un adaptateur adapté à la page et testez la lecture après un rechargement.
