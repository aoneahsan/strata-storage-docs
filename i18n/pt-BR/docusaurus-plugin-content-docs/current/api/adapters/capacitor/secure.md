---
description: "Guarde valores sensíveis no Keychain do iOS ou com a criptografia do Android Keystore pelo adaptador secure do Strata Storage: configuração e limites."
---

# Adaptador de armazenamento seguro

Armazene valores sensíveis com o adaptador nativo secure do Strata Storage em um app Capacitor.

## Configuração inicial {#setup}

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage();
await registerCapacitorAdapters(storage);

await storage.set('session_token', token, {
  storage: 'secure',
  ttl: 3_600_000,
});
const savedToken = await storage.get<string>('session_token', { storage: 'secure' });
await storage.remove('session_token', { storage: 'secure' });
```

Chame `registerCapacitorAdapters` antes da primeira operação nativa. Em um navegador, ela não registra nenhum adaptador nativo.

## Configuração e limites {#configuration-and-limits}

`StrataConfig.adapters.secure` aceita um booleano. Em cada operação, `StorageOptions` aceita `storage`, `ttl`, `encrypt` e outras opções comuns do Strata. Ele **não** expõe a acessibilidade do Keychain, uma exigência biométrica nem um pedido de autenticação. Não conte com este adaptador para um fluxo de confirmação biométrica.

Trate os valores armazenados como credenciais: mantenha as chaves restritas ao app, use um TTL curto quando fizer sentido e remova-os ao sair. O comportamento e a persistência nativos precisam de verificação em dispositivos iOS e Android; veja o [guia de verificação em dispositivo](../../../guides/platforms/device-verification.md).

## Veja também {#see-also}

- [Guia da plataforma Capacitor](../../../guides/platforms/capacitor.md)
- [Guia de criptografia](../../../guides/features/encryption.md)
