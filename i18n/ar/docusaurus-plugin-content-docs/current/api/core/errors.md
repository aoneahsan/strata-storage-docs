---
description: "كل فئة أخطاء في Strata Storage، من StrataError وStorageError إلى أخطاء الحصة والتشفير والسلامة: التسلسل والأسباب الشائعة وكيفية الالتقاط."
---

# فئات الأخطاء

يوفر Strata Storage فئات أخطاء خاصة لتسهيل معالجة الأخطاء وتصحيحها.

## تسلسل الأخطاء {#error-hierarchy}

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

ترث كل فئات الأخطاء عدا `StorageReadError` من `StrataError` **مباشرة**؛ فـ `StorageError` أخت لـ `NotFoundError` و`QuotaExceededError` وغيرهما، لا أصل لها. لالتقاط أي خطأ من المكتبة تُستخدم `instanceof StrataError`.

## فئات الأخطاء الأساسية {#base-error-classes}

### StrataError {#strataerror}

الفئة الأساسية لكل الأخطاء الخاصة بـ Strata.

```typescript
class StrataError extends Error {
  constructor(message: string, code: string, details?: unknown);
  readonly name: string;
  readonly code: string;
  readonly details?: unknown;
}
```

يحمل كل خطأ في Strata رمزًا نصيًا `code` (مثل `'QUOTA_EXCEEDED'` و`'NOT_FOUND'`) وتفاصيل اختيارية في `details`.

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

## أخطاء التخزين {#storage-errors}

### StorageError {#storageerror}

أخطاء عامة في عمليات التخزين.

```typescript
class StorageError extends StrataError {
  constructor(message: string, details?: unknown);
}
```

#### أسباب شائعة {#common-causes}
- فشل محوّل التخزين
- عمليات تخزين غير صالحة
- أخطاء عامة في نظام التخزين

### StorageReadError {#storagereaderror}

تعذرت قراءة قيمة. ترفض `get()` بهذا الخطأ عند فشل القراءة؛ وتعني `null` أنه لا شيء مخزّن تحت ذلك المفتاح.

```typescript
class StorageReadError extends StorageError {
  readonly code: 'STORAGE_READ_FAILED';
}
```

تحمل `details` المفتاح `key` واسم `storage` والسبب الأصلي `cause`.

### NotFoundError {#notfounderror}

يُرمى عندما لا يُعثر على العنصر المطلوب.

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

يُرمى عند تجاوز حصة التخزين.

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

يُرمى عندما لا يتوفر محوّل التخزين المطلوب.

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

يُرمى عندما تكون العملية غير مدعومة.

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

## أخطاء الميزات {#feature-errors}

### EncryptionError {#encryptionerror}

أخطاء تتعلق بعمليات التشفير.

```typescript
class EncryptionError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### أسباب شائعة {#common-causes-1}
- كلمة مرور مفقودة أو غير صالحة
- بيانات مشفّرة تالفة
- خوارزمية تشفير غير مدعومة
- Web Crypto API غير متاحة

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

أخطاء تتعلق بعمليات الضغط.

```typescript
class CompressionError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### أسباب شائعة {#common-causes-2}
- بيانات مضغوطة غير صالحة
- فشل فك الضغط
- خوارزمية ضغط غير مدعومة

### SerializationError {#serializationerror}

أخطاء أثناء تحويل البيانات إلى نص أو إعادة بنائها.

```typescript
class SerializationError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### أسباب شائعة {#common-causes-3}
- مراجع دائرية في الكائنات
- أنواع بيانات غير مدعومة
- بيانات محوّلة تالفة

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

أخطاء التحقق من البيانات.

```typescript
class ValidationError extends StrataError {
  constructor(message: string, details?: unknown);
}
```

#### أسباب شائعة {#common-causes-4}
- إعدادات غير صالحة
- شروط استعلام غير صالحة
- فشل التحقق من المخطط

### TransactionError {#transactionerror}

أخطاء تتعلق بالمعاملات.

```typescript
class TransactionError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### أسباب شائعة {#common-causes-5}
- تعارض المعاملات
- انتهاء مهلة المعاملات
- فشل التراجع

### MigrationError {#migrationerror}

أخطاء عمليات الترحيل.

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

أخطاء المزامنة.

```typescript
class SyncError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### أسباب شائعة {#common-causes-6}
- BroadcastChannel غير متاحة
- أخطاء تحليل رسائل المزامنة
- فشل حل التعارض

## الدوال المساعدة {#utility-functions}

### isStrataError()‎ {#isstrataerror}

حارس نوع لأخطاء Strata.

```typescript
function isStrataError(error: unknown): error is StrataError {
  return error instanceof StrataError;
}
```

### isQuotaError()‎ {#isquotaerror}

حارس نوع لأخطاء الحصة.

```typescript
function isQuotaError(error: unknown): boolean;
```

تعيد `true` لخطأ `QuotaExceededError`، وكذلك لأخطاء الحصة الأصلية في المتصفح المكتشفة من الاسم أو الرسالة (مثل `QuotaExceededError` أو `NS_ERROR_DOM_QUOTA_REACHED` أو الرسائل التي تحوي "quota").

## أفضل الممارسات لمعالجة الأخطاء {#error-handling-best-practices}

### 1. معالجة كل خطأ على حدة {#1-specific-error-handling}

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

### 2. التعافي من الأخطاء {#2-error-recovery}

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

### 3. تسجيل الأخطاء {#3-error-logging}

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

### 4. رسائل خطأ واضحة للمستخدم {#4-user-friendly-error-messages}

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

## الخطوات التالية {#next-steps}

- القراءة عن [محوّلات التخزين](../adapters/README.md)
- الاطلاع على [مرجع API](../README.md)