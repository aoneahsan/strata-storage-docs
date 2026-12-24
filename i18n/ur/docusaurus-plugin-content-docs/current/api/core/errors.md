---
description: "Strata Storage کی ہر ایرر کلاس، StrataError اور StorageError سے لے کر کوٹے، انکرپشن اور سالمیت کے ایررز تک: ترتیب، عام وجوہات اور پکڑنے کا طریقہ۔"
---

# ایرر کلاسز

Strata Storage میں ایررز سنبھالنے اور ڈی بگ کرنے میں آسانی کے لیے الگ ایرر کلاسز ہیں۔

## ایررز کی ترتیب {#error-hierarchy}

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

`StorageReadError` کے سوا ہر ایرر کلاس **براہِ راست** `StrataError` سے نکلتی ہے؛ `StorageError`، `NotFoundError` اور `QuotaExceededError` جیسی کلاسز کے برابر ہے، ان کی پیرنٹ نہیں۔ لائبریری کا کوئی بھی ایرر پکڑنے کے لیے `instanceof StrataError` استعمال کریں۔

## بنیادی ایرر کلاسز {#base-error-classes}

### StrataError {#strataerror}

Strata کے اپنے تمام ایررز کی بنیادی کلاس۔

```typescript
class StrataError extends Error {
  constructor(message: string, code: string, details?: unknown);
  readonly name: string;
  readonly code: string;
  readonly details?: unknown;
}
```

Strata کے ہر ایرر میں ایک سٹرنگ `code` (مثلاً `'QUOTA_EXCEEDED'`، `'NOT_FOUND'`) اور اختیاری `details` ہوتا ہے۔

#### مثال {#example}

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

## اسٹوریج کے ایررز {#storage-errors}

### StorageError {#storageerror}

اسٹوریج کے کاموں کے عام ایررز۔

```typescript
class StorageError extends StrataError {
  constructor(message: string, details?: unknown);
}
```

#### عام وجوہات {#common-causes}
- اسٹوریج اڈاپٹر کی ناکامی
- اسٹوریج کا غلط کام
- اسٹوریج سسٹم کے عام ایررز

### StorageReadError {#storagereaderror}

ویلیو پڑھی نہیں جا سکی۔ ریڈ ناکام ہونے پر `get()` اسی ایرر سے ریجیکٹ ہوتا ہے؛ `null` کا مطلب ہے کہ اس کی پر کچھ محفوظ نہیں ہے۔

```typescript
class StorageReadError extends StorageError {
  readonly code: 'STORAGE_READ_FAILED';
}
```

`details` میں `key`، `storage` کا نام اور اصل وجہ `cause` ہوتی ہے۔

### NotFoundError {#notfounderror}

مانگی ہوئی چیز نہ ملنے پر آتا ہے۔

```typescript
class NotFoundError extends StrataError {
  constructor(key: string, details?: unknown);
}
```

#### مثال {#example-1}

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

اسٹوریج کا کوٹہ پار ہونے پر آتا ہے۔

```typescript
class QuotaExceededError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### مثال {#example-2}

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

مانگا ہوا اسٹوریج اڈاپٹر دستیاب نہ ہونے پر آتا ہے۔

```typescript
class AdapterNotAvailableError extends StrataError {
  constructor(adapterName: string, details?: unknown);
}
```

#### مثال {#example-3}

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

کام کی سپورٹ نہ ہونے پر آتا ہے۔

```typescript
class NotSupportedError extends StrataError {
  constructor(operation: string, adapterName?: string, details?: unknown);
}
```

#### مثال {#example-4}

```typescript
try {
  await storage.query({ /* complex query */ });
} catch (error) {
  if (error instanceof NotSupportedError) {
    console.error(error.message);
  }
}
```

## خصوصیات کے ایررز {#feature-errors}

### EncryptionError {#encryptionerror}

انکرپشن کے کاموں سے متعلق ایررز۔

```typescript
class EncryptionError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### عام وجوہات {#common-causes-1}
- پاس ورڈ نہیں ہے یا غلط ہے
- انکرپٹ کیا ہوا ڈیٹا خراب ہے
- انکرپشن الگورتھم کی سپورٹ نہیں ہے
- Web Crypto API دستیاب نہیں ہے

