---
title: "Fazer valores locais expirarem"
topics: [examples, ttl]
description: "Exemplos de expiração do Strata Storage: TTL relativo, absoluto e deslizante, e como ver ou mudar a expiração de uma chave; não é uma regra de sessão."
---

# Fazer valores locais expirarem

Um TTL dá a um valor armazenado um momento de expiração. Depois dele, o Strata retorna `null` e pode limpar dos adaptadores os registros expirados. A expiração é uma regra de cache local, não uma sessão de servidor nem um limite de autorização.

- [Expiração relativa e absoluta](#expiry)
- [Expiração deslizante](#sliding)
- [Ver e mudar a expiração](#inspect)

<a id="expiry"></a>
## ⏱️ Expiração relativa e absoluta {#expiry}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
const options = { storage: 'memory' as const };

await storage.set('preview', { title: 'Working copy' }, {
  ...options,
  ttl: 5 * 60 * 1000,
});

await storage.set('event-data', { count: 3 }, {
  ...options,
  expireAt: Date.now() + 60 * 60 * 1000,
});

const preview = await storage.get<{ title: string }>('preview', options);
// After its expiry, preview is null.
```

`ttl` é uma duração em milissegundos a partir da gravação. `expireAt` é um `Date` futuro ou um timestamp em milissegundos desde a época Unix. Um `expireAt` no passado não cria uma expiração futura; use uma expressão relativa quando o exemplo precisar continuar funcionando no ano que vem.

<a id="sliding"></a>
## 🔄 Expiração deslizante {#sliding}

```typescript
const slidingStorage = defineStorage({
  defaultStorages: ['memory'],
  ttl: {
    defaultTTL: 30 * 60 * 1000,
    slidingTTL: true,
  },
});

await slidingStorage.set('draft', 'In progress', {
  storage: 'memory',
});
const draft = await slidingStorage.get<string>('draft', {
  storage: 'memory',
});
```

Com `slidingTTL` e um `defaultTTL` configurado, cada leitura bem-sucedida de um valor não expirado renova a expiração. Um `sliding: true` em uma gravação, sozinho, não fornece a duração necessária para que uma leitura posterior a prolongue.

<a id="inspect"></a>
## 🔎 Ver e mudar a expiração {#inspect}

```typescript
const remainingMs = await storage.getTTL('preview', options);
const soon = await storage.getExpiring(10 * 60 * 1000, options);
for (const item of soon) {
  const key = item.key;
  const expiresInMs = item.expiresIn;
  // Use key and expiresInMs in your UI.
}

await storage.extendTTL('preview', 5 * 60 * 1000, options);
await storage.persist('preview', options);
```

`getTTL()` retorna `null` para uma chave sem expiração ou que não existe. `getExpiring()` retorna `{ key, expiresIn }`, não `{ key, ttl }`. `extendTTL()` soma tempo à expiração atual; `persist()` remove a expiração, mas um valor em memória ainda some ao recarregar. Rode `cleanupExpired(options)` quando precisar remover os registros expirados na hora, sem esperar uma leitura ou a limpeza agendada.

Veja no [guia de TTL](../guides/features/ttl.md) a configuração e o comportamento de cada adaptador.
