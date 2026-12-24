---
description: "Cada classe de erro do Strata Storage, de StrataError e StorageError aos erros de cota, criptografia e integridade: hierarquia, causas e como capturar."
---

# Classes de erro

O Strata Storage oferece classes de erro próprias, para tratar e depurar melhor as falhas.

## Hierarquia dos erros {#error-hierarchy}

```
Error
└── StrataError
    ├── StorageError
    │   └── StorageReadError
    ├── NotFoundError
    ├── QuotaExceededError
    ├── AdapterNotAvailableError
    ├── NotSupportedError
    ├── EncryptionError
    ├── CompressionError
    ├── SerializationError
    ├── IntegrityError
    ├── ValidationError
    ├── TransactionError
    ├── MigrationError
    └── SyncError
```

Todas as classes de erro, menos `StorageReadError`, estendem `StrataError` **diretamente**: `StorageError` é irmã, não mãe, de `NotFoundError`/`QuotaExceededError`/etc. Para capturar qualquer erro da biblioteca, use `instanceof StrataError`.

## Classes de erro base {#base-error-classes}

### StrataError {#strataerror}

Classe base de todos os erros próprios do Strata.

```typescript
class StrataError extends Error {
  constructor(message: string, code: string, details?: unknown);
  readonly name: string;
  readonly code: string;
  readonly details?: unknown;
}
```

Todo erro do Strata traz um `code` em texto (por exemplo, `'QUOTA_EXCEEDED'`, `'NOT_FOUND'`) e um conteúdo `details` opcional.

#### Exemplo {#example}

```typescript
try {
  // Some operation
} catch (error) {
  if (error instanceof StrataError) {
    console.error('Strata error:', error.message);
    console.error('Code:', error.code);
    if (error.details) {
      console.error('Details:', error.details);
    }
  }
}
```

## Erros de armazenamento {#storage-errors}

### StorageError {#storageerror}

Erros gerais das operações de armazenamento.

```typescript
class StorageError extends StrataError {
  constructor(message: string, details?: unknown);
}
```

#### Causas comuns {#common-causes}
- Falhas do adaptador de armazenamento
- Operações de armazenamento inválidas
- Erros gerais do sistema de armazenamento

### StorageReadError {#storagereaderror}

Um valor não pôde ser lido. `get()` é rejeitado com este erro quando a leitura falha; `null` significa que não há nada armazenado sob essa chave.

```typescript
class StorageReadError extends StorageError {
  readonly code: 'STORAGE_READ_FAILED';
}
```

`details` contém a `key`, o nome `storage` e a `cause` original.

### NotFoundError {#notfounderror}

Lançado quando um item pedido não é encontrado.

```typescript
class NotFoundError extends StrataError {
  constructor(key: string, details?: unknown);
}
```

#### Exemplo {#example-1}

```typescript
try {
  const value = await storage.get('nonexistent');
  if (!value) {
    throw new NotFoundError('nonexistent');
  }
} catch (error) {
  if (error instanceof NotFoundError) {
    console.log(error.message); // Key 'nonexistent' not found
  }
}
```

### QuotaExceededError {#quotaexceedederror}

Lançado quando a cota de armazenamento é ultrapassada.

```typescript
class QuotaExceededError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### Exemplo {#example-2}

```typescript
try {
  await storage.set('largeData', veryLargeObject);
} catch (error) {
  if (error instanceof QuotaExceededError) {
    console.error('Storage quota exceeded:', error.message);
    // Clear old data or use different storage
  }
}
```

### AdapterNotAvailableError {#adapternotavailableerror}

Lançado quando o adaptador de armazenamento pedido não está disponível.

```typescript
class AdapterNotAvailableError extends StrataError {
  constructor(adapterName: string, details?: unknown);
}
```

#### Exemplo {#example-3}

```typescript
try {
  await storage.set('data', value, { storage: 'indexedDB' });
} catch (error) {
  if (error instanceof AdapterNotAvailableError) {
    console.error(error.message); // Storage adapter 'indexedDB' is not available
    // Fall back to different storage
  }
}
```

### NotSupportedError {#notsupportederror}

Lançado quando uma operação não é compatível.

```typescript
class NotSupportedError extends StrataError {
  constructor(operation: string, adapterName?: string, details?: unknown);
}
```

#### Exemplo {#example-4}

```typescript
try {
  await storage.query({ /* complex query */ });
} catch (error) {
  if (error instanceof NotSupportedError) {
    console.error(error.message);
  }
}
```

## Erros dos recursos {#feature-errors}

### EncryptionError {#encryptionerror}

Erros ligados às operações de criptografia.

```typescript
class EncryptionError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### Causas comuns {#common-causes-1}
- Senha ausente ou inválida
- Dados criptografados corrompidos
- Algoritmo de criptografia não compatível
- Web Crypto API indisponível

#### Exemplo {#example-5}

```typescript
try {
  await storage.set('secure', data, { encrypt: true });
} catch (error) {
  if (error instanceof EncryptionError) {
    console.error('Encryption failed:', error.message);
  }
}
```

### CompressionError {#compressionerror}

