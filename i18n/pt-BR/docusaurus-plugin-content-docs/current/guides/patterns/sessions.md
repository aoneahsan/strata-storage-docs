---
title: "Padrões de estado da sessão"
topics: [session, ttl, web]
description: "Guarde o estado da sessão no cliente com o Strata Storage, por aba ou entre recarregamentos, apague-o no logout e deixe a autenticação com o servidor."
---

# Padrões de estado da sessão

O Strata Storage pode guardar **estado do cliente** para uma aba do navegador ou entre recarregamentos. Ele não cria, valida, revoga nem sincroniza uma sessão de autenticação do servidor. Mantenha a autenticação e a autorização no servidor; emita nele um cookie `HttpOnly` se o app precisar de uma credencial de sessão no navegador.

## Estado próprio da aba {#tab-scoped-state}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  namespace: 'checkout-draft',
  defaultStorages: ['sessionStorage', 'memory'],
});

await storage.set('step', 2, {
  storage: 'sessionStorage',
  ttl: 1_800_000,
});
const step = await storage.get<number>('step', {
  storage: 'sessionStorage',
});
```

`sessionStorage` sobrevive a um recarregamento na mesma aba, mas é próprio dela. Se você quer um estado que sobreviva ao fechamento da aba, escolha `localStorage` ou `indexedDB` explicitamente e leve em conta a retenção mais longa.

## Limpeza ao sair da conta {#sign-out-cleanup}

```typescript
const keys = await storage.keys(/^draft:/, { storage: 'sessionStorage' });
for (const key of keys) {
  await storage.remove(key, { storage: 'sessionStorage' });
}
```

Apague o estado do app no logout, depois que o servidor encerrar a sessão de autenticação. `clear({ storage: 'sessionStorage', prefix: 'draft:' })` também está disponível quando todo o conjunto correspondente pertence a esta instância.

## Estado nativo {#native-state}

Um app Capacitor pode escolher `secure` para um valor local sensível depois de chamar `registerCapacitorAdapters(storage)`. O `StorageOptions` público não tem uma opção de pedido biométrico nem de acessibilidade do Keychain; os guias de [iOS](../platforms/ios.md) e [Android](../platforms/android.md) descrevem o limite do que é compatível. Verifique a persistência nativa em um dispositivo.

## Veja também {#see-also}

- [Guia de TTL](../features/ttl.md)
- [Guia de sincronização](../features/sync.md)
- [Exemplo de autenticação de usuários](../../examples/user-auth.md)
- [Carrinho de compras local](../../examples/shopping-cart.md)
