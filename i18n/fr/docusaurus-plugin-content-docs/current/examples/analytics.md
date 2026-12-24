---
title: "Mettre en file des événements d’analyse consentis"
topics: [examples, analytics]
description: "Gardez une petite file d’événements d’analyse dans Strata Storage jusqu’à leur acceptation : enregistrer, renvoyer, puis interroger et effacer en local."
---

# Mettre en file des événements d’analyse consentis

Strata Storage est une couche clé/valeur locale, pas un fournisseur d’analyse. Vous pouvez y garder une petite file d’événements en attente, jusqu’à ce que votre propre point d’accès les accepte. Ne collectez qu’après avoir obtenu le consentement que votre produit exige, et gardez les valeurs sensibles hors des propriétés des événements.

- [Enregistrer un événement](#record)
- [Renvoyer la file](#replay)
- [Interroger et effacer les données locales](#query)

<a id="record"></a>
## 📝 Enregistrer un événement {#record}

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

L’événement stocke un chemin, pas l’URL complète avec ses paramètres. Le TTL de 7 jours limite la file locale ; un événement qui expire avant l’envoi est perdu. Choisissez la durée selon la politique de confidentialité et les besoins de votre produit.

<a id="replay"></a>
## 📤 Renvoyer la file {#replay}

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

`/api/analytics` est votre propre point d’accès. Il doit valider l’événement, faire respecter le consentement et éliminer les doublons par l’identifiant d’opération avant de l’accepter. Un statut HTTP d’échec laisse l’événement dans la file. Calculez les totaux et les graphiques sur le serveur ; un parcours des événements locaux côté client ne peut pas représenter tous les utilisateurs.

<a id="query"></a>
## 🔎 Interroger et effacer les données locales {#query}

```typescript
const docsViews = await storage.query<PageEvent>({
  name: 'page_view',
  path: '/docs',
}, { storage: 'indexedDB' });

// When consent is withdrawn, stop tracking and clear this local outbox.
await storage.clear({ storage: 'indexedDB', prefix: 'event:' });
```

`query()` compare `name` et `path` parce que ces deux champs sont dans la valeur stockée. Le résultat ne contient que les données locales de ce navigateur. Si votre application envoie aussi des événements à d’autres fournisseurs, le retrait du consentement doit couvrir ces envois également.
