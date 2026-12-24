---
title: "Servicio de almacenamiento en Angular"
topics: [examples, angular]
description: "Envuelve una instancia de Strata Storage en un servicio de Angular que guarda borradores pequeños en localStorage, con suscripciones, eventos y sus límites."
---

# Servicio de almacenamiento en Angular

Un servicio de Angular puede tener una instancia de Strata y ofrecer las operaciones que necesitan tus componentes. Este ejemplo guarda borradores pequeños en el `localStorage` del navegador, cuyo adaptador emite eventos de cambio. No implementa autenticación ni una base de datos compartida en el servidor.

- [Servicio de borradores](#service)
- [Suscripciones y límites](#subscriptions)

<a id="service"></a>
## 🧩 Servicio de borradores {#service}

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

Inyecta `DraftStorageService` en un componente, llama a sus métodos asíncronos y muestra un estado de espera o de fallo alrededor de las escrituras. `load()` devuelve `null` si no hay borrador. El servicio usa solo métodos públicos; nunca entra en un campo privado `.storage` de otra clase.

<a id="subscriptions"></a>
## 🔄 Suscripciones y límites {#subscriptions}

`subscribe()` devuelve una función para cancelar la suscripción. Un componente que registra un callback debe llamarla cuando se destruye. El adaptador `localStorage` emite las escrituras locales y los eventos de almacenamiento del navegador que llegan de otras pestañas. El adaptador `indexedDB` no anuncia que pueda observar cambios, así que no muevas esta suscripción a IndexedDB dando por hecho que se disparará.

`query()` recorre los valores locales decodificados. Dedica el espacio de nombres solo a borradores, o agrega un campo al valor para distinguir los registros. Con conjuntos de datos grandes, deja que tu servidor consulte y agregue los registros.