Erros ligados às operações de compressão.

```typescript
class CompressionError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### Causas comuns {#common-causes-2}
- Dados comprimidos inválidos
- Falhas de descompressão
- Algoritmo de compressão não compatível

### SerializationError {#serializationerror}

Erros ao serializar ou desserializar dados.

```typescript
class SerializationError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### Causas comuns {#common-causes-3}
- Referências circulares em objetos
- Tipos de dados não compatíveis
- Dados serializados corrompidos

#### Exemplo {#example-6}

```typescript
const circularObj = { name: 'test' };
circularObj.self = circularObj;

try {
  await storage.set('circular', circularObj);
} catch (error) {
  if (error instanceof SerializationError) {
    console.error('Cannot serialize circular reference');
  }
}
```

### ValidationError {#validationerror}

Erros de validação de dados.

```typescript
class ValidationError extends StrataError {
  constructor(message: string, details?: unknown);
}
```

#### Causas comuns {#common-causes-4}
- Configuração inválida
- Condições de consulta inválidas
- Falhas na validação do esquema

### TransactionError {#transactionerror}

Erros ligados a transações.

```typescript
class TransactionError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### Causas comuns {#common-causes-5}
- Conflitos de transação
- Transações que passaram do tempo limite
- Falhas ao reverter

### MigrationError {#migrationerror}

Erros nas operações de migração.

```typescript
class MigrationError extends StrataError {
  constructor(message: string, details?: unknown);
}
```

#### Exemplo {#example-7}

```typescript
try {
  await migrationManager.migrate(adapter, targetVersion);
} catch (error) {
  if (error instanceof MigrationError) {
    console.error('Migration failed:', error.message);
  }
}
```

### SyncError {#syncerror}

Erros de sincronização.

```typescript
class SyncError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### Causas comuns {#common-causes-6}
- BroadcastChannel indisponível
- Erros ao interpretar mensagens de sincronização
- Falhas na resolução de conflitos

## Funções utilitárias {#utility-functions}

### isStrataError() {#isstrataerror}

Type guard para os erros do Strata.

```typescript
function isStrataError(error: unknown): error is StrataError {
  return error instanceof StrataError;
}
```

### isQuotaError() {#isquotaerror}

Type guard para os erros de cota.

```typescript
function isQuotaError(error: unknown): boolean;
```

Retorna `true` para um `QuotaExceededError` e também para os erros de cota nativos do navegador, reconhecidos pelo nome ou pela mensagem (por exemplo, `QuotaExceededError`, `NS_ERROR_DOM_QUOTA_REACHED` ou mensagens que contêm "quota").

## Boas práticas no tratamento de erros {#error-handling-best-practices}

### 1. Tratar erros específicos {#1-specific-error-handling}

```typescript
try {
  await storage.set('data', value);
} catch (error) {
  if (error instanceof QuotaExceededError) {
    // Handle quota exceeded
    await storage.clear({ olderThan: Date.now() - 86400000 });
    await storage.set('data', value); // Retry
  } else if (error instanceof EncryptionError) {
    // Handle encryption error
    // The value isn't saved. Don't retry with encrypt: false.
    console.error('Encryption failed, value not saved:', error.message);
  } else if (error instanceof StrataError) {
    // Handle any other Strata error
    console.error('Storage error:', error.message);
  } else {
    // Unexpected error
    throw error;
  }
}
```

### 2. Recuperar-se de erros {#2-error-recovery}

```typescript
async function saveWithFallback(key: string, value: unknown) {
  const storageTypes: StorageType[] = ['indexedDB', 'localStorage', 'memory'];
  
  for (const target of storageTypes) {
    try {
      await storage.set(key, value, { storage: target });
      return target;
    } catch (error) {
      if (error instanceof AdapterNotAvailableError) {
        continue; // Try next storage
      }
      throw error; // Unrecoverable error
    }
  }
  
  throw new StorageError('No storage available');
}
```

### 3. Registrar erros em log {#3-error-logging}

```typescript
function logStrataError(error: unknown) {
  if (error instanceof StrataError) {
    console.error(`[${error.name}] ${error.message}`);
    console.error(`Code: ${error.code}`);
    if (error.details) {
      console.error('Details:', error.details);
    }
  }
}
```

### 4. Mensagens de erro claras para as pessoas {#4-user-friendly-error-messages}

```typescript
function getUserMessage(error: unknown): string {
  if (error instanceof QuotaExceededError) {
    return 'Storage space is full. Please free up some space.';
  } else if (error instanceof EncryptionError) {
    return 'Failed to encrypt data. Please check your password.';
  } else if (error instanceof NotFoundError) {
    return 'The requested item could not be found.';
  } else if (error instanceof AdapterNotAvailableError) {
    return 'Storage is not available in your browser.';
  } else if (error instanceof StrataError) {
    return 'Storage operation failed. Please try again.';
  }
  return 'An unexpected error occurred.';
}
```

## Próximos passos {#next-steps}

- Leia sobre os [adaptadores de armazenamento](../adapters/README.md)
- Veja a [referência da API](../README.md)