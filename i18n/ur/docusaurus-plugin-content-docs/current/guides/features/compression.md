---
description: "Strata Storage کے کمپریشن کی گائیڈ: فوری آغاز، کنفیگریشن، خودکار اور خود کیا ہوا کمپریشن، کمپریس شدہ ویلیو پہچاننا، اور کمپریس کب کریں۔"
---

# کمپریشن گائیڈ

اسٹوریج کی جگہ بچانے کے لیے Strata Storage کی کمپریشن کی خصوصیات استعمال کرنے کی گائیڈ۔

## جائزہ {#overview}

Strata Storage کے ساتھ LZ-string کمپریشن آتا ہے، جو بڑے ڈیٹا کا سائز خود بخود گھٹاتا ہے۔

## فوری آغاز {#quick-start}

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

## کنفیگریشن {#configuration}

```typescript
interface CompressionConfig {
  enabled?: boolean;      // Enable by default
  algorithm?: 'lz';       // Compression algorithm
  threshold?: number;     // Size threshold in bytes (1024)
}
```

## استعمال کی مثالیں {#usage-examples}

### خودکار کمپریشن {#automatic-compression}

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

### خود کمپریس کرنا {#manual-compression}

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

### کمپریشن پہچاننا {#compression-detection}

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

## کمپریشن کے طریقے {#compression-strategies}

### 1. چن کر کمپریس کرنا {#1-selective-compression}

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

### 2. ڈیٹا کی قسم کے حساب سے کمپریشن {#2-type-based-compression}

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

### 3. کمپریشن + انکرپشن {#3-compression--encryption}

```typescript
// Compress before encryption for better security
await storage.set('sensitive_data', largeData, {
  compress: true,  // First compress
  encrypt: true    // Then encrypt
});
// Order: Original → Compressed → Encrypted → Stored
```

## کارکردگی سے متعلق باتیں {#performance-considerations}

### کمپریشن کا خرچ {#compression-overhead}

کمپریشن میں کتنا وقت لگے گا، یہ ویلیو اور ڈیوائس پر منحصر ہے۔ اپنا کام خود ناپیں؛ کوڈیک کنفیگر کی ہوئی حد سے چھوٹی ویلیوز کو چھوڑ دیتا ہے، اور کمپریشن سے سائز نہ گھٹے تو اصل ہی رکھتا ہے۔

### کمپریشن کب استعمال کریں {#when-to-use-compression}

✅ **ان کے لیے اچھا:**
- بار بار ایک جیسی بناوٹ والا JSON ڈیٹا
- متن (لاگز، دستاویزات)
- CSV یا ٹیبل والا ڈیٹا
- کنفیگریشن کے بڑے آبجیکٹس

❌ **ان پر نہ کریں:**
- پہلے سے کمپریس شدہ ڈیٹا (تصویریں، ویڈیوز، zip)
- چھوٹا ڈیٹا (<1KB)
- بائنری ڈیٹا
- بار بار پڑھا جانے والا ڈیٹا (CPU پر بوجھ)

## پلیٹ فارم کے حساب سے نوٹس {#platform-specific-notes}

### ویب براؤزر کی حدود {#web-browser-limits}

```typescript
// Browser storage quotas vary; compression can reduce stored text size.
const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 500 // Lower threshold for web
  }
});
```

### موبائل کے لیے بہتری {#mobile-optimization}

```typescript
// Balance compression with battery usage
const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 10000 // Higher threshold on mobile
  }
});
```

ڈیوائس پر نیٹو اسٹوریج چننے سے پہلے Capacitor اڈاپٹرز رجسٹر کریں۔

## کمپریشن پر نظر رکھنا {#monitoring-compression}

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

## اچھے طریقے {#best-practices}

1. **مناسب حد مقرر کریں**: بہت چھوٹا ڈیٹا کمپریس نہ کریں
2. **کمپریشن کا تناسب جانچیں**: اصل فائدہ ناپیں
3. **دیکھیں ڈیٹا کتنی بار پڑھا جاتا ہے**: زیادہ بار پڑھنا = کم کمپریشن
4. **دوسری خصوصیات کے ساتھ ملائیں**: کیش کے لیے کمپریشن + TTL
5. **کارکردگی پر نظر رکھیں**: کمپریشن کا خرچ دیکھتے رہیں

## مسائل حل کرنا {#troubleshooting}

### کمپریشن نہیں چل رہا {#compression-not-working}

```typescript
// Debug compression
const storage = defineStorage({
  compression: { enabled: true },
  debug: { enabled: true, verbosity: 'verbose' }
});
```

### ڈیٹا کی خرابی {#data-corruption}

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

## یہ بھی دیکھیں {#see-also}

- [API حوالہ - کمپریشن](../../api/features/compression.md)
- [اسٹوریج اڈاپٹرز](../../api/adapters/README.md)
