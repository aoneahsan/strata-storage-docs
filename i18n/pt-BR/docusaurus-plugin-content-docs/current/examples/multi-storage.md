---
description: "Use vários adaptadores em uma instância do Strata Storage: ordem de alternativas, adaptador por chamada e por que uma gravação que falhou não é repetida."
---

# Exemplos com vários armazenamentos

Uma instância Strata pode escolher entre os adaptadores registrados. A lista padrão escolhe o primeiro adaptador disponível na inicialização; um erro de gravação posterior não é repetido automaticamente em outro lugar.

## Ordem de alternativas {#storage-fallback-chain}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'sessionStorage', 'memory'],
});
await storage.set('draft', { title: 'First pass' });
```

Use um array explícito em uma operação quando ela precisar da própria preferência de disponibilidade:

```typescript
await storage.set('draft', draft, {
  storage: ['indexedDB', 'localStorage'],
});
```

## Operações por armazenamento {#storage-specific-operations}

```typescript
await storage.set('profile', profile, { storage: 'indexedDB' });
await storage.set('tab', 'details', { storage: 'sessionStorage' });
await storage.set('temporary-filter', filter, { storage: 'memory', ttl: 300_000 });
```

Escolha um adaptador conforme a duração do valor e a cota. `memory` se perde quando a página termina; `sessionStorage` vale só para a aba.

## Armazenamento conforme a plataforma {#platform-adaptive-storage}

```typescript
import { Capacitor } from '@capacitor/core';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const native = Capacitor.isNativePlatform();
const storage = defineStorage({
  defaultStorages: native
    ? ['sqlite', 'preferences', 'memory']
    : ['indexedDB', 'localStorage', 'memory'],
});
if (native) await registerCapacitorAdapters(storage);
```

Os armazenamentos nativos precisam de registro do adaptador e verificação em dispositivo. `secure` não é uma alternativa para o navegador.

## Migração entre armazenamentos {#storage-migration}

```typescript
const keys = await storage.keys(/^draft:/, { storage: 'localStorage' });
for (const key of keys) {
  const value = await storage.get(key, { storage: 'localStorage' });
  if (value === null) continue;
  await storage.set(key, value, { storage: 'indexedDB' });
  const copied = await storage.get(key, { storage: 'indexedDB' });
  if (copied !== null) await storage.remove(key, { storage: 'localStorage' });
}
```

Teste as migrações com dados reais antes de remover a chave antiga. Uma leitura que não retorna null não prova, sozinha, que os objetos são iguais; acrescente uma verificação própria do seu app quando isso importa.

## Distribuição entre armazenamentos {#storage-load-balancing}

O Strata não move valores entre adaptadores conforme o uso atual. Escolha o adaptador explicitamente, com as regras de cota e retenção do seu app.

## Estratégia de sincronização {#storage-sync-strategy}

Para avisos entre abas, configure `sync` e assine as mudanças. Isso não é uma mesclagem atômica de gravações simultâneas. Veja o [guia de sincronização entre abas](../guides/features/sync.md).

## Direcionar por tipo de armazenamento {#storage-type-routing}

```typescript
function storageForKey(key: string): 'indexedDB' | 'memory' {
  return key.startsWith('draft:') ? 'indexedDB' : 'memory';
}

await storage.set(key, value, { storage: storageForKey(key) });
```

Não envie um valor do navegador a um adaptador nativo que não foi registrado nem trate o armazenamento local como a autoridade de autenticação do servidor.

## Veja também {#see-also}

- [Adaptadores de armazenamento](../api/adapters/README.md)
- [Guia de configuração](../configuration.md)
