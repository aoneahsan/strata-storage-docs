---
description: "Strata Storage का कम्प्रेशन API: साथ आने वाला LZ कोडेक, पूरे इंस्टेंस पर और हर कॉल पर कम्प्रेशन, CompressionConfig और उसकी सीमा, और इसे लागू करने वाले मेथड।"
---

# कम्प्रेशन API

स्टोरेज का आकार घटाने और परफ़ॉर्मेंस बेहतर करने के लिए डेटा का अपने आप कम्प्रेशन।

## एक नज़र में {#overview}

Strata Storage में कम्प्रेशन साथ आता है, जो LZ-string एल्गोरिदम को शुद्ध JavaScript में लागू करता है। इससे बड़े ऑब्जेक्ट कम जगह लेते हैं और रफ़्तार बनी रहती है।

## कॉन्फ़िगरेशन {#configuration}

### पूरे इंस्टेंस पर कम्प्रेशन {#global-compression}

सारे डेटा के लिए कम्प्रेशन चालू करें:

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

### हर काम पर कम्प्रेशन {#per-operation-compression}

चुनी हुई वैल्यू कम्प्रेस करें:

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

हर काम वाला फ़्लैग पहले से कॉन्फ़िगर किए कम्प्रेसर को नियंत्रित करता है। जिस इंस्टेंस में `compression.enabled: true` न हो, उस पर `compress: true` देने से कम्प्रेसर नहीं बनता।

## API रेफ़रेंस {#api-reference}

### CompressionConfig {#compressionconfig}

कम्प्रेशन के कॉन्फ़िगरेशन के विकल्प:

```typescript
interface CompressionConfig {
  enabled?: boolean; // Enable/disable compression
  threshold?: number; // Minimum size in bytes to compress (default: 1024)
  algorithm?: 'lz'; // Compression algorithm (only the bundled zero-dependency LZ codec is implemented)
}
```

### SetOptions.compress {#setoptionscompress}

हर काम के लिए कम्प्रेशन का फ़्लैग:

```typescript
interface SetOptions {
  compress?: boolean; // Override global compression setting
  // ... other options
}
```

## मेथड {#methods}

### अपने आप कम्प्रेस और डीकम्प्रेस {#automatic-compressiondecompression}

कम्प्रेस और डीकम्प्रेस अपने आप होते हैं:

```typescript
// Data is compressed when stored
await storage.set('data', largeObject, { compress: true });

// Data is decompressed when retrieved
const data = await storage.get('data'); // Returns original object
```

### ख़ुद कम्प्रेस करना {#manual-compression}

एक्सपोर्ट की हुई `CompressionManager` क्लास सीधे इस्तेमाल करें। इसके `compress`/`decompress` मेथड एसिंक्रोनस हैं; `compress()` एक `CompressedData` ऑब्जेक्ट लौटाता है, या असली वैल्यू, जब वह सीमा से छोटी हो या उसका आकार घटने वाला न हो:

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

### कम्प्रेशन के नतीजे देखना {#inspect-compression-results}

`CompressionManager` बताता है कि वैल्यू कम्प्रेस हुई या नहीं, और कितनी:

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

## उदाहरण {#examples}

### बुनियादी कम्प्रेशन {#basic-compression}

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

### चुनकर कम्प्रेस करना {#selective-compression}

```typescript
const storage = defineStorage({ compression: { enabled: true } });

// Skip a small value deliberately.
await storage.set('config', { theme: 'dark', lang: 'en' }, { compress: false });

// Ask the configured compressor to examine larger values.
await storage.set('article', longArticleText, { compress: true });
await storage.set('logs', largeLogArray, { compress: true });
```

कम्प्रेशन से आकार न घटे, तो कम्प्रेसर इनपुट को बिना कम्प्रेस किए रख सकता है।

### एन्क्रिप्शन के साथ कम्प्रेशन {#compression-with-encryption}

दोनों कॉन्फ़िगर हों, तो कम्प्रेशन एन्क्रिप्शन से पहले चलता है। पासवर्ड रनटाइम पर दें, अपने ऐप के साइन इन से या किसी के डाले हुए गुप्त शब्द से; उसे ब्राउज़र बंडल में न लिखें और एन्क्रिप्ट की हुई वैल्यू के पास न रखें।

