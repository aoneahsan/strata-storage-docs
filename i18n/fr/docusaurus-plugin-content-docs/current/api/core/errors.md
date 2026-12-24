---
description: "Chaque classe d’erreur de Strata Storage, de StrataError et StorageError au quota, au chiffrement et à l’intégrité : hiérarchie, causes et interception."
---

# Classes d’erreur

Strata Storage fournit des classes d’erreur dédiées, pour mieux traiter les erreurs et déboguer.

## Hiérarchie des erreurs {#error-hierarchy}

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

Toutes les classes d’erreur sauf `StorageReadError` étendent `StrataError` **directement** : `StorageError` est une sœur, pas un parent, de `NotFoundError`/`QuotaExceededError`/etc. Pour intercepter toute erreur de la bibliothèque, utilisez `instanceof StrataError`.

## Classes d’erreur de base {#base-error-classes}

### StrataError {#strataerror}

La classe de base de toutes les erreurs propres à Strata.

```typescript
class StrataError extends Error {
  constructor(message: string, code: string, details?: unknown);
  readonly name: string;
  readonly code: string;
  readonly details?: unknown;
}
```

Chaque erreur de Strata porte un `code` de type chaîne (par exemple `'QUOTA_EXCEEDED'`, `'NOT_FOUND'`) et des `details` facultatifs.

#### Exemple {#example}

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

## Erreurs de stockage {#storage-errors}

### StorageError {#storageerror}

Erreurs générales des opérations de stockage.

```typescript
class StorageError extends StrataError {
  constructor(message: string, details?: unknown);
}
```

#### Causes courantes {#common-causes}
- Échec d’un adaptateur de stockage
- Opération de stockage non valide
- Erreur générale du système de stockage

### StorageReadError {#storagereaderror}

Une valeur n’a pas pu être lue. `get()` est rejeté avec cette erreur quand la lecture échoue ; `null` signifie que rien n’est stocké sous cette clé.

```typescript
class StorageReadError extends StorageError {
  readonly code: 'STORAGE_READ_FAILED';
}
```

`details` contient la `key`, le nom du `storage` et la `cause` d’origine.

### NotFoundError {#notfounderror}

Levée quand un élément demandé est introuvable.

```typescript
class NotFoundError extends StrataError {
  constructor(key: string, details?: unknown);
}
```

#### Exemple {#example-1}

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

Levée quand le quota de stockage est dépassé.

```typescript
class QuotaExceededError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### Exemple {#example-2}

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

Levée quand un adaptateur de stockage demandé n’est pas disponible.

```typescript
class AdapterNotAvailableError extends StrataError {
  constructor(adapterName: string, details?: unknown);
}
```

#### Exemple {#example-3}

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

Levée quand une opération n’est pas prise en charge.

```typescript
class NotSupportedError extends StrataError {
  constructor(operation: string, adapterName?: string, details?: unknown);
}
```

#### Exemple {#example-4}

```typescript
try {
  await storage.query({ /* complex query */ });
} catch (error) {
  if (error instanceof NotSupportedError) {
    console.error(error.message);
  }
}
```

## Erreurs de fonctionnalités {#feature-errors}

### EncryptionError {#encryptionerror}

Erreurs liées au chiffrement.

```typescript
class EncryptionError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### Causes courantes {#common-causes-1}
- Mot de passe manquant ou non valide
- Données chiffrées corrompues
- Algorithme de chiffrement non pris en charge
- API Web Crypto indisponible

#### Exemple {#example-5}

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

Erreurs liées à la compression.

```typescript
class CompressionError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### Causes courantes {#common-causes-2}
- Données compressées non valides
- Échec de la décompression
- Algorithme de compression non pris en charge

### SerializationError {#serializationerror}

Erreurs pendant la sérialisation ou la désérialisation.

```typescript
class SerializationError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### Causes courantes {#common-causes-3}
- Références circulaires dans les objets
- Types de données non pris en charge
- Données sérialisées corrompues

#### Exemple {#example-6}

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

Erreurs de validation des données.

```typescript
class ValidationError extends StrataError {
  constructor(message: string, details?: unknown);
}
```

#### Causes courantes {#common-causes-4}
- Configuration non valide
- Conditions de requête non valides
- Échec de validation du schéma

### TransactionError {#transactionerror}

Erreurs liées aux transactions.

```typescript
class TransactionError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### Causes courantes {#common-causes-5}
- Conflits de transactions
- Transactions trop longues
- Échec de l’annulation

### MigrationError {#migrationerror}

Erreurs des opérations de migration.

```typescript
class MigrationError extends StrataError {
  constructor(message: string, details?: unknown);
}
```

#### Exemple {#example-7}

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

Erreurs de synchronisation.

```typescript
class SyncError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### Causes courantes {#common-causes-6}
- BroadcastChannel indisponible
- Erreur de lecture d’un message de synchronisation
- Échec de la résolution d’un conflit

## Fonctions utilitaires {#utility-functions}

### isStrataError() {#isstrataerror}

Garde de type pour les erreurs de Strata.

```typescript
function isStrataError(error: unknown): error is StrataError {
  return error instanceof StrataError;
}
```

### isQuotaError() {#isquotaerror}

Garde de type pour les erreurs de quota.

```typescript
function isQuotaError(error: unknown): boolean;
```

Renvoie `true` pour une `QuotaExceededError`, et aussi pour les erreurs de quota natives du navigateur reconnues à leur nom ou à leur message (par exemple `QuotaExceededError`, `NS_ERROR_DOM_QUOTA_REACHED`, ou un message contenant « quota »).

## Bonnes pratiques de traitement des erreurs {#error-handling-best-practices}

### 1. Traiter chaque erreur précisément {#1-specific-error-handling}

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

### 2. Se remettre d’une erreur {#2-error-recovery}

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

### 3. Journaliser les erreurs {#3-error-logging}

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

### 4. Des messages clairs pour l’utilisateur {#4-user-friendly-error-messages}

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

## Étapes suivantes {#next-steps}

- Lisez la page des [adaptateurs de stockage](../adapters/README.md)
- Voir la [référence de l’API](../README.md)