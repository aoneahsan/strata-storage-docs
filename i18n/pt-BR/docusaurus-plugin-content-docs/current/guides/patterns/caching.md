---
title: "Padrões de cache"
topics: [cache, ttl, web]
description: "Coloque valores em cache com o Strata Storage: leituras cache-aside, validade com TTL, invalidação quando a origem muda, o adaptador Cache API e limites."
---

# Padrões de cache com o Strata Storage

Uma entrada de cache deve ter uma chave, um limite de validade e um jeito de invalidá-la quando a origem muda. O Strata Storage fornece as operações de chave e valor e o TTL; o seu app decide quando é seguro usar um valor em cache.

## Padrão cache-aside {#cache-aside-pattern}

```typescript
import { defineStorage } from 'strata-storage';

const cache = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

async function getCached<T>(
  key: string,
  fetchFresh: () => Promise<T>,
  ttl: number,
): Promise<T> {
  const cached = await cache.get<T>(key);
  if (cached !== null) return cached;

  const value = await fetchFresh();
  await cache.set(key, value, { ttl });
  return value;
}
```

`defineStorage()` registra os adaptadores web. A primeira entrada disponível de `defaultStorages` vira a padrão. Uma chave expirada é lida como `null`; a requisição seguinte chama `fetchFresh`.

## Invalidação {#invalidation}

```typescript
await cache.remove('product:123');

const keys = await cache.keys(/^product:/);
for (const key of keys) {
  await cache.remove(key);
}
```

Se uma mesma instância Strata tem vários adaptadores registrados, passe `{ storage: 'indexedDB' }` em cada chamada quando precisar usar exatamente esse armazenamento. O namespace e o prefixo físico de uma chave são separados de um padrão de invalidação de cache.

## Adaptador Cache API {#cache-api-adapter}

O adaptador `cache` do Strata usa o armazenamento Cache do navegador para **valores serializáveis em JSON, com chaves de texto**. Ele não grava e devolve objetos nativos `Request` ou `Response`. Use diretamente a Cache API do navegador para associar requisições e respostas HTTP, ou guarde o corpo da resposta como um valor serializável no Strata.

```typescript
await cache.set('api:/items', { items: ['one', 'two'] }, {
  storage: 'cache',
  ttl: 300_000,
});
```

O adaptador está disponível em uma página de navegador compatível com `window.caches`; a implementação atual não roda no escopo global de um service worker.

## Limites das plataformas {#platform-limits}

O pacote é um armazenamento de chave e valor no cliente. Ele não fornece um cache de servidor compartilhado nem um SQLite para Node. Em um app Capacitor, registre os adaptadores nativos antes de escolher `sqlite` ou `preferences`; veja o [guia do Capacitor](../platforms/capacitor.md).

## Veja também {#see-also}

- [Guia de TTL](../features/ttl.md)
- [Adaptador Cache](../../api/adapters/web/cache.md)
- [Medir o trabalho de armazenamento](../../examples/performance.md)
