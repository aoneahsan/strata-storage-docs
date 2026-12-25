---
title: "Modèles de mise en cache"
topics: [cache, ttl, web]
description: "Mettez des valeurs en cache avec Strata Storage : lecture avec repli sur la source, fraîcheur par TTL, invalidation, adaptateur Cache API et limites."
---

# Modèles de mise en cache avec Strata Storage

Une entrée de cache doit avoir une clé, une limite de fraîcheur et un moyen de l’invalider quand la source change. Strata Storage fournit les opérations clé-valeur et le TTL ; c’est votre application qui décide quand une valeur en cache est sûre à utiliser.

## Le modèle cache-aside {#cache-aside-pattern}

```typescript
import { defineStorage } from 'strata-storage';

const cache = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

async function getCached<T>(
  key: string,
  fetchFresh: () => Promise<T>,
  ttl: number,
): Promise<T> {
  const cached = await cache.get<T>(key);
  if (cached !== null) return cached;

  const value = await fetchFresh();
  await cache.set(key, value, { ttl });
  return value;
}
```

`defineStorage()` enregistre les adaptateurs web. La première entrée disponible de `defaultStorages` devient le stockage par défaut. Une clé expirée se lit comme `null` ; la requête suivante appelle `fetchFresh`.

## Invalidation {#invalidation}

```typescript
await cache.remove('product:123');

const keys = await cache.keys(/^product:/);
for (const key of keys) {
  await cache.remove(key);
}
```

Si une même instance Strata a plusieurs adaptateurs enregistrés, passez `{ storage: 'indexedDB' }` à chaque appel quand vous devez viser exactement ce stockage. L’espace de noms et le préfixe physique d’une clé sont distincts d’un motif d’invalidation du cache.

## Adaptateur Cache API {#cache-api-adapter}

L’adaptateur `cache` de Strata utilise le stockage Cache du navigateur pour des **valeurs sérialisables en JSON, avec des clés en chaînes**. Il ne restitue pas d’objets natifs `Request` ou `Response`. Utilisez directement l’API Cache du navigateur pour associer requêtes et réponses HTTP, ou gardez le corps de la réponse comme valeur sérialisable dans Strata.

```typescript
await cache.set('api:/items', { items: ['one', 'two'] }, {
  storage: 'cache',
  ttl: 300_000,
});
```

L’adaptateur est disponible dans une page d’un navigateur pris en charge qui a `window.caches` ; l’implémentation actuelle ne fonctionne pas dans la portée globale d’un service worker.

## Limites de la plateforme {#platform-limits}

Le paquet est un stockage clé-valeur côté client. Il ne fournit ni cache serveur partagé ni stockage SQLite pour Node. Dans une application Capacitor, enregistrez les adaptateurs natifs avant de choisir `sqlite` ou `preferences` ; voir le [guide Capacitor](../platforms/capacitor.md).

## Voir aussi {#see-also}

- [Guide du TTL](../features/ttl.md)
- [Adaptateur cache](../../api/adapters/web/cache.md)
- [Mesurer le travail de stockage](../../examples/performance.md)
