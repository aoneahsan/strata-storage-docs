---
description: "Cada clase de error de Strata Storage, de StrataError y StorageError a los de cuota, cifrado e integridad: jerarquía, causas comunes y cómo capturarlas."
---

# Clases de error

Strata Storage ofrece clases de error propias para manejar y depurar mejor los fallos.

## Jerarquía de errores {#error-hierarchy}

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

Todas las clases de error, salvo `StorageReadError`, extienden `StrataError` **directamente**: `StorageError` está al mismo nivel, no es la clase padre de `NotFoundError`/`QuotaExceededError`/etc. Para capturar cualquier error de la biblioteca, usa `instanceof StrataError`.

## Clases de error base {#base-error-classes}

### StrataError {#strataerror}

Clase base de todos los errores propios de Strata.

```typescript
class StrataError extends Error {
  constructor(message: string, code: string, details?: unknown);
  readonly name: string;
  readonly code: string;
  readonly details?: unknown;
}
```

Cada error de Strata lleva un `code` de texto (por ejemplo, `'QUOTA_EXCEEDED'`, `'NOT_FOUND'`) y un campo opcional `details`.

#### Ejemplo {#example}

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

## Errores de almacenamiento {#storage-errors}

### StorageError {#storageerror}

Errores generales de las operaciones de almacenamiento.

```typescript
class StorageError extends StrataError {
  constructor(message: string, details?: unknown);
}
```

#### Causas comunes {#common-causes}
- Fallos de un adaptador de almacenamiento
- Operaciones de almacenamiento no válidas
- Errores generales del sistema de almacenamiento

### StorageReadError {#storagereaderror}

No se pudo leer un valor. `get()` se rechaza con este error cuando la lectura falla; `null` significa que no hay nada guardado bajo esa clave.

```typescript
class StorageReadError extends StorageError {
  readonly code: 'STORAGE_READ_FAILED';
}
```

`details` contiene la `key`, el nombre del `storage` y la `cause` original.

### NotFoundError {#notfounderror}

Se lanza cuando no se encuentra un elemento pedido.

```typescript
class NotFoundError extends StrataError {
  constructor(key: string, details?: unknown);
}
```

#### Ejemplo {#example-1}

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

Se lanza cuando se supera la cuota de almacenamiento.

```typescript
class QuotaExceededError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### Ejemplo {#example-2}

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

Se lanza cuando un adaptador de almacenamiento pedido no está disponible.

```typescript
class AdapterNotAvailableError extends StrataError {
  constructor(adapterName: string, details?: unknown);
}
```

#### Ejemplo {#example-3}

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

Se lanza cuando una operación no está admitida.

```typescript
class NotSupportedError extends StrataError {
  constructor(operation: string, adapterName?: string, details?: unknown);
}
```

#### Ejemplo {#example-4}

```typescript
try {
  await storage.query({ /* complex query */ });
} catch (error) {
  if (error instanceof NotSupportedError) {
    console.error(error.message);
  }
}
```

## Errores de funciones {#feature-errors}

### EncryptionError {#encryptionerror}

Errores de las operaciones de cifrado.

```typescript
class EncryptionError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### Causas comunes {#common-causes-1}
- Contraseña ausente o no válida
- Datos cifrados dañados
- Algoritmo de cifrado no admitido
- API Web Crypto no disponible

#### Ejemplo {#example-5}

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

Errores de las operaciones de compresión.

```typescript
class CompressionError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### Causas comunes {#common-causes-2}
- Datos comprimidos no válidos
- Fallos al descomprimir
- Algoritmo de compresión no admitido

### SerializationError {#serializationerror}

Errores al serializar o deserializar datos.

```typescript
class SerializationError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### Causas comunes {#common-causes-3}
- Referencias circulares en objetos
- Tipos de datos no admitidos
- Datos serializados dañados

#### Ejemplo {#example-6}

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

Errores de validación de datos.

```typescript
class ValidationError extends StrataError {
  constructor(message: string, details?: unknown);
}
```

#### Causas comunes {#common-causes-4}
- Configuración no válida
- Condiciones de consulta no válidas
- Fallos en la validación del esquema

### TransactionError {#transactionerror}

Errores relacionados con transacciones.

```typescript
class TransactionError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### Causas comunes {#common-causes-5}
- Conflictos entre transacciones
- Tiempo agotado en una transacción
- Fallos al revertir

### MigrationError {#migrationerror}

Errores de las operaciones de migración.

```typescript
class MigrationError extends StrataError {
  constructor(message: string, details?: unknown);
}
```

#### Ejemplo {#example-7}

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

Errores de sincronización.

```typescript
class SyncError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### Causas comunes {#common-causes-6}
- BroadcastChannel no disponible
- Errores al interpretar mensajes de sincronización
- Fallos al resolver conflictos

## Funciones de utilidad {#utility-functions}

### isStrataError() {#isstrataerror}

Type guard para errores de Strata.

```typescript
function isStrataError(error: unknown): error is StrataError {
  return error instanceof StrataError;
}
```

### isQuotaError() {#isquotaerror}

Type guard para errores de cuota.

```typescript
function isQuotaError(error: unknown): boolean;
```

Devuelve `true` para un `QuotaExceededError` y también para los errores de cuota nativos del navegador, que reconoce por el nombre o el mensaje (por ejemplo, `QuotaExceededError`, `NS_ERROR_DOM_QUOTA_REACHED` o mensajes que contienen "quota").

## Buenas prácticas para manejar errores {#error-handling-best-practices}

### 1. Manejo de errores específicos {#1-specific-error-handling}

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

### 2. Recuperación de errores {#2-error-recovery}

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

### 3. Registro de errores {#3-error-logging}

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

### 4. Mensajes de error claros para el usuario {#4-user-friendly-error-messages}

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

## Siguientes pasos {#next-steps}

- Lee sobre los [adaptadores de almacenamiento](../adapters/README.md)
- Consulta la [referencia de la API](../README.md)