---
description: "Guarde valores estruturados maiores no IndexedDB do navegador com o adaptador indexedDB do Strata Storage: configuração, operações aceitas e limites."
---

# Adaptador IndexedDB

Armazene dados estruturados de chave e valor no banco IndexedDB do navegador.

## Configuração inicial {#setup}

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

`StrataConfig.adapters.indexedDB` aceita `dbName` e `version`. A organização interna é cuidada pelo adaptador. Ele não aceita um esquema próprio de object store, um callback de atualização nem um callback `onBlocked`.

## Operações de chave e valor {#key-value-operations}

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

A instância `Strata` não expõe um método `transaction()`. Chamadas `set()` em sequência não formam um grupo atômico. Para atualizações atômicas de vários registros, índices próprios ou eventos de atualização bloqueada, use direto a API IndexedDB do navegador.

As cotas do IndexedDB e as decisões sobre armazenamento persistente são do navegador. O app pode consultar `navigator.storage.estimate()` e pedir persistência com `navigator.storage.persist()` onde houver suporte.

## Veja também {#see-also}

- [Adaptadores de armazenamento](../README.md)
- [Guia de consultas](../../../guides/features/queries.md)
- [Exemplos com vários armazenamentos](../../../examples/multi-storage.md)
