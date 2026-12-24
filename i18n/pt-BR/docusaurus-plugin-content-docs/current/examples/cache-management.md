---
description: "Coloque dados JSON em cache com o Strata Storage e deixe o TTL retirar as entradas antigas: leitura com cache, invalidar uma família de chaves e medir."
---

# Exemplos de gestão de cache

Um cache só é útil quando dá para se recuperar de uma ausência. Estes exemplos colocam dados JSON em cache em um adaptador de navegador e deixam o TTL remover as entradas antigas. O adaptador Cache do Strata armazena dados de chave e valor serializáveis em JSON; ele não é o cache `Request`/`Response` do navegador.

## Leitura através do cache {#read-through-cache}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ namespace: 'api-cache' });

type Profile = { id: string; name: string };

async function getProfile(id: string): Promise<Profile> {
  const key = `profile:${id}`;
  const cached = await storage.get<Profile>(key, { storage: 'indexedDB' });
  if (cached !== null) return cached;

  const response = await fetch(`/api/profiles/${encodeURIComponent(id)}`);
  if (!response.ok) throw new Error('Profile request failed');
  const profile = await response.json() as Profile;

  await storage.set(key, profile, {
    storage: 'indexedDB',
    ttl: 5 * 60 * 1000,
  });
  return profile;
}
```

O endpoint e o formato da resposta são do seu app. Valide a resposta do servidor antes de confiar nela, e mostre um erro se a leitura de rede ou a gravação local falhar. Um perfil em cache pode estar desatualizado até o TTL expirar; escolha um TTL adequado aos seus dados.

## Invalidar uma família de chaves {#invalidate-a-key-family}

```typescript
await storage.clear({ storage: 'indexedDB', prefix: 'profile:' });
```

`clear()` aceita filtros como `prefix`, `pattern` e `olderThan`. Não aceita um callback `filter`. Para examinar as chaves antes, use `storage.keys(/^profile:/, { storage: 'indexedDB' })`.

## Medir o seu cache {#measure-your-cache}

Um resultado de `query()` contém `{ key, value }`, não os metadados do TTL. Ele não consegue informar quantas entradas armazenadas expiraram. Conte acertos e ausências no seu app se essa medida importa. Para uma estimativa em bytes, `storage.size(true)` informa os totais do adaptador; teste a saída no adaptador e no ambiente que você publica, em vez de supor uma capacidade ou uma latência fixa.

Se você precisa colocar objetos HTTP `Response` em cache em um service worker, use diretamente a Cache API do navegador. Hoje o adaptador Cache do Strata exige `window` e não roda no escopo de um service worker.
