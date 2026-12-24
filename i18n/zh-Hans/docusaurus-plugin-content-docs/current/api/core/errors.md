---
description: "Strata Storage 的每个错误类，从 StrataError、StorageError 到配额、加密和完整性错误：层次结构、常见原因和捕获方法。"
---

# 错误类

Strata Storage 提供自定义错误类，方便处理错误和调试。

## 错误层次结构 {#error-hierarchy}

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

除 `StorageReadError` 外，每个错误类都**直接**继承 `StrataError`；`StorageError` 与 `NotFoundError`/`QuotaExceededError` 等是同级，而不是它们的父类。要捕获这个库的任何错误，请使用 `instanceof StrataError`。

## 基础错误类 {#base-error-classes}

### StrataError {#strataerror}

Strata 所有错误的基类。

```typescript
class StrataError extends Error {
  constructor(message: string, code: string, details?: unknown);
  readonly name: string;
  readonly code: string;
  readonly details?: unknown;
}
```

每个 Strata 错误都带有字符串 `code`（例如 `'QUOTA_EXCEEDED'`、`'NOT_FOUND'`）和可选的 `details` 内容。

#### 示例 {#example}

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

## 存储错误 {#storage-errors}

### StorageError {#storageerror}

一般的存储操作错误。

```typescript
class StorageError extends StrataError {
  constructor(message: string, details?: unknown);
}
```

#### 常见原因 {#common-causes}
- 存储适配器失败
- 无效的存储操作
- 一般的存储系统错误

### StorageReadError {#storagereaderror}

无法读取某个值。读取失败时 `get()` 会以它拒绝；`null` 表示该键下什么都没存。

```typescript
class StorageReadError extends StorageError {
  readonly code: 'STORAGE_READ_FAILED';
}
```

`details` 包含 `key`、`storage` 名称和底层的 `cause`。

### NotFoundError {#notfounderror}

找不到请求的条目时抛出。

```typescript
class NotFoundError extends StrataError {
  constructor(key: string, details?: unknown);
}
```

#### 示例 {#example-1}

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

超出存储配额时抛出。

```typescript
class QuotaExceededError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### 示例 {#example-2}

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

请求的存储适配器不可用时抛出。

```typescript
class AdapterNotAvailableError extends StrataError {
  constructor(adapterName: string, details?: unknown);
}
```

#### 示例 {#example-3}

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

操作不受支持时抛出。

```typescript
class NotSupportedError extends StrataError {
  constructor(operation: string, adapterName?: string, details?: unknown);
}
```

#### 示例 {#example-4}

```typescript
try {
  await storage.query({ /* complex query */ });
} catch (error) {
  if (error instanceof NotSupportedError) {
    console.error(error.message);
  }
}
```

## 功能错误 {#feature-errors}

### EncryptionError {#encryptionerror}

与加密操作有关的错误。

```typescript
class EncryptionError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### 常见原因 {#common-causes-1}
- 缺少密码或密码无效
- 加密数据已损坏
- 不支持的加密算法
- Web Crypto API 不可用

#### 示例 {#example-5}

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

与压缩操作有关的错误。

```typescript
class CompressionError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### 常见原因 {#common-causes-2}
- 无效的压缩数据
- 解压缩失败
- 不支持的压缩算法

### SerializationError {#serializationerror}

数据序列化或反序列化时的错误。

```typescript
class SerializationError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### 常见原因 {#common-causes-3}
- 对象中存在循环引用
- 不支持的数据类型
- 序列化数据已损坏

#### 示例 {#example-6}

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

数据校验错误。

```typescript
class ValidationError extends StrataError {
  constructor(message: string, details?: unknown);
}
```

#### 常见原因 {#common-causes-4}
- 无效的配置
- 无效的查询条件
- 模式校验失败

### TransactionError {#transactionerror}

与事务有关的错误。

```typescript
class TransactionError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### 常见原因 {#common-causes-5}
- 事务冲突
- 事务超时
- 回滚失败

### MigrationError {#migrationerror}

迁移操作的错误。

```typescript
class MigrationError extends StrataError {
  constructor(message: string, details?: unknown);
}
```

#### 示例 {#example-7}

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

同步错误。

```typescript
class SyncError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### 常见原因 {#common-causes-6}
- BroadcastChannel 不可用
- 同步消息解析错误
- 冲突处理失败

## 工具函数 {#utility-functions}

### isStrataError() {#isstrataerror}

判断是否为 Strata 错误的类型守卫。

```typescript
function isStrataError(error: unknown): error is StrataError {
  return error instanceof StrataError;
}
```

### isQuotaError() {#isquotaerror}

判断是否为配额错误的类型守卫。

```typescript
function isQuotaError(error: unknown): boolean;
```

对 `QuotaExceededError` 返回 `true`；对按名称或消息识别出的浏览器原生配额错误也返回 `true`（例如 `QuotaExceededError`、`NS_ERROR_DOM_QUOTA_REACHED`，或包含 "quota" 的消息）。

## 处理错误的最佳实践 {#error-handling-best-practices}

### 1. 按类型处理错误 {#1-specific-error-handling}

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

### 2. 错误恢复 {#2-error-recovery}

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

### 3. 记录错误 {#3-error-logging}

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

### 4. 对用户友好的错误消息 {#4-user-friendly-error-messages}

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

## 接下来 {#next-steps}

- 了解[存储适配器](../adapters/README.md)
- 查看 [API 参考](../README.md)