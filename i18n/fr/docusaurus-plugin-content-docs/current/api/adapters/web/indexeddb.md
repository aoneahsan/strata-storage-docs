---
description: "Stockez de plus grosses valeurs structurées dans IndexedDB avec l’adaptateur indexedDB de Strata Storage : mise en place, opérations clé-valeur et limites."
---

# Adaptateur IndexedDB

Stockez des données clé-valeur structurées dans la base IndexedDB du navigateur.

## Mise en place {#setup}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  adapters: {
    indexedDB: { dbName: 'MyAppDB', version: 1 },
  },
});

await storage.set('draft:123', { title: 'First draft' }, {
  storage: 'indexedDB',
});
const draft = await storage.get<{ title: string }>('draft:123', {
  storage: 'indexedDB',
});
```

`StrataConfig.adapters.indexedDB` accepte `dbName` et `version`. L’organisation du stockage est gérée par l’adaptateur. Il n’accepte ni schéma d’object store personnalisé, ni fonction de mise à niveau, ni fonction `onBlocked`.

## Opérations clé-valeur {#key-value-operations}

```typescript
await storage.set('draft:124', { title: 'Second draft' }, {
  storage: 'indexedDB',
  ttl: 86_400_000,
});

const draftKeys = await storage.keys(/^draft:/, {
  storage: 'indexedDB',
});

for (const key of draftKeys) {
  const value = await storage.get(key, { storage: 'indexedDB' });
  // Use the value in your application.
}
```

L’instance `Strata` n’expose pas de méthode `transaction()`. Des appels `set()` successifs ne forment pas un groupe atomique. Pour des mises à jour atomiques de plusieurs enregistrements, des index personnalisés ou les événements de mise à niveau bloquée, utilisez directement l’API IndexedDB du navigateur.

Les quotas d’IndexedDB et la décision de stockage persistant appartiennent au navigateur. Une application peut consulter `navigator.storage.estimate()` et demander la persistance avec `navigator.storage.persist()` là où c’est pris en charge.

## Voir aussi {#see-also}

- [Adaptateurs de stockage](../README.md)
- [Guide des requêtes](../../../guides/features/queries.md)
- [Exemples avec plusieurs stockages](../../../examples/multi-storage.md)
