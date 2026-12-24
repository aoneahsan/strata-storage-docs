---
title: "Service de stockage Angular"
topics: [examples, angular]
description: "Placez une instance Strata Storage dans un service Angular qui garde de petits brouillons dans localStorage, avec les abonnements, les événements et limites."
---

# Service de stockage Angular

Un service Angular peut posséder une instance Strata et exposer les opérations dont vos composants ont besoin. Cet exemple garde de petits brouillons dans le `localStorage` du navigateur, dont l’adaptateur émet des événements de changement. Il ne met en place ni authentification ni base partagée sur un serveur.

- [Service de brouillons](#service)
- [Abonnements et limites](#subscriptions)

<a id="service"></a>
## 🧩 Service de brouillons {#service}

```typescript
import { Injectable } from '@angular/core';
import { defineStorage, type StorageChange } from 'strata-storage';

type Draft = {
  title: string;
  status: 'open' | 'closed';
};

@Injectable({ providedIn: 'root' })
export class DraftStorageService {
  private readonly storage = defineStorage({
    namespace: 'angular-drafts',
    defaultStorages: ['localStorage'],
  });

  async save(id: string, draft: Draft): Promise<void> {
    await this.storage.set(`draft:${id}`, draft, { storage: 'localStorage' });
  }

  async load(id: string): Promise<Draft | null> {
    return this.storage.get<Draft>(`draft:${id}`, { storage: 'localStorage' });
  }

  async remove(id: string): Promise<void> {
    await this.storage.remove(`draft:${id}`, { storage: 'localStorage' });
  }

  async listOpen(): Promise<Array<{ key: string; value: Draft }>> {
    return this.storage.query<Draft>({ status: 'open' }, {
      storage: 'localStorage',
    });
  }

  subscribe(onChange: (change: StorageChange) => void): () => void {
    return this.storage.subscribe(change => {
      if (change.key.startsWith('draft:')) onChange(change);
    }, { storage: 'localStorage' });
  }
}
```

Injectez `DraftStorageService` dans un composant, appelez ses méthodes asynchrones et affichez un état d’attente ou d’échec autour des écritures. `load()` renvoie `null` pour un brouillon absent. Le service n’utilise que des méthodes publiques ; il ne va jamais chercher un champ privé `.storage` dans une autre classe.

<a id="subscriptions"></a>
## 🔄 Abonnements et limites {#subscriptions}

`subscribe()` renvoie une fonction de désabonnement. Un composant qui enregistre une fonction de rappel doit l’appeler quand il est détruit. L’adaptateur `localStorage` émet les écritures locales et les événements storage venus des autres onglets. L’adaptateur `indexedDB` ne déclare pas l’observation des changements : ne déplacez donc pas cet abonnement vers IndexedDB en supposant qu’il se déclenchera.

`query()` parcourt des valeurs locales décodées. Réservez l’espace de noms aux brouillons, ou ajoutez un champ à la valeur pour distinguer les enregistrements. Pour de grands volumes, laissez votre serveur interroger et agréger les enregistrements.
