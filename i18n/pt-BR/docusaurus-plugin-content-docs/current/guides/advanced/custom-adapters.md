---
title: "Registrar um adaptador próprio"
topics: [adapters, advanced]
description: "Escreva um adaptador próprio para o Strata Storage: registre-o antes da primeira chamada, cumpra o contrato StorageAdapter e valide antes de publicar."
---

# Guia de adaptadores de armazenamento próprios

`Strata.registerAdapter()` aceita um objeto que implementa o contrato `StorageAdapter`. O construtor da classe **não** registra nenhum adaptador; o registro manual deve acontecer antes da primeira operação.

## Registro manual {#manual-registration}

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

Se você registrar outro adaptador depois da inicialização, chame `await storage.refreshAdapters()` para anexá-lo e atualizar a escolha padrão.

## Contrato do adaptador {#adapter-contract}

`BaseAdapter` implementa o comportamento comum de `clear`, `has`, consulta, observação, TTL e ciclo de vida. Uma subclasse fornece `name`, `capabilities`, `isAvailable`, `initialize`, `get`, `set`, `remove` e `keys`. `get()` e `set()` trocam um envelope `StorageValue<T>` completo, com data e hora e, opcionalmente, expiração, tags e metadados; um valor puro não cumpre o contrato.

O `StorageType` publicado é uma união fixa dos nomes de adaptadores incluídos. Um nome novo e arbitrário, como `'redis'`, **não tem segurança de tipos** com as definições públicas atuais de `StorageType` e `StorageOptions.storage`. Não o force para dentro da união para apresentá-lo como compatível. Se você precisa de um adaptador com nome novo, estenda antes o contrato de tipos e de execução do pacote; este guia documenta o registro dos nomes que o pacote aceita hoje.

## Validação {#validation}

Registre o adaptador em um `Strata` novo, rode `set` → `get` → `remove` → `get` e depois verifique `keys`, `clear`, TTL e `close`. Faça as verificações de disponibilidade e persistência na plataforma de destino. A [referência dos adaptadores](../../api/adapters/README.md) lista os nomes incluídos.
