---
description: "واجهة الضغط في Strata Storage: ترميز LZ المرفق، والضغط العام ولكل استدعاء، وCompressionConfig وعتبته، والدوال التي تطبقه."
---

# واجهة الضغط

ضغط تلقائي للبيانات لتقليل حجم التخزين وتحسين الأداء.

## نظرة عامة {#overview}

يتضمن Strata Storage ضغطًا مدمجًا بتنفيذ JavaScript خالص لخوارزمية LZ-string. وهو يقلل المساحة التي تشغلها الكائنات الكبيرة مع الحفاظ على السرعة.

## الإعدادات {#configuration}

### الضغط العام {#global-compression}

تفعيل الضغط لكل البيانات:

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

### الضغط لكل عملية {#per-operation-compression}

ضغط قيم محددة:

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

يتحكم العلم الخاص بكل عملية في ضاغط مضبوط مسبقًا. ولا يُنشئ `compress: true` ضاغطًا على مثيل بلا `compression.enabled: true`.

## مرجع API {#api-reference}

### CompressionConfig {#compressionconfig}

خيارات ضبط الضغط:

```typescript
interface CompressionConfig {
  enabled?: boolean; // Enable/disable compression
  threshold?: number; // Minimum size in bytes to compress (default: 1024)
  algorithm?: 'lz'; // Compression algorithm (only the bundled zero-dependency LZ codec is implemented)
}
```

### SetOptions.compress {#setoptionscompress}

علم الضغط لكل عملية:

```typescript
interface SetOptions {
  compress?: boolean; // Override global compression setting
  // ... other options
}
```

## الدوال {#methods}

### الضغط وفك الضغط تلقائيًا {#automatic-compressiondecompression}

يحدث الضغط وفك الضغط تلقائيًا:

```typescript
// Data is compressed when stored
await storage.set('data', largeObject, { compress: true });

// Data is decompressed when retrieved
const data = await storage.get('data'); // Returns original object
```

### الضغط اليدوي {#manual-compression}

تُستخدم فئة `CompressionManager` المصدَّرة مباشرة. دالتاها `compress`/`decompress` غير متزامنتين؛ وتعيد `compress()` كائن `CompressedData`، أو القيمة الأصلية عندما تكون دون العتبة أو لن يصغر حجمها:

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

### فحص نتائج الضغط {#inspect-compression-results}

يبيّن `CompressionManager` هل ضُغطت القيمة وبأي مقدار:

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

## أمثلة {#examples}

### ضغط أساسي {#basic-compression}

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

### ضغط انتقائي {#selective-compression}

```typescript
const storage = defineStorage({ compression: { enabled: true } });

// Skip a small value deliberately.
await storage.set('config', { theme: 'dark', lang: 'en' }, { compress: false });

// Ask the configured compressor to examine larger values.
await storage.set('article', longArticleText, { compress: true });
await storage.set('logs', largeLogArray, { compress: true });
```

قد يترك الضاغط المدخل بلا ضغط إذا كان الضغط لن يقلل حجمه.

### الضغط مع التشفير {#compression-with-encryption}

يعمل الضغط قبل التشفير عند ضبطهما معًا. ينبغي تمرير كلمة المرور وقت التشغيل من مصادقة التطبيق أو من سر يدخله المستخدم؛ لا تضمينها في حزمة المتصفح ولا تخزينها بجوار القيمة المشفّرة.

```typescript
function createPrivateStorage(encryptionPassword: string) {
  return defineStorage({
    compression: { enabled: true, threshold: 512 },
    encryption: { enabled: true, password: encryptionPassword },
  });
}
```

### اختيار العتبة {#choosing-a-threshold}

تُختار العتبة عند إنشاء مثيل التخزين. ينبغي اختبار قيم ممثلة على الأجهزة المستهدفة وضبط عتبة تتجنب ضغط الكتابات الصغيرة. تعطي `navigator.storage.estimate()` تقديرًا لميزانية تخزين الأصل؛ ولا تحدد سعة موثوقة لـ `localStorage` ولا عتبة ضغط مثالية.

### قياس الضغط {#compression-measurement}

يُقاس الضغط على قيمة ممثلة عبر المدير المصدَّر. يعطي ذلك نتيجة الترميز لتلك العينة؛ وليس قياسًا لكتابة المحوّل كاملة ولا لكل قيمة يخزّنها المثيل.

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

## اعتبارات الأداء {#performance-considerations}

### متى يُستخدم الضغط {#when-to-use-compression}

**✅ بيانات تناسب الضغط:**
- المحتوى النصي (مقالات وسجلات ونصوص JSON)
- البيانات المتكررة
- المصفوفات الكبيرة ذات العناصر المتشابهة
- البيانات المرمّزة بـ Base64

**❌ بيانات لا تناسب الضغط:**
- البيانات المضغوطة أصلًا (صور وفيديو)
- البيانات المشفّرة (لا أنماط فيها لضغطها)
- البيانات الصغيرة جدًا (أقل من 1KB لا تستحق الكلفة)
- البيانات شديدة العشوائية

### أثر الضغط {#compression-impact}

تعتمد نسبة الضغط ومدته على المدخل والجهاز. ينبغي القياس بالقيم الفعلية على المنصات المدعومة. كثيرًا ما ينضغط النص المتكرر جيدًا، ولا تنضغط غالبًا الصور المضغوطة أصلًا والبايتات العشوائية. ولا يعد الضاغط المرفق بنسبة تقليل ثابتة أو زمن استجابة ثابت.

## أفضل الممارسات {#best-practices}

### 1. ضبط عتبة مناسبة {#1-set-appropriate-threshold}

تُضبط العتبة حسب أحجام القيم التي تُكتب فعلًا. فالعتبة المنخفضة جدًا تصرف وقتًا في فحص قيم صغيرة حتى عندما يقرر الضاغط تركها كما هي.

```typescript
const storage = defineStorage({
  compression: { enabled: true, threshold: 1024 }
});
```

### 2. الجمع مع محوّل التخزين المناسب {#2-combine-with-right-storage-adapter}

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

### 3. عدم ضغط بيانات مضغوطة أصلًا {#3-dont-compress-already-compressed-data}

```typescript
// ❌ BAD - Double compression
const imageBase64 = '...'; // Already compressed
await storage.set('image', imageBase64, { compress: true });

// ✅ GOOD - Skip compression
await storage.set('image', imageBase64, { compress: false });
```

## معالجة الأخطاء {#error-handling}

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

## انظر أيضًا {#see-also}

- [واجهة التشفير](./encryption.md)
- [واجهة TTL](./ttl.md)
- [محوّلات التخزين](../adapters/README.md)
