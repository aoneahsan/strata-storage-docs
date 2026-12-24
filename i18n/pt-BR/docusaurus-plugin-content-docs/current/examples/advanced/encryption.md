---
description: "Exemplos de criptografia com o Strata Storage: ative AES-GCM na instância, criptografe só as chaves que precisam, cuide das senhas em execução e boas práticas."
---

# Exemplos avançados de criptografia

O gerenciador de criptografia do Strata só roda quando a instância tem `encryption.enabled: true`. `encrypt: true` em uma instância sem essa configuração não liga a criptografia. Estes exemplos usam a API assíncrona e uma senha fornecida pelo app.

## Criptografia básica {#basic-encryption}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ encryption: { enabled: true } });
const password = await askUserForPassword();

await storage.set('private-draft', { text: 'First draft' }, {
  encryptionPassword: password,
});
const draft = await storage.get<{ text: string }>('private-draft', {
  encryptionPassword: password,
});
```

Não coloque uma senha real no código-fonte nem a guarde ao lado do texto cifrado.

## Opções de configuração {#configuration-options}

```typescript
const storage = defineStorage({
  encryption: {
    enabled: true,
    algorithm: 'AES-GCM',
    keyLength: 256,
    iterations: 600_000,
    saltLength: 16,
  },
});
```

O pacote gera um sal e um IV novos a cada gravação criptografada. `keySize` e um `salt` literal não são opções de configuração. Mantenha a mesma senha do usuário para as leituras seguintes; cada registro traz o sal e o número de iterações necessários para descriptografar.

## Criptografia por plataforma {#platform-specific-encryption}

A criptografia Web Crypto funciona pela instância Strata configurada. Um app Capacitor pode, em vez disso, usar o adaptador nativo `secure` depois do registro:

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage();
await registerCapacitorAdapters(storage);
await storage.set('session_token', token, { storage: 'secure' });
```

O comportamento nativo precisa de verificação em dispositivos iOS e Android. Esta API não expõe um pedido biométrico nem um ajuste de acessibilidade do Keychain por chamada.

## Criptografia seletiva {#selective-encryption}

```typescript
const storage = defineStorage({ encryption: { enabled: true } });

await storage.set('theme', 'dark', { encrypt: false });
await storage.set('private-draft', draft, {
  encrypt: true,
  encryptionPassword: password,
});
```

Uma instância configurada criptografa cada gravação por padrão; um valor que deve ficar em texto puro precisa de `encrypt: false`.

## Gestão de chaves {#key-management}

A senha precisa ser fornecida de novo para ler um valor criptografado. Se o app a perder, o Strata não consegue descriptografar esse valor. Deixe a recuperação da senha com o fluxo de conta ou de usuário; o pacote não oferece um serviço de guarda de chaves.

```typescript
try {
  const draft = await storage.get('private-draft', {
    encryptionPassword: password,
  });
  // Use draft only after the read succeeds.
} catch {
  // Show a local recovery path without logging the password or value.
}
```

## Exemplos reais {#real-world-examples}

Para um rascunho privado, escolha um armazenamento com espaço suficiente e uma expiração útil:

```typescript
await storage.set('draft:123', draft, {
  storage: 'indexedDB',
  encrypt: true,
  encryptionPassword: password,
  ttl: 86_400_000,
});
```

Não armazene um número de cartão nem um segredo de autenticação do servidor só porque existe uma opção local de criptografia. Mantenha esses fluxos no serviço responsável por eles.

## Boas práticas {#best-practices}

- Ative a criptografia na instância antes da primeira gravação criptografada.
- Use a API assíncrona; leituras e gravações síncronas não conseguem criptografar nem descriptografar.
- Forneça e proteja a senha fora do pacote.
- Confira uma gravação e uma leitura em cada plataforma prevista.
- Use o adaptador nativo `secure` para credenciais mantidas no dispositivo só depois de testar o caminho nativo dele.

## Veja também {#see-also}

- [Guia de criptografia](../../guides/features/encryption.md)
- [API de criptografia](../../api/features/encryption.md)
- [Exemplos básicos de criptografia](../encryption.md)
