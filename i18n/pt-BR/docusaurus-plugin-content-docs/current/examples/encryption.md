---
description: "Criptografe valores do Strata Storage com Web Crypto: ative a criptografia na instância, passe a senha por chamada ou instância e só criptografe o necessário."
---

# Exemplos de criptografia

O Strata usa Web Crypto para os valores criptografados. Crie uma instância com a criptografia ativada e forneça uma senha na operação ou na instância. Uma instância `defineStorage()` simples não inicializa o gerenciador de criptografia, mesmo que um `set()` posterior passe `encrypt: true`.

## Criptografia básica {#basic-encryption}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ encryption: { enabled: true } });
const password = await askUserForPassword();

await storage.set('private-draft', { text: 'A draft' }, {
  encryptionPassword: password,
});
const draft = await storage.get<{ text: string }>('private-draft', {
  encryptionPassword: password,
});
```

A senha precisa estar disponível de novo para descriptografar o valor. Não a escreva no código nem a salve ao lado dos dados criptografados.

## Criptografia global {#global-encryption}

```typescript
const storage = defineStorage({
  encryption: { enabled: true, password },
});

await storage.set('private-draft', { text: 'A draft' });
const draft = await storage.get('private-draft');
```

A senha configurada vale para as operações criptografadas dessa instância. Proteja-a no seu app.

## Criptografia seletiva {#selective-encryption}

```typescript
const storage = defineStorage({ encryption: { enabled: true } });

await storage.set('theme', 'dark', { encrypt: false });
await storage.set('private-draft', draft, {
  encrypt: true,
  encryptionPassword: password,
});

const savedTheme = await storage.get('theme');
const savedDraft = await storage.get('private-draft', {
  encryptionPassword: password,
});
```

Quando a criptografia está ativada globalmente, marque com `encrypt: false` cada gravação que deve ficar em texto puro.

## Gestão de senhas {#password-management}

Use uma etapa de desbloqueio que pertença ao seu app. Não trate um valor de verificação ausente como um desbloqueio bem-sucedido. Por exemplo, crie um marcador depois que o usuário definir a senha pela primeira vez e exija esse marcador nos desbloqueios seguintes:

```typescript
const storage = defineStorage({ encryption: { enabled: true } });

async function createPassword(password: string): Promise<void> {
  await storage.set('_verification', 'ready', { encryptionPassword: password });
}

async function unlock(password: string): Promise<boolean> {
  try {
    return await storage.get<string>('_verification', {
      encryptionPassword: password,
    }) === 'ready';
  } catch {
    return false;
  }
}
```

Isto verifica se a senha fornecida descriptografa o marcador. É um exemplo local, não um sistema de autenticação de contas.

## Derivação de chave {#key-derivation}

O Strata deriva uma chave de criptografia da senha fornecida com PBKDF2. A configuração `encryption` aceita `iterations`, `saltLength`, `keyLength` e `algorithm`. Ela gera um sal novo a cada gravação criptografada, então o app não precisa calcular o hash da senha.

```typescript
const storage = defineStorage({
  encryption: {
    enabled: true,
    iterations: 600_000,
    saltLength: 16,
    keyLength: 256,
    algorithm: 'AES-GCM',
  },
});
```

## Armazenamento de arquivos criptografados {#encrypted-file-storage}

Um `File` não é armazenado como um objeto vivo do navegador. Converta os bytes em um valor serializável antes de gravar e ajuste o tamanho à cota do adaptador escolhido:

```typescript
const bytes = new Uint8Array(await file.arrayBuffer());
await storage.set(`file:${file.name}`, Array.from(bytes), {
  storage: 'indexedDB',
  encrypt: true,
  encryptionPassword: password,
});
```

## Dados de formulário protegidos {#secure-form-data}

```typescript
async function saveDraft(formId: string, value: unknown, password: string) {
  await storage.set(`form:${formId}`, value, {
    encrypt: true,
    encryptionPassword: password,
    ttl: 3_600_000,
  });
}
```

Mantenha a senha disponível para uma leitura posterior e remova o rascunho quando o usuário o descartar.

## Veja também {#see-also}

- [Guia de criptografia](../guides/features/encryption.md)
- [API de criptografia](../api/features/encryption.md)
