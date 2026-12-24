---
description: "Руководство по сжатию в Strata Storage: быстрый старт, настройка, автоматическое и ручное сжатие, как узнать сжатое значение и когда сжимать стоит."
---

# Руководство по сжатию

Как с помощью сжатия в Strata Storage экономить место в хранилище.

## Обзор {#overview}

В Strata Storage встроено сжатие LZ-string, которое само уменьшает размер больших данных.

## Быстрый старт {#quick-start}

```typescript
import { defineStorage } from 'strata-storage';

// Enable compression globally
const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 1024 // Compress data > 1KB
  }
});

// Or per operation
await storage.set('large_data', data, {
  compress: true
});
```

## Конфигурация {#configuration}

```typescript
interface CompressionConfig {
  enabled?: boolean;      // Enable by default
  algorithm?: 'lz';       // Compression algorithm
  threshold?: number;     // Size threshold in bytes (1024)
}
```

## Примеры использования {#usage-examples}

### Автоматическое сжатие {#automatic-compression}

```typescript
// Automatically compress large data
const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 5000 // 5KB
  }
});

// This will be compressed if > 5KB
await storage.set('dataset', largeDataset);
```

### Сжатие вручную {#manual-compression}

```typescript
// Force compression regardless of size
await storage.set('data', smallData, {
  compress: true
});

// Disable compression for specific data
await storage.set('already_compressed', zipFile, {
  compress: false
});
```

### Как узнать сжатое значение {#compression-detection}

```typescript
import { CompressionManager } from 'strata-storage';

// Measure how a value compresses with the CompressionManager
const compression = new CompressionManager({ threshold: 1024 });
const result = await compression.compress(value);

if (compression.isCompressedData(result)) {
  console.log('Original size:', result.originalSize);
  console.log('Compressed size:', result.compressedSize);
  console.log('Savings %:', compression.getSavingsPercentage(result));
}
```

## Стратегии сжатия {#compression-strategies}

### 1. Выборочное сжатие {#1-selective-compression}

```typescript
class SmartCompression {
  async store(key: string, value: unknown) {
    const serialized = JSON.stringify(value);
    const shouldCompress = this.shouldCompress(serialized);
    
    await storage.set(key, value, {
      compress: shouldCompress
    });
  }
  
  shouldCompress(data: string): boolean {
    // Don't compress already compressed formats
    if (this.isCompressed(data)) return false;
    
    // Check compression ratio
    const ratio = this.estimateCompressionRatio(data);
    return ratio > 0.3; // 30% reduction
  }
}
```

### 2. Сжатие по типу данных {#2-type-based-compression}

```typescript
// Compress specific data types
async function storeWithCompression(key: string, value: unknown) {
  const options: StorageOptions = {};
  
  if (typeof value === 'string' && value.length > 1000) {
    options.compress = true;
  } else if (Array.isArray(value) && value.length > 100) {
    options.compress = true;
  } else if (value instanceof ArrayBuffer) {
    options.compress = false; // Binary data
  }
  
  await storage.set(key, value, options);
}
```

### 3. Сжатие и шифрование {#3-compression--encryption}

```typescript
// Compress before encryption for better security
await storage.set('sensitive_data', largeData, {
  compress: true,  // First compress
  encrypt: true    // Then encrypt
});
// Order: Original → Compressed → Encrypted → Stored
```

## О производительности {#performance-considerations}

### Накладные расходы сжатия {#compression-overhead}

Время сжатия зависит от значения и устройства. Измеряйте свою нагрузку; кодек пропускает значения ниже заданного порога и сохраняет оригинал, если сжатие его не уменьшит.

### Когда сжатие оправдано {#when-to-use-compression}

✅ **Подходит для:**
- Данных JSON с повторяющейся структурой
- Текстов (журналы, документы)
- CSV и табличных данных
- Больших объектов конфигурации

❌ **Не стоит для:**
- Уже сжатых данных (изображения, видео, zip)
- Маленьких данных (<1KB)
- Двоичных данных
- Данных, к которым обращаются часто (нагрузка на процессор)

## Особенности платформ {#platform-specific-notes}

### Лимиты браузеров {#web-browser-limits}

```typescript
// Browser storage quotas vary; compression can reduce stored text size.
const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 500 // Lower threshold for web
  }
});
```

### Оптимизация для мобильных {#mobile-optimization}

```typescript
// Balance compression with battery usage
const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 10000 // Higher threshold on mobile
  }
});
```

Зарегистрируйте адаптеры Capacitor, прежде чем выбирать нативное хранилище на устройстве.

## Наблюдение за сжатием {#monitoring-compression}

```typescript
import { CompressionManager } from 'strata-storage';

class CompressionMonitor {
  private compression = new CompressionManager({ threshold: 1024 });

  async getCompressionStats() {
    const keys = await storage.keys();
    let totalOriginal = 0;
    let totalCompressed = 0;
    
    for (const key of keys) {
      const value = await storage.get(key);
      const result = await this.compression.compress(value);
      if (this.compression.isCompressedData(result)) {
        totalOriginal += result.originalSize;
        totalCompressed += result.compressedSize;
      }
    }
    
    return {
      totalOriginal,
      totalCompressed,
      ratio: totalCompressed / totalOriginal,
      saved: totalOriginal - totalCompressed
    };
  }
}
```

## Рекомендации {#best-practices}

1. **Подберите порог**: не сжимайте крошечные данные
2. **Проверьте степень сжатия**: измерьте настоящий выигрыш
3. **Учитывайте частоту обращений**: чем чаще читают, тем меньше стоит сжимать
4. **Сочетайте с другими возможностями**: сжатие и TTL для кэша
5. **Следите за скоростью**: отслеживайте накладные расходы сжатия

## Устранение неполадок {#troubleshooting}

### Сжатие не работает {#compression-not-working}

```typescript
// Debug compression
const storage = defineStorage({
  compression: { enabled: true },
  debug: { enabled: true, verbosity: 'verbose' }
});
```

### Повреждение данных {#data-corruption}

```typescript
import { CompressionError } from 'strata-storage';

// Handle compression/decompression errors
try {
  const data = await storage.get('compressed_key');
} catch (error) {
  if (error instanceof CompressionError) {
    console.error('Failed to decompress value:', error.message);
    // Remove or re-write the corrupted entry as needed
    await storage.remove('compressed_key');
  }
}
```

## См. также {#see-also}

- [Справочник API: сжатие](../../api/features/compression.md)
- [Адаптеры хранилищ](../../api/adapters/README.md)
