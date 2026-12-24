---
description: "Strata Storage のすべてのエラークラス。StrataError と StorageError から、容量、暗号化、整合性のエラーまで：階層、よくある原因、捕捉の方法。"
---

# エラークラス

Strata Storage には、エラー処理とデバッグをしやすくする独自のエラークラスがあります。

## エラーの階層 {#error-hierarchy}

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

`StorageReadError` を除くすべてのエラークラスは、`StrataError` を**直接**継承します。`StorageError` は `NotFoundError` や `QuotaExceededError` などと並ぶ関係で、親ではありません。ライブラリのエラーをすべて捕捉するには `instanceof StrataError` を使ってください。

## 基本のエラークラス {#base-error-classes}

### StrataError {#strataerror}

Strata に固有のすべてのエラーの基本クラスです。

```typescript
class StrataError extends Error {
  constructor(message: string, code: string, details?: unknown);
  readonly name: string;
  readonly code: string;
  readonly details?: unknown;
}
```

Strata のどのエラーも、文字列の `code`（例：`'QUOTA_EXCEEDED'`、`'NOT_FOUND'`）と、任意の `details` を持ちます。

#### 例 {#example}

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

## ストレージのエラー {#storage-errors}

### StorageError {#storageerror}

ストレージ操作全般のエラーです。

```typescript
class StorageError extends StrataError {
  constructor(message: string, details?: unknown);
}
```

#### よくある原因 {#common-causes}
- ストレージアダプターの失敗
- 無効なストレージ操作
- ストレージシステム全般のエラー

### StorageReadError {#storagereaderror}

値を読めませんでした。読み取りに失敗すると、`get()` はこのエラーで拒否されます。`null` は、そのキーに何も保存されていないという意味です。

```typescript
class StorageReadError extends StorageError {
  readonly code: 'STORAGE_READ_FAILED';
}
```

`details` には、`key`、`storage` の名前、元になった `cause` が入ります。

### NotFoundError {#notfounderror}

求めた項目が見つからないときに投げられます。

```typescript
class NotFoundError extends StrataError {
  constructor(key: string, details?: unknown);
}
```

#### 例 {#example-1}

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

ストレージの容量の上限を超えたときに投げられます。

```typescript
class QuotaExceededError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### 例 {#example-2}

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

求めたストレージアダプターが使えないときに投げられます。

```typescript
class AdapterNotAvailableError extends StrataError {
  constructor(adapterName: string, details?: unknown);
}
```

#### 例 {#example-3}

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

操作に対応していないときに投げられます。

```typescript
class NotSupportedError extends StrataError {
  constructor(operation: string, adapterName?: string, details?: unknown);
}
```

#### 例 {#example-4}

```typescript
try {
  await storage.query({ /* complex query */ });
} catch (error) {
  if (error instanceof NotSupportedError) {
    console.error(error.message);
  }
}
```

## 機能のエラー {#feature-errors}

### EncryptionError {#encryptionerror}

暗号化の操作に関するエラーです。

```typescript
class EncryptionError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### よくある原因 {#common-causes-1}
- パスワードがない、または無効
- 暗号化されたデータの破損
- 対応していない暗号化アルゴリズム
- Web Crypto API が使えない

#### 例 {#example-5}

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

圧縮の操作に関するエラーです。

```typescript
class CompressionError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### よくある原因 {#common-causes-2}
- 無効な圧縮データ
- 展開の失敗
- 対応していない圧縮アルゴリズム

### SerializationError {#serializationerror}

データのシリアライズとデシリアライズ中のエラーです。

```typescript
class SerializationError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### よくある原因 {#common-causes-3}
- オブジェクトの循環参照
- 対応していないデータ型
- シリアライズされたデータの破損

#### 例 {#example-6}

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

データの検証エラーです。

```typescript
class ValidationError extends StrataError {
  constructor(message: string, details?: unknown);
}
```

#### よくある原因 {#common-causes-4}
- 無効な設定
- 無効なクエリ条件
- スキーマの検証の失敗

### TransactionError {#transactionerror}

トランザクションに関するエラーです。

```typescript
class TransactionError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### よくある原因 {#common-causes-5}
- トランザクションの競合
- トランザクションのタイムアウト
- ロールバックの失敗

### MigrationError {#migrationerror}

移行の操作のエラーです。

```typescript
class MigrationError extends StrataError {
  constructor(message: string, details?: unknown);
}
```

#### 例 {#example-7}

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

同期のエラーです。

```typescript
class SyncError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### よくある原因 {#common-causes-6}
- BroadcastChannel が使えない
- 同期メッセージの解析エラー
- 競合の解決の失敗

## ユーティリティ関数 {#utility-functions}

### isStrataError() {#isstrataerror}

Strata のエラーを判定する型ガードです。

```typescript
function isStrataError(error: unknown): error is StrataError {
  return error instanceof StrataError;
}
```

### isQuotaError() {#isquotaerror}

容量のエラーを判定する型ガードです。

```typescript
function isQuotaError(error: unknown): boolean;
```

`QuotaExceededError` に対して `true` を返します。名前やメッセージで見分けたブラウザー自身の容量エラー（例：`QuotaExceededError`、`NS_ERROR_DOM_QUOTA_REACHED`、または "quota" を含むメッセージ）にも `true` を返します。

## エラー処理のベストプラクティス {#error-handling-best-practices}

### 1. エラーごとの処理 {#1-specific-error-handling}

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

### 2. エラーからの復旧 {#2-error-recovery}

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

### 3. エラーのログ {#3-error-logging}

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

### 4. ユーザーに伝わるエラーメッセージ {#4-user-friendly-error-messages}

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

## 次のステップ {#next-steps}

- [ストレージアダプター](../adapters/README.md)について読む
- [API リファレンス](../README.md)を見る