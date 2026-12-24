---
title: "Serviço de armazenamento no Angular"
topics: [examples, angular]
description: "Coloque uma instância do Strata Storage em um serviço Angular que guarda rascunhos no localStorage, com assinaturas, eventos de mudança e seus limites."
---

# Serviço de armazenamento no Angular

Um serviço Angular pode ser dono de uma instância Strata e expor as operações de que os seus componentes precisam. Este exemplo guarda pequenos rascunhos no `localStorage` do navegador, cujo adaptador emite eventos de mudança. Ele não implementa autenticação nem um banco de dados compartilhado no servidor.

- [Serviço de rascunhos](#service)
- [Assinaturas e limites](#subscriptions)

<a id="service"></a>
## 🧩 Serviço de rascunhos {#service}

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

Injete `DraftStorageService` em um componente, chame os métodos assíncronos e mostre um estado de espera ou de falha em torno das gravações. `load()` retorna `null` para um rascunho ausente. O serviço usa só métodos públicos; nunca acessa um campo privado `.storage` de outra classe.

<a id="subscriptions"></a>
## 🔄 Assinaturas e limites {#subscriptions}

`subscribe()` retorna uma função de cancelamento. Um componente que registra um callback deve chamá-la quando for destruído. O adaptador `localStorage` emite as gravações locais e os eventos storage de outras abas. O adaptador `indexedDB` não oferece observação de mudanças; não passe esta assinatura para o IndexedDB supondo que ela vai disparar.

`query()` varre os valores locais decodificados. Reserve o namespace para os rascunhos ou acrescente um campo ao valor para distinguir os registros. Para volumes grandes, deixe o servidor consultar e agregar.
