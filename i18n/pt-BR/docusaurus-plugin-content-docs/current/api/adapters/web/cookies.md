---
description: "Guarde valores pequenos e não sensíveis em cookies com o adaptador cookies do Strata Storage, e veja por que servem para poucos dados: vão em cada pedido."
---

# Adaptador Cookie

Armazene valores pequenos e não sensíveis em cookies do navegador.

:::info Área de armazenamento compartilhada
Por padrão, o adaptador usa o prefixo `strata_` no nome dos cookies. Ele lista e apaga apenas valores gravados no envelope do Strata. Veja [de quem são as chaves](../../../configuration.md#key-ownership).
:::

## Configuração inicial {#setup}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  adapters: { cookies: { secure: true, sameSite: 'lax' } },
});

await storage.set('language', 'en', {
  storage: 'cookies',
  ttl: 86_400_000,
});
const language = await storage.get<string>('language', { storage: 'cookies' });
```

`StrataConfig.adapters.cookies` aceita `secure` e `sameSite` (`'strict'`, `'lax'` ou `'none'`). São ajustes da instância, não opções para passar a `set()` ou `get()`. O tamanho do cookie é limitado pelo navegador; este adaptador informa um limite de 4 KB por cookie.

Para definir um domínio ou um caminho, crie e registre um `CookieAdapter` diretamente:

```typescript
import { Strata, CookieAdapter } from 'strata-storage';

const storage = new Strata({ defaultStorages: ['cookies'] });
storage.registerAdapter(new CookieAdapter('strata_', {
  domain: '.example.com',
  path: '/',
  secure: true,
  sameSite: 'lax',
}));
await storage.initialize();
```

Cookies gravados por JavaScript não podem ser `HttpOnly`; portanto, não armazene segredos de sessão com este adaptador. Se um servidor precisa de um cookie de sessão `HttpOnly`, ele mesmo deve enviar o cabeçalho `Set-Cookie`.

## Veja também {#see-also}

- [Adaptadores de armazenamento](../README.md)
- [Configuração](../../../configuration.md)
- [Exemplo de autenticação de usuários](../../../examples/user-auth.md)
