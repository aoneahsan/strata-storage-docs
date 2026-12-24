---
description: "L’adaptateur memory de Strata Storage garde les valeurs dans un Map JavaScript vidé au rechargement. Pour les aperçus, les tests et le code serveur."
---

# Adaptateur Memory

L’adaptateur memory garde les valeurs dans un `Map` JavaScript. Elles disparaissent au rechargement de la page ou du processus. Utilisez-le pour des données que vous pouvez recréer, des aperçus de courte durée et des tests.

## L’utiliser {#use-it}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('draft', { title: 'First pass' }, { storage: 'memory' });
const draft = await storage.get<{ title: string }>('draft', {
  storage: 'memory',
});
```

`defineStorage()` enregistre memory avec les adaptateurs standard du navigateur. Une instance créée à la main avec `new Strata()` a besoin d’un `MemoryAdapter` enregistré avant de servir.

## Fixer une limite {#configure-a-limit}

```typescript
const limitedStorage = defineStorage({
  adapters: { memory: { maxSize: 50 * 1024 * 1024 } },
});
```

`maxSize` est une limite configurée en octets, pas une allocation par défaut ni une capacité mesurée. Une écriture qui la dépasse lève une erreur ; l’adaptateur n’évince pas les anciennes entrées. Sans limite configurée, la mémoire JavaScript disponible est la limite pratique.

## Expiration et requêtes {#expiry-and-queries}

```typescript
await storage.set('report:1', {
  tags: ['important'],
  score: 85,
}, {
  storage: 'memory',
  ttl: 300_000,
});

const matches = await storage.query<{ tags: string[]; score: number }>({
  tags: { $in: ['important'] },
  score: { $gte: 80 },
}, { storage: 'memory' });
```

`query()` compare la valeur décodée, pas les métadonnées internes de Strata. Les noms de champ d’une condition sont les champs de la valeur que vous avez stockée. Voir l’[API de requêtes](../../features/query.md) pour les opérateurs.

Pour supprimer seulement une famille de clés, utilisez un filtre `clear` pris en charge :

```typescript
await storage.clear({ storage: 'memory', prefix: 'report:' });
```

Les lectures et écritures en mémoire sont synchrones au niveau de l’adaptateur, et Strata expose aussi des méthodes asynchrones. La performance dépend de la taille des valeurs et de l’application autour ; mesurez votre charge réelle au lieu de supposer une latence fixe.

## Limites {#limits}

- Un rechargement ou un redémarrage vide l’adaptateur.
- Un autre onglet ou un autre processus a son propre `Map` en mémoire.
- L’adaptateur n’a ni API de transaction atomique ni éviction automatique.
- Utilisez un adaptateur persistant quand la valeur doit survivre à un rechargement.
