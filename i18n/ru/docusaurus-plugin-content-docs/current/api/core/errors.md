---
description: "Все классы ошибок Strata Storage, от StrataError и StorageError до ошибок квоты, шифрования и целостности: иерархия, частые причины и как их перехватить."
---

# Классы ошибок

В Strata Storage есть собственные классы ошибок, с которыми проще обрабатывать сбои и отлаживать код.

## Иерархия ошибок {#error-hierarchy}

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

Все классы ошибок, кроме `StorageReadError`, наследуют `StrataError` **напрямую**: `StorageError` стоит рядом с `NotFoundError`, `QuotaExceededError` и остальными, а не над ними. Чтобы поймать любую ошибку библиотеки, проверяйте `instanceof StrataError`.

## Базовые классы ошибок {#base-error-classes}

### StrataError {#strataerror}

Базовый класс для всех ошибок Strata.

```typescript
class StrataError extends Error {
  constructor(message: string, code: string, details?: unknown);
  readonly name: string;
  readonly code: string;
  readonly details?: unknown;
}
```

У каждой ошибки Strata есть строковый `code` (например, `'QUOTA_EXCEEDED'`, `'NOT_FOUND'`) и необязательные данные `details`.

#### Пример {#example}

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

## Ошибки хранилища {#storage-errors}

### StorageError {#storageerror}

Общие ошибки операций с хранилищем.

```typescript
class StorageError extends StrataError {
  constructor(message: string, details?: unknown);
}
```

#### Частые причины {#common-causes}
- Сбои адаптера хранилища
- Недопустимые операции с хранилищем
- Общие ошибки системы хранения

### StorageReadError {#storagereaderror}

Значение не удалось прочитать. При неудачном чтении `get()` завершается этой ошибкой; `null` означает, что под этим ключом ничего не сохранено.

```typescript
class StorageReadError extends StorageError {
  readonly code: 'STORAGE_READ_FAILED';
}
```

В `details` лежат `key`, имя хранилища `storage` и исходная причина `cause`.

### NotFoundError {#notfounderror}

Выбрасывается, когда запрошенный элемент не найден.

```typescript
class NotFoundError extends StrataError {
  constructor(key: string, details?: unknown);
}
```

#### Пример {#example-1}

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

Выбрасывается, когда превышена квота хранилища.

```typescript
class QuotaExceededError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### Пример {#example-2}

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

Выбрасывается, когда запрошенный адаптер хранилища недоступен.

```typescript
class AdapterNotAvailableError extends StrataError {
  constructor(adapterName: string, details?: unknown);
}
```

#### Пример {#example-3}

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

Выбрасывается, когда операция не поддерживается.

```typescript
class NotSupportedError extends StrataError {
  constructor(operation: string, adapterName?: string, details?: unknown);
}
```

#### Пример {#example-4}

```typescript
try {
  await storage.query({ /* complex query */ });
} catch (error) {
  if (error instanceof NotSupportedError) {
    console.error(error.message);
  }
}
```

## Ошибки возможностей {#feature-errors}

### EncryptionError {#encryptionerror}

Ошибки операций шифрования.

```typescript
class EncryptionError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### Частые причины {#common-causes-1}
- Пароль не задан или неверен
- Повреждённые зашифрованные данные
- Неподдерживаемый алгоритм шифрования
- Web Crypto API недоступен

#### Пример {#example-5}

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

Ошибки операций сжатия.

```typescript
class CompressionError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### Частые причины {#common-causes-2}
- Недопустимые сжатые данные
- Сбой распаковки
- Неподдерживаемый алгоритм сжатия

### SerializationError {#serializationerror}

Ошибки при сериализации и десериализации данных.

```typescript
class SerializationError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### Частые причины {#common-causes-3}
- Циклические ссылки в объектах
- Неподдерживаемые типы данных
- Повреждённые сериализованные данные

#### Пример {#example-6}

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

Ошибки проверки данных.

```typescript
class ValidationError extends StrataError {
  constructor(message: string, details?: unknown);
}
```

#### Частые причины {#common-causes-4}
- Недопустимая конфигурация
- Недопустимые условия запроса
- Несоответствие схеме

### TransactionError {#transactionerror}

Ошибки транзакций.

```typescript
class TransactionError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### Частые причины {#common-causes-5}
- Конфликты транзакций
- Истекло время транзакции
- Сбой отката

### MigrationError {#migrationerror}

Ошибки операций миграции.

```typescript
class MigrationError extends StrataError {
  constructor(message: string, details?: unknown);
}
```

#### Пример {#example-7}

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

Ошибки синхронизации.

```typescript
class SyncError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### Частые причины {#common-causes-6}
- BroadcastChannel недоступен
- Не удалось разобрать сообщение синхронизации
- Не удалось разрешить конфликт

## Вспомогательные функции {#utility-functions}

### isStrataError() {#isstrataerror}

Проверка типа для ошибок Strata.

```typescript
function isStrataError(error: unknown): error is StrataError {
  return error instanceof StrataError;
}
```

### isQuotaError() {#isquotaerror}

Проверка типа для ошибок квоты.

```typescript
function isQuotaError(error: unknown): boolean;
```

Возвращает `true` для `QuotaExceededError`, а также для нативных ошибок квоты браузера, которые определяются по имени или сообщению (например, `QuotaExceededError`, `NS_ERROR_DOM_QUOTA_REACHED` или сообщения со словом «quota»).

## Рекомендации по обработке ошибок {#error-handling-best-practices}

### 1. Обработка конкретных ошибок {#1-specific-error-handling}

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

### 2. Восстановление после ошибки {#2-error-recovery}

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

### 3. Запись ошибок в журнал {#3-error-logging}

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

### 4. Понятные сообщения для пользователя {#4-user-friendly-error-messages}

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

## Что дальше {#next-steps}

- Прочитайте об [адаптерах хранилищ](../adapters/README.md)
- Откройте [справочник API](../README.md)