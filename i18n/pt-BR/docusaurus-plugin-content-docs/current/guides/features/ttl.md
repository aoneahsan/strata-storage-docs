---
title: "Guia do tempo de vida"
topics: [ttl, expiry]
description: "Faça chaves do Strata Storage expirarem com um TTL relativo, uma data absoluta ou expiração deslizante, veja e mude a expiração e configure a limpeza."
---

# Guia do tempo de vida (TTL)

`ttl` é uma duração em milissegundos. `expireAt` é um `Date` ou um timestamp absoluto em milissegundos desde a época Unix. A leitura de uma chave expirada retorna `null`.

## Início rápido {#quick-start}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  ttl: { autoCleanup: true, cleanupInterval: 60_000 },
});

await storage.set('draft', { title: 'First draft' }, {
  ttl: 3_600_000,
});
const draft = await storage.get<{ title: string }>('draft');
```

`defineStorage()` registra os adaptadores web e se inicializa no primeiro uso. Chame `registerCapacitorAdapters(storage)` antes de escolher um adaptador nativo em um app Capacitor.

## Opções de expiração {#expiration-options}

```typescript
await storage.set('short_cache', data, { ttl: 300_000 });
await storage.set('daily_cache', data, {
  expireAt: new Date('2027-01-01T00:00:00Z'),
});
await storage.set('active_session', data, {
  ttl: 1_800_000,
  sliding: true,
});
```

`sliding: true` prolonga a expiração de um item a cada acesso. `expireAfter` é um alias, mantido por compatibilidade, do `expireAt` **absoluto**; para uma duração a partir de agora, use `ttl`.

## Ver e mudar a expiração {#inspect-and-change-expiry}

```typescript
const remainingMs = await storage.getTTL('short_cache');
await storage.extendTTL('short_cache', 60_000);
const expiring = await storage.getExpiring(300_000);
await storage.persist('short_cache');
const removed = await storage.cleanupExpired();
```

`getTTL()` retorna `null` para uma chave sem expiração. `extendTTL()` exige uma chave existente. `persist()` remove a expiração dela. `getExpiring()` retorna as chaves e os valores `expiresIn` dentro da janela pedida. `cleanupExpired()` retorna o número de itens removidos. Não há um método `setTTL()` na instância pública `Strata`; grave o valor de novo com um `ttl` ou `expireAt` novo quando for isso que você precisa.

## Configuração da limpeza {#cleanup-configuration}

`StrataConfig.ttl` aceita `defaultTTL`, `cleanupInterval`, `autoCleanup`, `batchSize`, `slidingTTL` e `onExpire`. O intervalo de limpeza padrão é de 60 segundos; `autoCleanup: false` desliga a varredura periódica. Mesmo assim, um valor pode ser tratado como expirado na leitura.

## Veja também {#see-also}

- [Referência da API de TTL](../../api/features/ttl.md)
- [Padrões de cache](../patterns/caching.md)
