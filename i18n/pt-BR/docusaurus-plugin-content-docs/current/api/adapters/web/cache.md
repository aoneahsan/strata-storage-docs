---
description: "Guarde valores JSON no Cache Storage do navegador com o adaptador cache do Strata Storage: configuração, disponibilidade, nomes de cache e diferenças."
---

# Adaptador Cache

Armazene dados de chave e valor do Strata na Cache API do navegador.

## Configuração inicial {#setup}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  adapters: { cache: { cacheName: 'myapp-data-v1' } },
});

await storage.set('api:/items', { items: ['one', 'two'] }, {
  storage: 'cache',
  ttl: 300_000,
});

const cached = await storage.get<{ items: string[] }>('api:/items', {
  storage: 'cache',
});
```

O adaptador usa **chaves em texto e valores serializáveis em JSON**. Ele serializa os dados dentro de respostas da Cache API; não armazena um `Request` nem um `Response` como o valor que você recebe de `storage.get()`. Use direto a Cache API do navegador quando precisar casar requisições HTTP ou de um objeto `Response`.

## Disponibilidade e comportamento {#availability-and-behavior}

O adaptador atual exige `window` e `window.caches`. Está disponível em uma página de navegador compatível, não no escopo global de um service worker. A disponibilidade da Cache API e a cota dependem do navegador e da origem. Os valores expiram pelo TTL do Strata; um valor expirado não serve como resposta antiga de reserva.

`StrataConfig.adapters.cache` aceita `cacheName`. Em cada chamada, `StorageOptions` não aceita opções de correspondência da Cache API, como `ignoreSearch`, `ignoreMethod` ou `ignoreVary`.

```typescript
const keys = await storage.keys(/^api:/, { storage: 'cache' });
for (const key of keys) {
  await storage.remove(key, { storage: 'cache' });
}
```

## Veja também {#see-also}

- [Exemplo de suporte off-line](../../../examples/offline-support.md)
- [Guia de TTL](../../../guides/features/ttl.md)
