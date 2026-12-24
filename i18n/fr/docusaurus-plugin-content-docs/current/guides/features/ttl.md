---
title: "Guide de la durée de vie (TTL)"
topics: [ttl, expiry]
description: "Faites expirer des clés Strata Storage par TTL relatif, date absolue ou expiration glissante, lisez ou changez une échéance et réglez le nettoyage."
---

# Guide de la durée de vie (TTL)

`ttl` est une durée en millisecondes. `expireAt` est une `Date` ou un horodatage absolu en millisecondes depuis l’époque Unix. La lecture d’une clé expirée renvoie `null`.

## Démarrage rapide {#quick-start}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  ttl: { autoCleanup: true, cleanupInterval: 60_000 },
});

await storage.set('draft', { title: 'First draft' }, {
  ttl: 3_600_000,
});
const draft = await storage.get<{ title: string }>('draft');
```

`defineStorage()` enregistre les adaptateurs web et s’initialise à la première utilisation. Appelez `registerCapacitorAdapters(storage)` avant de choisir un adaptateur natif dans une application Capacitor.

## Options d’expiration {#expiration-options}

```typescript
await storage.set('short_cache', data, { ttl: 300_000 });
await storage.set('daily_cache', data, {
  expireAt: new Date('2027-01-01T00:00:00Z'),
});
await storage.set('active_session', data, {
  ttl: 1_800_000,
  sliding: true,
});
```

`sliding: true` prolonge l’expiration d’un élément à chaque accès. `expireAfter` est un alias de l’`expireAt` **absolu**, gardé pour la compatibilité ; pour une durée à partir de maintenant, utilisez `ttl`.

## Examiner et changer l’expiration {#inspect-and-change-expiry}

```typescript
const remainingMs = await storage.getTTL('short_cache');
await storage.extendTTL('short_cache', 60_000);
const expiring = await storage.getExpiring(300_000);
await storage.persist('short_cache');
const removed = await storage.cleanupExpired();
```

`getTTL()` renvoie `null` pour une clé sans expiration. `extendTTL()` demande une clé existante. `persist()` retire son expiration. `getExpiring()` renvoie les clés et leur `expiresIn` dans la fenêtre demandée. `cleanupExpired()` renvoie le nombre d’éléments supprimés. Il n’y a pas de méthode `setTTL()` sur l’instance publique `Strata` ; réécrivez la valeur avec un nouveau `ttl` ou `expireAt` quand c’est ce qu’il vous faut.

## Configuration du nettoyage {#cleanup-configuration}

`StrataConfig.ttl` accepte `defaultTTL`, `cleanupInterval`, `autoCleanup`, `batchSize`, `slidingTTL` et `onExpire`. L’intervalle de nettoyage par défaut est de 60 secondes ; `autoCleanup: false` désactive le balayage périodique. Une valeur peut toujours être considérée comme expirée à la lecture.

## Voir aussi {#see-also}

- [Référence de l’API TTL](../../api/features/ttl.md)
- [Modèles de mise en cache](../patterns/caching.md)
