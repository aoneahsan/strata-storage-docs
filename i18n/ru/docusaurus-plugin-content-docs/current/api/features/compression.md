---
description: "API сжатия Strata Storage: встроенный кодек LZ, общее сжатие и сжатие отдельного вызова, CompressionConfig с порогом и методы, которые его применяют."
---

# API сжатия

Автоматическое сжатие данных, чтобы они занимали меньше места и работали быстрее.

## Обзор {#overview}

В Strata Storage встроено сжатие: реализация алгоритма LZ-string на чистом JavaScript. Большие объекты занимают меньше места, а работа остаётся быстрой.

## Конфигурация {#configuration}

### Общее сжатие {#global-compression}

Включите сжатие для всех данных:

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 1024 // Only compress data larger than 1KB
  }
});

// All large objects are now automatically compressed
await storage.set('largeData', bigObject);
```

### Сжатие для отдельной операции {#per-operation-compression}

Сжимайте выбранные значения:

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ compression: { enabled: true } });

// Skip compression for a specific value.
await storage.set('small', 'value', { compress: false });

// Allow compression for a specific value when it reduces size.
await storage.set('large', bigObject, {
  compress: true
});
```

Флаг операции управляет уже настроенным компрессором. Если у экземпляра нет `compression.enabled: true`, то `compress: true` его не создаст.

## Справочник API {#api-reference}

### CompressionConfig {#compressionconfig}

Опции конфигурации сжатия:

```typescript
interface CompressionConfig {
  enabled?: boolean; // Enable/disable compression
  threshold?: number; // Minimum size in bytes to compress (default: 1024)
  algorithm?: 'lz'; // Compression algorithm (only the bundled zero-dependency LZ codec is implemented)
}
```

### SetOptions.compress {#setoptionscompress}

Флаг сжатия для отдельной операции:

```typescript
interface SetOptions {
  compress?: boolean; // Override global compression setting
  // ... other options
}
```

## Методы {#methods}

### Автоматическое сжатие и распаковка {#automatic-compressiondecompression}

Сжатие и распаковка происходят автоматически:

```typescript
// Data is compressed when stored
await storage.set('data', largeObject, { compress: true });

// Data is decompressed when retrieved
const data = await storage.get('data'); // Returns original object
```

### Сжатие вручную {#manual-compression}

Используйте экспортируемый класс `CompressionManager` напрямую. Его методы `compress`/`decompress` асинхронные; `compress()` возвращает объект `CompressedData` или исходное значение, если оно меньше порога или не стало бы меньше:

```typescript
import { CompressionManager } from 'strata-storage';

const manager = new CompressionManager({ threshold: 1024 });
const data = 'Large string data...'.repeat(1000);

// Compress -> CompressedData | original value
const compressed = await manager.compress(data);

if (manager.isCompressedData(compressed)) {
  console.log(`Original: ${compressed.originalSize} bytes`);
  console.log(`Compressed: ${compressed.compressedSize} bytes`);

  // Decompress -> original value
  const decompressed = await manager.decompress(compressed);
  console.log(decompressed === data); // true
}
```

### Просмотр результата сжатия {#inspect-compression-results}

`CompressionManager` сообщает, сжалось ли значение и насколько:

```typescript
import { CompressionManager } from 'strata-storage';

const manager = new CompressionManager({ threshold: 1024 });
const result = await manager.compress(largeObject);

if (manager.isCompressedData(result)) {
  console.log(result.originalSize); // Size before compression (bytes)
  console.log(result.compressedSize); // Size after compression (bytes)
  console.log(manager.getCompressionRatio(result)); // e.g. 0.3
  console.log(manager.getSavingsPercentage(result)); // e.g. 70
}
```

## Примеры {#examples}

### Простое сжатие {#basic-compression}

```typescript
const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 1024 // Compress data > 1KB
  }
});

// Small data - not compressed
await storage.set('small', 'Hello'); // 5 bytes, not compressed

// Large data - compressed
await storage.set('large', 'x'.repeat(2000), {
  compress: true
}); // 2000 bytes, compressed
```

### Выборочное сжатие {#selective-compression}

```typescript
const storage = defineStorage({ compression: { enabled: true } });

// Skip a small value deliberately.
await storage.set('config', { theme: 'dark', lang: 'en' }, { compress: false });

// Ask the configured compressor to examine larger values.
await storage.set('article', longArticleText, { compress: true });
await storage.set('logs', largeLogArray, { compress: true });
```

