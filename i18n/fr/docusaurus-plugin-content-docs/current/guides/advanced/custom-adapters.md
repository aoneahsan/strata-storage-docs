---
title: "Enregistrer un adaptateur personnalisé"
topics: [adapters, advanced]
description: "Écrivez un adaptateur Strata Storage personnalisé : enregistrez-le avant le premier appel, suivez le contrat StorageAdapter et vérifiez-le avant livraison."
---

# Guide des adaptateurs de stockage personnalisés

`Strata.registerAdapter()` accepte un objet qui suit le contrat `StorageAdapter`. Le constructeur de la classe n’enregistre **aucun** adaptateur : l’enregistrement manuel doit donc avoir lieu avant la première opération.

## Enregistrement manuel {#manual-registration}

```typescript
import { Strata, MemoryAdapter } from 'strata-storage';

const storage = new Strata({ defaultStorages: ['memory'] });
storage.registerAdapter(new MemoryAdapter());
await storage.initialize();

await storage.set('draft', { title: 'First draft' }, { storage: 'memory' });
const draft = await storage.get<{ title: string }>('draft', {
  storage: 'memory',
});
```

Si vous enregistrez un autre adaptateur après l’initialisation, appelez `await storage.refreshAdapters()` pour le rattacher et mettre à jour le choix par défaut.

## Le contrat d’un adaptateur {#adapter-contract}

`BaseAdapter` fournit le comportement commun de `clear`, `has`, des requêtes, de l’observation, du TTL et du cycle de vie. Une sous-classe fournit `name`, `capabilities`, `isAvailable`, `initialize`, `get`, `set`, `remove` et `keys`. `get()` et `set()` échangent une enveloppe `StorageValue<T>` complète, avec horodatages et, en option, expiration, étiquettes et métadonnées ; une valeur nue ne respecte pas le contrat.

Le `StorageType` publié est une union fixe des noms d’adaptateurs intégrés. Un nouveau nom arbitraire comme `'redis'` **n’est pas sûr du point de vue des types** avec les définitions publiques actuelles de `StorageType` et `StorageOptions.storage`. Ne le forcez pas dans l’union en le présentant comme pris en charge. S’il vous faut un nouvel adaptateur nommé, étendez d’abord les types et le contrat d’exécution du paquet ; ce guide décrit l’enregistrement pour les noms que le paquet accepte aujourd’hui.

## Validation {#validation}

Enregistrez l’adaptateur sur une instance `Strata` neuve, lancez `set` → `get` → `remove` → `get`, puis vérifiez `keys`, `clear`, le TTL et `close`. Vérifiez la disponibilité et la persistance sur la plateforme cible. La [référence des adaptateurs](../../api/adapters/README.md) liste les noms intégrés.
