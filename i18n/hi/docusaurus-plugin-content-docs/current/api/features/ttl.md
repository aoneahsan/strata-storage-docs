---
description: "Strata Storage का TTL API: वैल्यू को सापेक्ष, तय या खिसकती समय-सीमा दें, इंस्टेंस के डिफ़ॉल्ट तय करें, और सफ़ाई चलाएँ या बंद करें।"
---

# TTL (समय-सीमा) का प्रबंधन

## एक नज़र में {#overview}

Strata Storage का TTL फ़ीचर स्टोर की हुई चीज़ों को समय पूरा होने पर अपने आप ख़त्म करता है। समय-सीमा पार कर चुकी चीज़ें अपने आप हटने से जगह बचती है और डेटा ताज़ा रहता है।

## फ़ीचर {#features}

- **अपने आप ख़त्म होना**: तय समय के बाद चीज़ें अपने आप ख़त्म होती हैं
- **खिसकती समय-सीमा**: चाहें तो इस्तेमाल होने पर TTL फिर से शुरू
- **एक साथ सफ़ाई**: समय-सीमा पार कर चुकी कई चीज़ें एक साथ हटती हैं
- **लचीला कॉन्फ़िगरेशन**: हर चीज़ के लिए या पूरे इंस्टेंस के लिए TTL
- **हर प्लैटफ़ॉर्म पर**: सभी प्लैटफ़ॉर्म पर चलता है (वेब, iOS, Android)

## बुनियादी इस्तेमाल {#basic-usage}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  ttl: {
    defaultTTL: 3600000, // 1 hour default TTL
    cleanupInterval: 60000, // Check every minute
    autoCleanup: true // Enable automatic cleanup
  }
});

// Set with TTL
await storage.set('temporary-data', data, {
  ttl: 300000 // Expires in 5 minutes
});

// Set with sliding expiration
await storage.set('session-data', sessionInfo, {
  ttl: 1800000, // 30 minutes
  sliding: true // Reset TTL on each access
});

// Set to expire at specific time
await storage.set('daily-cache', cache, {
  expireAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
});
```

## कॉन्फ़िगरेशन के विकल्प {#configuration-options}

### पूरे इंस्टेंस का TTL {#global-ttl-configuration}

```typescript
interface TTLConfig {
  // Default TTL for all items (milliseconds)
  defaultTTL?: number;
  
  // How often to check for expired items (milliseconds)
  cleanupInterval?: number;
  
  // Automatically remove expired items
  autoCleanup?: boolean;
  
  // Maximum items to check per cleanup cycle
  batchSize?: number;
  
  // Callback invoked with the keys that expired during a cleanup cycle
  onExpire?: (keys: string[]) => void;
}
```

### हर चीज़ के TTL विकल्प {#per-item-ttl-options}

```typescript
interface StorageOptions {
  // Time to live in milliseconds
  ttl?: number;
  
  // Reset TTL on access
  sliding?: boolean;
  
  // Expire at specific time
  expireAt?: Date | number;
  
  // Expire after a certain date
  expireAfter?: Date | number;
}
```

## उन्नत इस्तेमाल {#advanced-usage}

### शर्त के साथ TTL {#conditional-ttl}

```typescript
// Set different TTL based on content type
const ttl = data.type === 'cache' ? 300000 : 3600000;
await storage.set(key, data, { ttl });
```

### ख़ुद सफ़ाई करना {#manual-cleanup}

```typescript
// Manually trigger a sweep of expired items; resolves with the number removed
const removed = await storage.cleanupExpired();
console.log(`Removed ${removed} expired items`);
```

### एन्क्रिप्शन के साथ TTL {#ttl-with-encryption}

```typescript
// Combine TTL with encryption
await storage.set('secure-temp', sensitiveData, {
  ttl: 600000, // 10 minutes
  encrypt: true,
  encryptionPassword: 'secret'
});
```

## प्लैटफ़ॉर्म के हिसाब से व्यवहार {#platform-specific-behavior}

### वेब {#web}
- इंस्टेंस चालू रहने तक, समय-समय पर सफ़ाई के लिए JavaScript का इंटरवल इस्तेमाल करता है
- बैकग्राउंड टैब पर ब्राउज़र की रोक से सफ़ाई में देर हो सकती है
- समय-सीमा पार कर चुकी वैल्यू पढ़ते समय भी हटती हैं, पेज रीलोड के बाद भी

### iOS/Android {#iosandroid}
- ऐप चालू रहने तक Capacitor के webview में वही JavaScript इंटरवल इस्तेमाल करता है
- ऐप के बैकग्राउंड में रुकने से सफ़ाई में देर हो सकती है
- समय-सीमा पार कर चुकी वैल्यू ऐप लौटने के बाद अगली रीड पर हटती हैं

## परफ़ॉर्मेंस से जुड़ी बातें {#performance-considerations}

1. **बैच का आकार**: अपने डेटा की मात्रा के हिसाब से `batchSize` बदलें
2. **जाँच का अंतराल**: समय पर सफ़ाई और परफ़ॉर्मेंस के बीच संतुलन रखें
3. **स्टोर का आकार**: सफ़ाई हर रिकॉर्ड पढ़ती है, इसलिए बड़े स्टोर में ज़्यादा समय लगता है
4. **मेमोरी**: समय-सीमा पार कर चुकी चीज़ें साफ़ होने तक मेमोरी घेरती हैं

## अच्छे तरीक़े {#best-practices}

1. **ठीक TTL रखें**:
   - कैश: 5-30 मिनट
   - सेशन: 30 मिनट - 2 घंटे
   - अस्थायी: 1-24 घंटे
   - लंबे समय के लिए: कुछ दिन या हफ़्ते

2. **बार-बार इस्तेमाल होने वाले डेटा पर खिसकती समय-सीमा चालू करें**:
   ```typescript
   await storage.set('active-session', data, {
     ttl: 1800000,
     sliding: true
   });
   ```

3. **एक साथ कई पर काम के लिए टैग जोड़ें**:
   ```typescript
   await storage.set('cache-item', data, {
     ttl: 300000,
     tags: ['cache', 'api']
   });
   
   // Clear all expired cache items
   await storage.clear({
     tags: ['cache'],
     olderThan: Date.now()
   });
   ```

4. **`onExpire` कॉलबैक से सफ़ाई पर नज़र रखें**:
   ```typescript
   const storage = defineStorage({
     ttl: {
       autoCleanup: true,
       onExpire: (keys) => {
         console.log(`Cleaned ${keys.length} expired items`);
       }
     }
   });
   ```

## API रेफ़रेंस {#api-reference}

### TTLManager क्लास {#ttlmanager-class}

```typescript
class TTLManager {
  constructor(config?: TTLConfig);
  
