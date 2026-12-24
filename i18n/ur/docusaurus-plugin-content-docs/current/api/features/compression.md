---
description: "Strata Storage کا کمپریشن API: ساتھ آنے والا LZ کوڈیک، پورے انسٹنس پر اور ہر کال پر کمپریشن، CompressionConfig اور اس کی حد، اور اسے لاگو کرنے والے میتھڈز۔"
---

# کمپریشن API

اسٹوریج کا سائز گھٹانے اور کارکردگی بہتر کرنے کے لیے ڈیٹا کا خودکار کمپریشن۔

## جائزہ {#overview}

Strata Storage میں کمپریشن ساتھ آتا ہے، جو LZ-string الگورتھم کو خالص JavaScript میں چلاتا ہے۔ اس سے بڑے آبجیکٹس کم جگہ لیتے ہیں اور رفتار برقرار رہتی ہے۔

## کنفیگریشن {#configuration}

### پورے انسٹنس پر کمپریشن {#global-compression}

تمام ڈیٹا کے لیے کمپریشن آن کریں:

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

### ہر کام پر کمپریشن {#per-operation-compression}

چنی ہوئی ویلیوز کمپریس کریں:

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

ہر کام والا فلیگ پہلے سے کنفیگر کیے ہوئے کمپریسر کو قابو کرتا ہے۔ جس انسٹنس میں `compression.enabled: true` نہ ہو، اس پر `compress: true` دینے سے کمپریسر نہیں بنتا۔

## API حوالہ {#api-reference}

### CompressionConfig {#compressionconfig}

کمپریشن کی کنفیگریشن کے آپشنز:

```typescript
interface CompressionConfig {
  enabled?: boolean; // Enable/disable compression
  threshold?: number; // Minimum size in bytes to compress (default: 1024)
  algorithm?: 'lz'; // Compression algorithm (only the bundled zero-dependency LZ codec is implemented)
}
```

### SetOptions.compress {#setoptionscompress}

ہر کام کے لیے کمپریشن کا فلیگ:

```typescript
interface SetOptions {
  compress?: boolean; // Override global compression setting
  // ... other options
}
```

## میتھڈز {#methods}

### خود بخود کمپریس اور ڈی کمپریس {#automatic-compressiondecompression}

کمپریس اور ڈی کمپریس خود بخود ہوتے ہیں:

```typescript
// Data is compressed when stored
await storage.set('data', largeObject, { compress: true });

// Data is decompressed when retrieved
const data = await storage.get('data'); // Returns original object
```

### خود کمپریس کرنا {#manual-compression}

ایکسپورٹ کی ہوئی `CompressionManager` کلاس براہِ راست استعمال کریں۔ اس کے `compress`/`decompress` میتھڈز اے سنکرونس ہیں؛ `compress()` ایک `CompressedData` آبجیکٹ لوٹاتا ہے، یا اصل ویلیو، جب وہ حد سے چھوٹی ہو یا اس کا سائز گھٹنے والا نہ ہو:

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

### کمپریشن کے نتائج دیکھنا {#inspect-compression-results}

`CompressionManager` بتاتا ہے کہ ویلیو کمپریس ہوئی یا نہیں، اور کتنی:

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

## مثالیں {#examples}

### بنیادی کمپریشن {#basic-compression}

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

### چن کر کمپریس کرنا {#selective-compression}

```typescript
const storage = defineStorage({ compression: { enabled: true } });

// Skip a small value deliberately.
await storage.set('config', { theme: 'dark', lang: 'en' }, { compress: false });

// Ask the configured compressor to examine larger values.
await storage.set('article', longArticleText, { compress: true });
await storage.set('logs', largeLogArray, { compress: true });
```

کمپریشن سے سائز نہ گھٹے تو کمپریسر ان پٹ کو کمپریس کیے بغیر رکھ سکتا ہے۔

### انکرپشن کے ساتھ کمپریشن {#compression-with-encryption}

دونوں کنفیگر ہوں تو کمپریشن انکرپشن سے پہلے چلتا ہے۔ پاس ورڈ رن ٹائم پر دیں، اپنی ایپ کے لاگ اِن سے یا صارف کے لکھے ہوئے راز سے؛ اسے براؤزر کے بنڈل میں نہ لکھیں اور انکرپٹ کی ہوئی ویلیو کے پاس نہ رکھیں۔

