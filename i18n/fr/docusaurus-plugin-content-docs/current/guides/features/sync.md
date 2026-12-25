---
title: "Synchronisation entre onglets"
topics: [sync, web]
description: "Avertissez les autres onglets d’un changement de valeur Strata Storage : BroadcastChannel d’abord, l’événement storage en repli, configuration et limites."
---

# Guide de la synchronisation entre onglets

Strata Storage peut avertir un autre onglet du navigateur quand une valeur change. `BroadcastChannel` est la voie principale. L’événement `storage` du navigateur sert de repli pour `localStorage` ; `sessionStorage` ne passe pas d’un onglet à l’autre par cet événement.

## Démarrage rapide {#quick-start}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['localStorage', 'memory'],
  sync: { enabled: true, storages: ['localStorage'] },
});

const unsubscribe = storage.subscribe((change) => {
  if (change.source === 'remote' && change.key === 'draft') {
    // Reload this key into your own UI state.
  }
});

await storage.set('draft', { title: 'First draft' }, {
  storage: 'localStorage',
});

// When the screen or app shell is removed:
unsubscribe();
```

L’onglet qui reçoit une notification distante doit relire la clé. Une notification n’est pas une fusion atomique de deux écritures simultanées.

## Configuration {#configuration}

```typescript
const storage = defineStorage({
  sync: {
    enabled: true,
    storages: ['localStorage', 'indexedDB'],
    conflictResolution: 'latest',
  },
});
```

`sync` accepte `enabled`, `storages` et `conflictResolution` (`'latest'`, `'merge'` ou une fonction de rappel). Il n’y a pas d’option `syncEnabled` par appel ni de hook `onLog` au premier niveau. Si une clé doit rester locale, mettez-la dans un type de stockage hors de la liste synchronisée ou utilisez une instance à part.

## Limites {#limits}

- `sessionStorage` est propre à l’onglet ; ne l’utilisez pas comme repli entre onglets.
- Un événement storage sur `localStorage` est déclenché par les écritures d’un autre onglet, pas de l’onglet actuel.
- Le comportement du stockage natif sur iOS et Android demande une vérification sur appareil ; ce guide pour navigateur ne prouve pas de synchronisation entre appareils.

## Voir aussi {#see-also}

- [Référence de l’API de synchronisation](../../api/features/sync.md)
- [Guide de la plateforme web](../platforms/web.md)
- [Panier d’achat local](../../examples/shopping-cart.md)
- [Exemples de hooks React](../../examples/react-hooks.md)