#### مثال {#example-5}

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

کمپریشن کے کاموں سے متعلق ایررز۔

```typescript
class CompressionError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### عام وجوہات {#common-causes-2}
- کمپریس کیا ہوا ڈیٹا درست نہیں ہے
- ڈی کمپریس نہیں ہو سکا
- کمپریشن الگورتھم کی سپورٹ نہیں ہے

### SerializationError {#serializationerror}

ڈیٹا کو سیریلائز یا واپس ڈی سیریلائز کرتے وقت کے ایررز۔

```typescript
class SerializationError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### عام وجوہات {#common-causes-3}
- آبجیکٹس میں دائروی حوالے
- ایسی ڈیٹا ٹائپس جن کی سپورٹ نہیں ہے
- سیریلائز کیا ہوا ڈیٹا خراب ہے

#### مثال {#example-6}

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

ڈیٹا کی جانچ کے ایررز۔

```typescript
class ValidationError extends StrataError {
  constructor(message: string, details?: unknown);
}
```

#### عام وجوہات {#common-causes-4}
- کنفیگریشن درست نہیں ہے
- کوئری کی شرطیں درست نہیں ہیں
- اسکیما کی جانچ ناکام رہی

### TransactionError {#transactionerror}

ٹرانزیکشنز سے متعلق ایررز۔

```typescript
class TransactionError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### عام وجوہات {#common-causes-5}
- ٹرانزیکشنز کا ٹکراؤ
- ٹرانزیکشن کا وقت ختم ہونا
- رول بیک کی ناکامی

### MigrationError {#migrationerror}

مائیگریشن کے کاموں کے ایررز۔

```typescript
class MigrationError extends StrataError {
  constructor(message: string, details?: unknown);
}
```

#### مثال {#example-7}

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

سنک کے ایررز۔

```typescript
class SyncError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### عام وجوہات {#common-causes-6}
- BroadcastChannel دستیاب نہیں ہے
- سنک کا پیغام پڑھنے میں ایرر
- ٹکراؤ حل کرنے میں ناکامی

## مددگار فنکشنز {#utility-functions}

### isStrataError()‎ {#isstrataerror}

Strata کے ایررز کے لیے ٹائپ گارڈ۔

```typescript
function isStrataError(error: unknown): error is StrataError {
  return error instanceof StrataError;
}
```

### isQuotaError()‎ {#isquotaerror}

کوٹے کے ایررز کے لیے ٹائپ گارڈ۔

```typescript
function isQuotaError(error: unknown): boolean;
```

`QuotaExceededError` پر `true` لوٹاتا ہے، اور براؤزر کے اپنے کوٹے کے ایررز پر بھی، جنہیں نام یا پیغام سے پہچانا جاتا ہے (مثلاً `QuotaExceededError`، `NS_ERROR_DOM_QUOTA_REACHED`، یا “quota” والے پیغام)۔

## ایررز سنبھالنے کے اچھے طریقے {#error-handling-best-practices}

### 1. ہر ایرر کو الگ سنبھالنا {#1-specific-error-handling}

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

### 2. ایرر کے بعد ریکوری {#2-error-recovery}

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

### 3. ایررز لاگ کرنا {#3-error-logging}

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

### 4. لوگوں کو سمجھ آنے والے ایرر پیغام {#4-user-friendly-error-messages}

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

## آگے کیا {#next-steps}

- [اسٹوریج اڈاپٹرز](../adapters/README.md) کے بارے میں پڑھیں
- [API حوالہ](../README.md) دیکھیں