Если сжатие не уменьшит размер, компрессор может оставить данные как есть.

### Сжатие вместе с шифрованием {#compression-with-encryption}

Если настроено и то и другое, сжатие выполняется до шифрования. Передавайте пароль во время работы приложения: из вашей системы аутентификации или как секрет, введённый пользователем. Не вшивайте его в бандл для браузера и не храните рядом с зашифрованным значением.

```typescript
function createPrivateStorage(encryptionPassword: string) {
  return defineStorage({
    compression: { enabled: true, threshold: 512 },
    encryption: { enabled: true, password: encryptionPassword },
  });
}
```

### Выбор порога {#choosing-a-threshold}

Порог задаётся при создании экземпляра хранилища. Проверьте типичные значения на целевых устройствах и выберите порог, при котором мелкие записи не сжимаются. `navigator.storage.estimate()` сообщает примерный бюджет хранилища для источника; надёжной ёмкости `localStorage` или идеального порога сжатия он не определяет.

### Измерение сжатия {#compression-measurement}

Измерьте типичное значение через экспортируемый менеджер. Он покажет результат кодека на этом образце; это не измерение полной записи через адаптер и не оценка всех значений экземпляра.

```typescript
import { CompressionManager } from 'strata-storage';

const sample = { entries: Array.from({ length: 100 }, () => 'repeated text') };
const compressor = new CompressionManager({ threshold: 1024 });
const start = performance.now();
const result = await compressor.compress(sample);
const elapsedMs = performance.now() - start;

if (compressor.isCompressedData(result)) {
  console.log({
    originalBytes: result.originalSize,
    compressedBytes: result.compressedSize,
    elapsedMs,
  });
} else {
  console.log({ compressed: false, elapsedMs });
}
```

## О производительности {#performance-considerations}

### Когда сжатие оправдано {#when-to-use-compression}

**✅ Хорошо сжимаются:**
- Тексты (статьи, журналы, строки JSON)
- Повторяющиеся данные
- Большие массивы похожих элементов
- Данные в Base64

**❌ Плохо сжимаются:**
- Уже сжатые данные (изображения, видео)
- Зашифрованные данные (в них нет закономерностей)
- Очень маленькие данные (<1KB: накладные расходы не окупаются)
- Почти случайные данные

### Что даёт сжатие {#compression-impact}

Степень и время сжатия зависят от данных и устройства. Измеряйте на своих реальных значениях и на поддерживаемых платформах. Повторяющийся текст обычно сжимается хорошо, а уже сжатые изображения и случайные байты — часто нет. Встроенный компрессор не обещает ни постоянного выигрыша, ни постоянной задержки.

## Рекомендации {#best-practices}

### 1. Подберите порог {#1-set-appropriate-threshold}

Задайте порог под размеры, которые вы действительно записываете. При слишком низком время уходит на проверку мелких значений, даже если компрессор решает их не менять.

```typescript
const storage = defineStorage({
  compression: { enabled: true, threshold: 1024 }
});
```

### 2. Сочетайте с подходящим адаптером {#2-combine-with-right-storage-adapter}

```typescript
// Skip compression when the value is already small enough for your use case.
await storage.set('largeData', data, {
  storage: 'indexedDB',
  compress: false
});

// Compression can reduce repetitive values before a browser storage write.
await storage.set('largeData', data, {
  storage: 'localStorage',
  compress: true
});
```

### 3. Не сжимайте уже сжатое {#3-dont-compress-already-compressed-data}

```typescript
// ❌ BAD - Double compression
const imageBase64 = '...'; // Already compressed
await storage.set('image', imageBase64, { compress: true });

// ✅ GOOD - Skip compression
await storage.set('image', imageBase64, { compress: false });
```

## Обработка ошибок {#error-handling}

```typescript
import { CompressionError } from 'strata-storage';

try {
  await storage.set('data', largeData, { compress: true });
} catch (error) {
  if (error instanceof CompressionError) {
    console.error('Compression failed:', error.message);
    // Fallback: Store without compression
    await storage.set('data', largeData, { compress: false });
  }
}
```

## См. также {#see-also}

- [API шифрования](./encryption.md)
- [API TTL](./ttl.md)
- [Адаптеры хранилищ](../adapters/README.md)