```typescript
function createPrivateStorage(encryptionPassword: string) {
  return defineStorage({
    compression: { enabled: true, threshold: 512 },
    encryption: { enabled: true, password: encryptionPassword },
  });
}
```

### حد چننا {#choosing-a-threshold}

حد اسٹوریج انسٹنس بناتے وقت طے ہوتی ہے۔ اپنے ڈیوائسز پر اصل جیسی ویلیوز سے جانچیں اور ایسی حد رکھیں کہ چھوٹی لکھائیاں کمپریس نہ ہوں۔ `navigator.storage.estimate()` کسی اوریجن کی اسٹوریج کا اندازہ بتاتا ہے؛ اس سے `localStorage` کی پکی گنجائش یا کمپریشن کی بہترین حد طے نہیں ہوتی۔

### کمپریشن ناپنا {#compression-measurement}

ایکسپورٹ کیے ہوئے مینیجر سے کسی اصل جیسی ویلیو کو ناپیں۔ اس سے اس نمونے پر کوڈیک کا نتیجہ ملتا ہے؛ یہ اڈاپٹر کی پوری لکھائی یا انسٹنس کی ہر ویلیو کی پیمائش نہیں ہے۔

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

## کارکردگی سے متعلق باتیں {#performance-considerations}

### کمپریشن کب استعمال کریں {#when-to-use-compression}

**✅ کمپریشن کے لیے موزوں ڈیٹا:**
- متن (مضامین، لاگز، JSON سٹرنگز)
- بار بار دہرایا جانے والا ڈیٹا
- ملتی جلتی چیزوں والی بڑی فہرستیں
- Base64 میں انکوڈ کیا ہوا ڈیٹا

**❌ جس ڈیٹا پر کمپریشن کا فائدہ نہیں:**
- پہلے سے کمپریس شدہ ڈیٹا (تصویریں، ویڈیوز)
- انکرپٹ کیا ہوا ڈیٹا (کمپریس کرنے کے لائق پیٹرن نہیں ہوتے)
- بہت چھوٹا ڈیٹا (1KB سے کم پر محنت بے کار ہے)
- بہت بے ترتیب ڈیٹا

### کمپریشن کا اثر {#compression-impact}

کمپریشن کتنا ہوگا اور کتنا وقت لے گا، یہ ان پٹ اور ڈیوائس پر منحصر ہے۔ جن پلیٹ فارمز کی آپ سپورٹ کرتے ہیں، وہاں اپنی اصل ویلیوز سے ناپیں۔ دہرایا ہوا متن اکثر اچھا سکڑتا ہے؛ پہلے سے کمپریس شدہ تصویریں اور بے ترتیب بائٹس اکثر نہیں۔ ساتھ آنے والا کمپریسر کسی مقررہ کمی یا مقررہ وقت کا وعدہ نہیں کرتا۔

## اچھے طریقے {#best-practices}

### 1. مناسب حد مقرر کریں {#1-set-appropriate-threshold}

حد انہی سائزوں کے حساب سے رکھیں جو آپ واقعی لکھتے ہیں۔ بہت کم حد چھوٹی ویلیوز جانچنے میں بھی وقت لگاتی ہے، چاہے کمپریسر انہیں ویسے ہی چھوڑ دے۔

```typescript
const storage = defineStorage({
  compression: { enabled: true, threshold: 1024 }
});
```

### 2. درست اسٹوریج اڈاپٹر کے ساتھ رکھیں {#2-combine-with-right-storage-adapter}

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

### 3. پہلے سے کمپریس شدہ ڈیٹا کو کمپریس نہ کریں {#3-dont-compress-already-compressed-data}

```typescript
// ❌ BAD - Double compression
const imageBase64 = '...'; // Already compressed
await storage.set('image', imageBase64, { compress: true });

// ✅ GOOD - Skip compression
await storage.set('image', imageBase64, { compress: false });
```

## ایررز سنبھالنا {#error-handling}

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

## یہ بھی دیکھیں {#see-also}

- [انکرپشن API](./encryption.md)
- [TTL API](./ttl.md)
- [اسٹوریج اڈاپٹرز](../adapters/README.md)
