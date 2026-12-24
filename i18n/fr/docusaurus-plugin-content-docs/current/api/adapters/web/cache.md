---
description: "Gardez des valeurs JSON dans le Cache Storage du navigateur avec l’adaptateur cache de Strata Storage : mise en place, disponibilité et noms de cache."
---

# Adaptateur Cache

Stockez des données clé-valeur de Strata dans l’API Cache du navigateur.

## Mise en place {#setup}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  adapters: { cache: { cacheName: 'myapp-data-v1' } },
});

await storage.set('api:/items', { items: ['one', 'two'] }, {
  storage: 'cache',
  ttl: 300_000,
});

const cached = await storage.get<{ items: string[] }>('api:/items', {
  storage: 'cache',
});
```

L’adaptateur utilise des **clés de type chaîne et des valeurs sérialisables en JSON**. Il sérialise les données dans des réponses de l’API Cache ; il ne stocke pas un `Request` ou un `Response` comme valeur renvoyée par `storage.get()`. Utilisez directement l’API Cache du navigateur s’il vous faut une correspondance de requêtes HTTP ou un objet `Response`.

## Disponibilité et comportement {#availability-and-behavior}

L’adaptateur actuel demande `window` et `window.caches`. Il est disponible depuis une page d’un navigateur pris en charge, pas depuis la portée globale d’un service worker. La disponibilité de l’API Cache et le quota de stockage dépendent du navigateur et de l’origine. Les valeurs expirent par la gestion du TTL de Strata ; une valeur expirée ne sert pas de réponse de secours périmée.

`StrataConfig.adapters.cache` accepte `cacheName`. Les `StorageOptions` d’un appel n’acceptent pas les options de correspondance de l’API Cache comme `ignoreSearch`, `ignoreMethod` ou `ignoreVary`.

```typescript
const keys = await storage.keys(/^api:/, { storage: 'cache' });
for (const key of keys) {
  await storage.remove(key, { storage: 'cache' });
}
```

## Voir aussi {#see-also}

- [Exemple de prise en charge hors ligne](../../../examples/offline-support.md)
- [Guide du TTL](../../../guides/features/ttl.md)
