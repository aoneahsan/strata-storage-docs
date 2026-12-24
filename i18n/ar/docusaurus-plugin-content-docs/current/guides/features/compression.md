---
description: "دليل الضغط في Strata Storage: البدء السريع، والإعدادات، والضغط التلقائي واليدوي، واكتشاف القيم المضغوطة، ومتى يُستخدم الضغط."
---

# دليل الضغط

استخدام ميزات الضغط في Strata Storage لتوفير مساحة التخزين.

## نظرة عامة {#overview}

يتضمن Strata Storage ضغطًا مدمجًا بخوارزمية LZ-string يقلل تلقائيًا حجم تخزين البيانات الكبيرة.

## البدء السريع {#quick-start}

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

## الإعدادات {#configuration}

```typescript
interface CompressionConfig {
  enabled?: boolean;      // Enable by default
  algorithm?: 'lz';       // Compression algorithm
  threshold?: number;     // Size threshold in bytes (1024)
}
```

## أمثلة الاستخدام {#usage-examples}

### ضغط تلقائي {#automatic-compression}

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

### الضغط اليدوي {#manual-compression}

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

### اكتشاف الضغط {#compression-detection}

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

## أساليب الضغط {#compression-strategies}

### 1. ضغط انتقائي {#1-selective-compression}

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

### 2. ضغط حسب النوع {#2-type-based-compression}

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

### 3. الضغط مع التشفير {#3-compression--encryption}

```typescript
// Compress before encryption for better security
await storage.set('sensitive_data', largeData, {
  compress: true,  // First compress
  encrypt: true    // Then encrypt
});
// Order: Original → Compressed → Encrypted → Stored
```

## اعتبارات الأداء {#performance-considerations}

### كلفة الضغط {#compression-overhead}

يعتمد زمن الضغط على القيمة والجهاز. ينبغي قياس الحمل الفعلي؛ ويتخطى الضاغط القيم الأصغر من العتبة المضبوطة ويخزّن الأصل عندما لا يقلل الضغط حجمه.

### متى يُستخدم الضغط {#when-to-use-compression}

✅ **مناسب لـ:**
- بيانات JSON ذات بنية متكررة
- المحتوى النصي (سجلات ومستندات)
- بيانات CSV أو الجداول
- كائنات الإعدادات الكبيرة

❌ **غير مناسب لـ:**
- البيانات المضغوطة أصلًا (صور وفيديو وzip)
- البيانات الصغيرة (<1KB)
- البيانات الثنائية
- البيانات كثيرة الوصول (كلفة المعالج)

## ملاحظات خاصة بالمنصات {#platform-specific-notes}

### حدود متصفح الويب {#web-browser-limits}

```typescript
// Browser storage quotas vary; compression can reduce stored text size.
const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 500 // Lower threshold for web
  }
});
```

### التحسين للهاتف {#mobile-optimization}

```typescript
// Balance compression with battery usage
const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 10000 // Higher threshold on mobile
  }
});
```

ينبغي تسجيل محوّلات Capacitor قبل اختيار التخزين الأصلي على جهاز.

## مراقبة الضغط {#monitoring-compression}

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

## أفضل الممارسات {#best-practices}

1. **ضبط عتبات مناسبة**: عدم ضغط البيانات الصغيرة جدًا
2. **اختبار نسب الضغط**: قياس الفائدة الفعلية
3. **مراعاة أنماط الوصول**: وصول أكثر يعني ضغطًا أقل
4. **الجمع مع ميزات أخرى**: الضغط مع TTL للذاكرات المؤقتة
5. **مراقبة الأداء**: متابعة كلفة الضغط

## استكشاف الأخطاء وإصلاحها {#troubleshooting}

### الضغط لا يعمل {#compression-not-working}

```typescript
// Debug compression
const storage = defineStorage({
  compression: { enabled: true },
  debug: { enabled: true, verbosity: 'verbose' }
});
```

### تلف البيانات {#data-corruption}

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

## انظر أيضًا {#see-also}

- [مرجع API - الضغط](../../api/features/compression.md)
- [محوّلات التخزين](../../api/adapters/README.md)