```typescript
function createPrivateStorage(encryptionPassword: string) {
  return defineStorage({
    compression: { enabled: true, threshold: 512 },
    encryption: { enabled: true, password: encryptionPassword },
  });
}
```

### सीमा चुनना {#choosing-a-threshold}

सीमा स्टोरेज इंस्टेंस बनाते समय तय होती है। अपने डिवाइस पर असली जैसी वैल्यू से जाँचें और ऐसी सीमा रखें कि छोटी लिखाइयाँ कम्प्रेस न हों। `navigator.storage.estimate()` किसी ऑरिजिन के स्टोरेज का अनुमान बताता है; इससे `localStorage` की पक्की क्षमता या कम्प्रेशन की सबसे अच्छी सीमा तय नहीं होती।

### कम्प्रेशन मापना {#compression-measurement}

एक्सपोर्ट किए मैनेजर से किसी असली जैसी वैल्यू को मापें। इससे उस नमूने पर कोडेक का नतीजा मिलता है; यह अडैप्टर की पूरी लिखाई या इंस्टेंस की हर वैल्यू का माप नहीं है।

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

## परफ़ॉर्मेंस से जुड़ी बातें {#performance-considerations}

### कम्प्रेशन कब इस्तेमाल करें {#when-to-use-compression}

**✅ कम्प्रेशन के लिए अच्छा डेटा:**
- टेक्स्ट (लेख, लॉग, JSON स्ट्रिंग)
- बार-बार दोहराया डेटा
- मिलती-जुलती चीज़ों वाली बड़ी सूचियाँ
- Base64 में एन्कोड किया डेटा

**❌ जिस डेटा पर कम्प्रेशन का फ़ायदा नहीं:**
- पहले से कम्प्रेस किया डेटा (तस्वीरें, वीडियो)
- एन्क्रिप्ट किया डेटा (कम्प्रेस करने लायक पैटर्न नहीं)
- बहुत छोटा डेटा (1KB से कम पर मेहनत बेकार)
- बहुत रैंडम डेटा

### कम्प्रेशन का असर {#compression-impact}

कम्प्रेशन कितना होगा और कितना समय लेगा, यह इनपुट और डिवाइस पर निर्भर है। जिन प्लैटफ़ॉर्म का आप सपोर्ट करते हैं, वहाँ अपनी असली वैल्यू से मापें। दोहराया हुआ टेक्स्ट अक्सर अच्छा सिकुड़ता है; पहले से कम्प्रेस तस्वीरें और रैंडम बाइट अक्सर नहीं। साथ आने वाला कम्प्रेसर किसी तय कमी या तय समय का वादा नहीं करता।

## अच्छे तरीक़े {#best-practices}

### 1. सही सीमा तय करें {#1-set-appropriate-threshold}

सीमा उन्हीं आकारों के हिसाब से रखें जो आप सच में लिखते हैं। बहुत कम सीमा छोटी वैल्यू जाँचने में भी समय लगाती है, भले ही कम्प्रेसर उन्हें वैसे ही छोड़ दे।

```typescript
const storage = defineStorage({
  compression: { enabled: true, threshold: 1024 }
});
```

### 2. सही स्टोरेज अडैप्टर के साथ रखें {#2-combine-with-right-storage-adapter}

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

### 3. पहले से कम्प्रेस डेटा को कम्प्रेस न करें {#3-dont-compress-already-compressed-data}

```typescript
// ❌ BAD - Double compression
const imageBase64 = '...'; // Already compressed
await storage.set('image', imageBase64, { compress: true });

// ✅ GOOD - Skip compression
await storage.set('image', imageBase64, { compress: false });
```

## एरर संभालना {#error-handling}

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

## यह भी देखें {#see-also}

- [एन्क्रिप्शन API](./encryption.md)
- [TTL API](./ttl.md)
- [स्टोरेज अडैप्टर](../adapters/README.md)
