---
description: "Strata Storage में कम्प्रेशन की गाइड: क्विक स्टार्ट, कॉन्फ़िगरेशन, अपने आप और ख़ुद कम्प्रेस करना, कम्प्रेस हुई वैल्यू पहचानना, और कब कम्प्रेस करना है।"
---

# कम्प्रेशन गाइड

स्टोरेज में जगह बचाने के लिए Strata Storage के कम्प्रेशन फ़ीचर की गाइड।

## एक नज़र में {#overview}

Strata Storage में LZ-string कम्प्रेशन साथ आता है, जो बड़े डेटा का आकार अपने आप घटाता है।

## क्विक स्टार्ट {#quick-start}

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

## कॉन्फ़िगरेशन {#configuration}

```typescript
interface CompressionConfig {
  enabled?: boolean;      // Enable by default
  algorithm?: 'lz';       // Compression algorithm
  threshold?: number;     // Size threshold in bytes (1024)
}
```

## इस्तेमाल के उदाहरण {#usage-examples}

### अपने आप कम्प्रेशन {#automatic-compression}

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

### ख़ुद कम्प्रेस करना {#manual-compression}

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

### कम्प्रेशन पहचानना {#compression-detection}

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

## कम्प्रेशन के तरीक़े {#compression-strategies}

### 1. चुनकर कम्प्रेस करना {#1-selective-compression}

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

### 2. टाइप के हिसाब से कम्प्रेशन {#2-type-based-compression}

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

### 3. कम्प्रेशन + एन्क्रिप्शन {#3-compression--encryption}

```typescript
// Compress before encryption for better security
await storage.set('sensitive_data', largeData, {
  compress: true,  // First compress
  encrypt: true    // Then encrypt
});
// Order: Original → Compressed → Encrypted → Stored
```

## परफ़ॉर्मेंस से जुड़ी बातें {#performance-considerations}

### कम्प्रेशन का बोझ {#compression-overhead}

कम्प्रेशन में लगने वाला समय वैल्यू और डिवाइस पर निर्भर है। अपने असली काम पर मापें; कॉन्फ़िगर की हुई सीमा से छोटी वैल्यू को कोडेक छोड़ देता है, और आकार घटने वाला न हो, तो मूल वैल्यू ही रखता है।

### कम्प्रेशन कब इस्तेमाल करें {#when-to-use-compression}

✅ **इनके लिए अच्छा:**
- दोहराई हुई बनावट वाला JSON डेटा
- टेक्स्ट (लॉग, दस्तावेज़)
- CSV या टेबल वाला डेटा
- बड़े कॉन्फ़िगरेशन ऑब्जेक्ट

❌ **इन पर न करें:**
- पहले से कम्प्रेस डेटा (तस्वीरें, वीडियो, zip)
- छोटा डेटा (<1KB)
- बाइनरी डेटा
- बार-बार पढ़ा जाने वाला डेटा (CPU का बोझ)

## हर प्लैटफ़ॉर्म की बातें {#platform-specific-notes}

### वेब ब्राउज़र की सीमाएँ {#web-browser-limits}

```typescript
// Browser storage quotas vary; compression can reduce stored text size.
const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 500 // Lower threshold for web
  }
});
```

### मोबाइल पर बेहतर करना {#mobile-optimization}

```typescript
// Balance compression with battery usage
const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 10000 // Higher threshold on mobile
  }
});
```

डिवाइस पर नेटिव स्टोरेज चुनने से पहले Capacitor अडैप्टर रजिस्टर करें।

## कम्प्रेशन पर नज़र रखना {#monitoring-compression}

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

## अच्छे तरीक़े {#best-practices}

1. **सही सीमा रखें**: बहुत छोटा डेटा कम्प्रेस न करें
2. **कितना सिकुड़ा, यह जाँचें**: असली फ़ायदा मापें
3. **देखें कि डेटा कितनी बार पढ़ा जाता है**: ज़्यादा बार पढ़ना = कम कम्प्रेशन
4. **दूसरे फ़ीचर के साथ रखें**: कैश के लिए कम्प्रेशन + TTL
5. **परफ़ॉर्मेंस पर नज़र रखें**: कम्प्रेशन का बोझ देखते रहें

## समस्या सुलझाना {#troubleshooting}

### कम्प्रेशन काम नहीं कर रहा {#compression-not-working}

```typescript
// Debug compression
const storage = defineStorage({
  compression: { enabled: true },
  debug: { enabled: true, verbosity: 'verbose' }
});
```

### डेटा ख़राब होना {#data-corruption}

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

## यह भी देखें {#see-also}

- [API रेफ़रेंस - कम्प्रेशन](../../api/features/compression.md)
- [स्टोरेज अडैप्टर](../../api/adapters/README.md)
