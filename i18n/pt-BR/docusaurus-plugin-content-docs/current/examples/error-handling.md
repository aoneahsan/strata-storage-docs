---
title: "Tratar erros de armazenamento"
topics: [examples, errors]
description: "Trate as falhas do Strata Storage: capture uma gravação que falhou, tente adaptadores persistentes em ordem e recupere-se de erros de criptografia."
---

# Tratar erros de armazenamento

`get()` retorna `null` quando uma chave não existe. Uma operação de armazenamento ainda pode ser rejeitada porque o adaptador não está disponível, o valor é inválido, a cota acabou ou um valor criptografado não pode ser lido. Capture a operação no ponto em que a sua interface consegue mostrar uma nova tentativa ou um caminho de recuperação.

- [Tratar uma gravação que falhou](#write)
- [Tentar adaptadores persistentes em ordem](#fallback)
- [Falhas de criptografia](#encryption)

<a id="write"></a>
## ⚠️ Tratar uma gravação que falhou {#write}

```typescript
import {
  defineStorage,
  QuotaExceededError,
  ValidationError,
} from 'strata-storage';

const storage = defineStorage();

async function saveDraft(title: string): Promise<'saved' | 'retry'> {
  try {
    await storage.set('draft', { title }, { storage: 'indexedDB' });
    return 'saved';
  } catch (error) {
    if (error instanceof QuotaExceededError) {
      // Offer a way to free space or export the draft.
      return 'retry';
    }
    if (error instanceof ValidationError) {
      // Fix the invalid key or value at the call site.
      throw error;
    }
    throw error;
  }
}
```

Uma leitura `null` não é um erro de gravação, e uma gravação que falhou não deve ser apresentada como salva. Guarde um rascunho em memória só se for aceitável perdê-lo ao recarregar.

<a id="fallback"></a>
## 🗂️ Tentar adaptadores persistentes em ordem {#fallback}

A opção `storage` pode listar adaptadores por disponibilidade, mas uma falha de gravação depois da escolha não significa que o próximo será tentado. Para tratar falhas de gravação, tente cada adaptador você mesmo:

```typescript
import type { StorageType } from 'strata-storage';

async function saveWithFallback(value: string): Promise<StorageType> {
  const choices: StorageType[] = ['indexedDB', 'localStorage'];
  for (const adapter of choices) {
    try {
      await storage.set('draft', value, { storage: adapter });
      return adapter;
    } catch {
      // Try the next persistent adapter.
    }
  }
  throw new Error('The draft could not be saved in this browser.');
}
```

Registre o adaptador retornado se as leituras seguintes precisarem usar o mesmo lugar. Um navegador pode negar os dois caminhos.

<a id="encryption"></a>
## 🔐 Falhas de criptografia {#encryption}

Uma leitura criptografada precisa da mesma senha do usuário que foi usada na gravação. Configure a criptografia na instância antes de usar `encrypt: true`; veja o [guia de criptografia](../guides/features/encryption.md). `EncryptionError` permite oferecer uma nova tentativa de senha sem tratar o valor como ausente.

Não existe callback `StrataConfig.onError` nem um `NotFoundError` para uma chave ausente. Faça o registro de erros no seu próprio bloco catch e evite registrar o valor ou a senha.
