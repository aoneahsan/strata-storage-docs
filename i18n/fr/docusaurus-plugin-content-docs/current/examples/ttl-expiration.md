---
title: "Faire expirer des valeurs locales"
topics: [examples, ttl]
description: "Des exemples d’expiration Strata Storage : TTL relatif et absolu, expiration glissante, lecture ou changement d’une échéance ; pas une session serveur."
---

# Faire expirer des valeurs locales

Un TTL donne une heure d’expiration à une valeur stockée. Strata renvoie `null` après cette heure et peut retirer des adaptateurs les enregistrements expirés. L’expiration est une règle de cache local, pas une session serveur ni une limite d’autorisation.

- [Expiration relative et absolue](#expiry)
- [Expiration glissante](#sliding)
- [Examiner et changer l’expiration](#inspect)

<a id="expiry"></a>
## ⏱️ Expiration relative et absolue {#expiry}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
const options = { storage: 'memory' as const };

await storage.set('preview', { title: 'Working copy' }, {
  ...options,
  ttl: 5 * 60 * 1000,
});

await storage.set('event-data', { count: 3 }, {
  ...options,
  expireAt: Date.now() + 60 * 60 * 1000,
});

const preview = await storage.get<{ title: string }>('preview', options);
// After its expiry, preview is null.
```

`ttl` est une durée en millisecondes à partir de l’écriture. `expireAt` est une `Date` future ou un horodatage en millisecondes depuis l’époque Unix. Un `expireAt` passé ne crée pas d’expiration future ; utilisez une expression relative quand l’exemple doit encore marcher l’an prochain.

<a id="sliding"></a>
## 🔄 Expiration glissante {#sliding}

```typescript
const slidingStorage = defineStorage({
  defaultStorages: ['memory'],
  ttl: {
    defaultTTL: 30 * 60 * 1000,
    slidingTTL: true,
  },
});

await slidingStorage.set('draft', 'In progress', {
  storage: 'memory',
});
const draft = await slidingStorage.get<string>('draft', {
  storage: 'memory',
});
```

Avec `slidingTTL` et un `defaultTTL` configuré, chaque lecture réussie d’une valeur non expirée renouvelle son expiration. Un drapeau `sliding: true` sur une seule écriture ne fournit pas à lui seul la durée dont une lecture ultérieure a besoin pour la prolonger.

<a id="inspect"></a>
## 🔎 Examiner et changer l’expiration {#inspect}

```typescript
const remainingMs = await storage.getTTL('preview', options);
const soon = await storage.getExpiring(10 * 60 * 1000, options);
for (const item of soon) {
  const key = item.key;
  const expiresInMs = item.expiresIn;
  // Use key and expiresInMs in your UI.
}

await storage.extendTTL('preview', 5 * 60 * 1000, options);
await storage.persist('preview', options);
```

`getTTL()` renvoie `null` pour une clé sans expiration ou absente. `getExpiring()` renvoie `{ key, expiresIn }`, pas `{ key, ttl }`. `extendTTL()` ajoute du temps à l’expiration actuelle ; `persist()` retire l’expiration, mais une valeur en mémoire disparaît quand même au rechargement. Lancez `cleanupExpired(options)` quand vous devez supprimer tout de suite les enregistrements expirés sans attendre une lecture ou un nettoyage planifié.

Voir le [guide du TTL](../guides/features/ttl.md) pour la configuration et le comportement des adaptateurs.
