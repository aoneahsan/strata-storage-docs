---
description: "Strata Storage की हर एरर क्लास, StrataError और StorageError से लेकर कोटा, एन्क्रिप्शन और इंटीग्रिटी के एरर तक: क्रम, आम वजहें और पकड़ने का तरीक़ा।"
---

# एरर क्लास

Strata Storage में एरर संभालने और डीबग करने को आसान बनाने वाली अलग एरर क्लास हैं।

## एरर का क्रम {#error-hierarchy}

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

`StorageReadError` को छोड़कर हर एरर क्लास **सीधे** `StrataError` से निकलती है; `StorageError`, `NotFoundError` और `QuotaExceededError` जैसी क्लास के बराबर है, उनकी पैरेंट नहीं। लाइब्रेरी का कोई भी एरर पकड़ने के लिए `instanceof StrataError` इस्तेमाल करें।

## बुनियादी एरर क्लास {#base-error-classes}

### StrataError {#strataerror}

Strata के अपने सभी एरर की बुनियादी क्लास।

```typescript
class StrataError extends Error {
  constructor(message: string, code: string, details?: unknown);
  readonly name: string;
  readonly code: string;
  readonly details?: unknown;
}
```

Strata के हर एरर में एक स्ट्रिंग `code` (जैसे `'QUOTA_EXCEEDED'`, `'NOT_FOUND'`) और वैकल्पिक `details` होता है।

#### उदाहरण {#example}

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

## स्टोरेज के एरर {#storage-errors}

### StorageError {#storageerror}

स्टोरेज के कामों के आम एरर।

```typescript
class StorageError extends StrataError {
  constructor(message: string, details?: unknown);
}
```

#### आम वजहें {#common-causes}
- स्टोरेज अडैप्टर का विफल होना
- स्टोरेज का ग़लत काम
- स्टोरेज सिस्टम के आम एरर

### StorageReadError {#storagereaderror}

वैल्यू पढ़ी नहीं जा सकी। रीड विफल होने पर `get()` इसी एरर से रिजेक्ट होता है; `null` का मतलब है कि उस की पर कुछ स्टोर नहीं है।

```typescript
class StorageReadError extends StorageError {
  readonly code: 'STORAGE_READ_FAILED';
}
```

`details` में `key`, `storage` का नाम और असली वजह `cause` होती है।

### NotFoundError {#notfounderror}

माँगी गई चीज़ न मिलने पर आता है।

```typescript
class NotFoundError extends StrataError {
  constructor(key: string, details?: unknown);
}
```

#### उदाहरण {#example-1}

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

स्टोरेज का कोटा पार होने पर आता है।

```typescript
class QuotaExceededError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### उदाहरण {#example-2}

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

माँगा गया स्टोरेज अडैप्टर उपलब्ध न होने पर आता है।

```typescript
class AdapterNotAvailableError extends StrataError {
  constructor(adapterName: string, details?: unknown);
}
```

#### उदाहरण {#example-3}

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

काम का सपोर्ट न होने पर आता है।

```typescript
class NotSupportedError extends StrataError {
  constructor(operation: string, adapterName?: string, details?: unknown);
}
```

#### उदाहरण {#example-4}

```typescript
try {
  await storage.query({ /* complex query */ });
} catch (error) {
  if (error instanceof NotSupportedError) {
    console.error(error.message);
  }
}
```

## फ़ीचर के एरर {#feature-errors}

### EncryptionError {#encryptionerror}

एन्क्रिप्शन के कामों से जुड़े एरर।

```typescript
class EncryptionError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### आम वजहें {#common-causes-1}
- पासवर्ड नहीं है या ग़लत है
- एन्क्रिप्ट किया डेटा ख़राब है
- एन्क्रिप्शन एल्गोरिदम का सपोर्ट नहीं है
- Web Crypto API उपलब्ध नहीं है

#### उदाहरण {#example-5}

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

कम्प्रेशन के कामों से जुड़े एरर।

```typescript
class CompressionError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### आम वजहें {#common-causes-2}
- कम्प्रेस किया डेटा सही नहीं है
- डीकम्प्रेस नहीं हो पाया
- कम्प्रेशन एल्गोरिदम का सपोर्ट नहीं है

### SerializationError {#serializationerror}

डेटा को सीरियलाइज़ या वापस डीसीरियलाइज़ करते समय के एरर।

```typescript
class SerializationError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### आम वजहें {#common-causes-3}
- ऑब्जेक्ट में घूमकर ख़ुद पर लौटते रेफ़रेंस
- ऐसे डेटा टाइप जिनका सपोर्ट नहीं है
- सीरियलाइज़ किया डेटा ख़राब है

#### उदाहरण {#example-6}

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

डेटा की जाँच के एरर।

```typescript
class ValidationError extends StrataError {
  constructor(message: string, details?: unknown);
}
```

#### आम वजहें {#common-causes-4}
- कॉन्फ़िगरेशन सही नहीं है
- क्वेरी की शर्तें सही नहीं हैं
- स्कीमा की जाँच विफल रही

### TransactionError {#transactionerror}

ट्रांज़ैक्शन से जुड़े एरर।

```typescript
class TransactionError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### आम वजहें {#common-causes-5}
- ट्रांज़ैक्शन का टकराव
- ट्रांज़ैक्शन का समय ख़त्म होना
- रोलबैक विफल होना

### MigrationError {#migrationerror}

माइग्रेशन के कामों के एरर।

```typescript
class MigrationError extends StrataError {
  constructor(message: string, details?: unknown);
}
```

#### उदाहरण {#example-7}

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

सिंक के एरर।

```typescript
class SyncError extends StrataError {
  constructor(message?: string, details?: unknown);
}
```

#### आम वजहें {#common-causes-6}
- BroadcastChannel उपलब्ध नहीं है
- सिंक का संदेश पढ़ने में एरर
- टकराव सुलझाने में विफलता

## सहायक फ़ंक्शन {#utility-functions}

### isStrataError() {#isstrataerror}

Strata के एरर के लिए टाइप गार्ड।

```typescript
function isStrataError(error: unknown): error is StrataError {
  return error instanceof StrataError;
}
```

### isQuotaError() {#isquotaerror}

कोटा वाले एरर के लिए टाइप गार्ड।

```typescript
function isQuotaError(error: unknown): boolean;
```

`QuotaExceededError` पर `true` लौटाता है, और ब्राउज़र के अपने कोटा एरर पर भी, जिन्हें नाम या संदेश से पहचाना जाता है (जैसे `QuotaExceededError`, `NS_ERROR_DOM_QUOTA_REACHED`, या "quota" वाले संदेश)।

## एरर संभालने के अच्छे तरीक़े {#error-handling-best-practices}

### 1. हर एरर को अलग से संभालना {#1-specific-error-handling}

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

### 2. एरर के बाद संभलना {#2-error-recovery}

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

### 3. एरर लॉग करना {#3-error-logging}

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

### 4. लोगों को समझ आने वाले एरर संदेश {#4-user-friendly-error-messages}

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

## आगे क्या {#next-steps}

- [स्टोरेज अडैप्टर](../adapters/README.md) के बारे में पढ़ें
- [API रेफ़रेंस](../README.md) देखें