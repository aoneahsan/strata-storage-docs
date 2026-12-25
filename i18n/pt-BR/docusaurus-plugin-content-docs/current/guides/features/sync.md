---
title: "Sincronização entre abas"
topics: [sync, web]
description: "Avise outras abas quando um valor do Strata Storage muda: BroadcastChannel primeiro, o evento storage como alternativa do localStorage, ajustes e limites."
---

# Guia de sincronização entre abas

O Strata Storage pode avisar outra aba do navegador quando um valor muda. `BroadcastChannel` é o caminho principal. O evento `storage` do navegador é a alternativa para o `localStorage`; o `sessionStorage` não passa de uma aba para outra por esse evento.

## Início rápido {#quick-start}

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

A aba que recebe o aviso remoto deve ler a chave de novo. Um aviso não é uma mesclagem atômica de duas gravações simultâneas.

## Configuração {#configuration}

```typescript
const storage = defineStorage({
  sync: {
    enabled: true,
    storages: ['localStorage', 'indexedDB'],
    conflictResolution: 'latest',
  },
});
```

`sync` aceita `enabled`, `storages` e `conflictResolution` (`'latest'`, `'merge'` ou um callback). Não há uma opção `syncEnabled` por chamada nem um hook `onLog` no nível superior. Se uma chave precisa ficar local, coloque-a em um tipo de armazenamento fora da lista de sincronização configurada ou use uma instância separada.

## Limites {#limits}

- `sessionStorage` vale só para a aba; não o use como alternativa entre abas.
- Um evento storage no `localStorage` é disparado por gravações em outra aba, não na atual.
- O comportamento do armazenamento nativo no iOS e no Android precisa de verificação em dispositivo; este guia de navegador não prova a sincronização entre dispositivos.

## Veja também {#see-also}

- [Referência da API de sincronização](../../api/features/sync.md)
- [Guia da plataforma web](../platforms/web.md)
- [Carrinho de compras local](../../examples/shopping-cart.md)
- [Exemplos de hooks do React](../../examples/react-hooks.md)