  // Calculate expiration timestamp
  calculateExpiration(options?: StorageOptions): number | undefined;
  
  // Check if value is expired
  isExpired(value: StorageValue): boolean;
  
  // Start automatic cleanup
  startAutoCleanup(
    getKeys: () => Promise<string[]>,
    getItem: (key: string) => Promise<StorageValue | null>,
    removeItem: (key: string) => Promise<void>
  ): void;
  
  // Stop automatic cleanup
  stopAutoCleanup(): void;
  
  // Perform a cleanup sweep of expired items; resolves with the removed items
  cleanup(
    getKeys: () => Promise<string[]>,
    getItem: (key: string) => Promise<StorageValue | null>,
    removeItem: (key: string) => Promise<void>
  ): Promise<ExpiredItem[]>;
}
```

## उदाहरण {#examples}

### TTL वाला शॉपिंग कार्ट {#shopping-cart-with-ttl}

```typescript
// Cart expires after 1 hour of inactivity
await storage.set('shopping-cart', cartItems, {
  ttl: 3600000,
  sliding: true,
  tags: ['cart', 'user-123']
});
```

### API के जवाब कैश करना {#api-response-caching}

```typescript
// Cache API responses with different TTLs
await storage.set(`api-${endpoint}`, response, {
  ttl: endpoint.includes('/static') ? 86400000 : 300000
});
```

### सेशन संभालना {#session-management}

```typescript
// Session with absolute expiration
const sessionEnd = Date.now() + (8 * 3600000); // 8 hours
await storage.set('user-session', session, {
  expireAt: sessionEnd,
  encrypt: true
});
```

## समस्या सुलझाना {#troubleshooting}

### चीज़ें ख़त्म नहीं हो रहीं {#items-not-expiring}

1. देखें कि अपने आप सफ़ाई चालू है या नहीं
2. जाँचें कि TTL की वैल्यू मिलीसेकंड में है
3. देखें कि सफ़ाई का अंतराल ठीक है
4. की पढ़कर देखें: सफ़ाई न चली हो, तब भी समय-सीमा पार कर चुकी वैल्यू पर `null` आता है

### परफ़ॉर्मेंस की दिक़्क़तें {#performance-issues}

1. सफ़ाई का अंतराल बढ़ाएँ
2. बैच का आकार घटाएँ
3. बड़ा, कम समय का डेटा उसके अपने इंस्टेंस में रखें

### मेमोरी {#memory-usage}

1. सफ़ाई का अंतराल घटाएँ
2. TTL घटाएँ
3. सफ़ाई ख़ुद चलाएँ
4. स्टोरेज के आकार पर नज़र रखें

## इससे जुड़े फ़ीचर {#related-features}

- [एन्क्रिप्शन](./encryption.md) - एन्क्रिप्शन के साथ सुरक्षित स्टोरेज
- [कम्प्रेशन](./compression.md) - स्टोरेज का आकार घटाना
- [सिंक](./sync.md) - टैब के बीच सिंक
- [क्वेरी](./query.md) - स्टोर किए डेटा पर क्वेरी
