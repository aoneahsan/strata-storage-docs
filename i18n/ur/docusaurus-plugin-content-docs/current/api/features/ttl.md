---
description: "Strata Storage کا TTL API: ویلیو کو نسبتی، مقررہ یا کھسکتی ہوئی میعاد دیں، انسٹنس کے ڈیفالٹس طے کریں، اور صفائی چلائیں یا بند کریں۔"
---

# TTL (میعاد) کا انتظام

## جائزہ {#overview}

Strata Storage کی TTL کی خصوصیت محفوظ چیزوں کو میعاد پوری ہونے پر خود بخود ختم کرتی ہے۔ میعاد ختم ہو چکی چیزیں خود ہٹنے سے جگہ بچتی ہے اور ڈیٹا تازہ رہتا ہے۔

## خصوصیات {#features}

- **خود بخود ختم ہونا**: مقررہ وقت کے بعد چیزیں خود بخود ختم ہو جاتی ہیں
- **کھسکتی میعاد**: چاہیں تو استعمال ہونے پر TTL دوبارہ شروع ہو
- **اکٹھی صفائی**: میعاد ختم ہو چکی کئی چیزیں ایک ساتھ ہٹتی ہیں
- **لچک دار کنفیگریشن**: ہر چیز کے لیے یا پورے انسٹنس کے لیے TTL
- **ہر پلیٹ فارم پر**: تمام پلیٹ فارمز پر چلتا ہے (ویب، iOS،‏ Android)

## بنیادی استعمال {#basic-usage}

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

## کنفیگریشن کے آپشنز {#configuration-options}

### پورے انسٹنس کا TTL {#global-ttl-configuration}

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

### ہر چیز کے TTL آپشنز {#per-item-ttl-options}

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

## ایڈوانسڈ استعمال {#advanced-usage}

### شرط کے ساتھ TTL {#conditional-ttl}

```typescript
// Set different TTL based on content type
const ttl = data.type === 'cache' ? 300000 : 3600000;
await storage.set(key, data, { ttl });
```

### خود صفائی کرنا {#manual-cleanup}

```typescript
// Manually trigger a sweep of expired items; resolves with the number removed
const removed = await storage.cleanupExpired();
console.log(`Removed ${removed} expired items`);
```

### انکرپشن کے ساتھ TTL {#ttl-with-encryption}

```typescript
// Combine TTL with encryption
await storage.set('secure-temp', sensitiveData, {
  ttl: 600000, // 10 minutes
  encrypt: true,
  encryptionPassword: 'secret'
});
```

## پلیٹ فارم کے حساب سے رویہ {#platform-specific-behavior}

### ویب {#web}
- انسٹنس چلتے رہنے تک، وقفے وقفے سے صفائی کے لیے JavaScript کا ٹائمر استعمال کرتا ہے
- پس منظر کے ٹیبز پر براؤزر کی پابندی سے صفائی میں دیر ہو سکتی ہے
- میعاد ختم ہو چکی ویلیوز پڑھتے وقت بھی ہٹتی ہیں، صفحہ ری لوڈ ہونے کے بعد بھی

### iOS/Android {#iosandroid}
- ایپ چلتے رہنے تک Capacitor کے webview میں وہی JavaScript ٹائمر استعمال کرتا ہے
- ایپ کے پس منظر میں رکنے سے صفائی میں دیر ہو سکتی ہے
- میعاد ختم ہو چکی ویلیوز ایپ واپس آنے کے بعد اگلے ریڈ پر ہٹتی ہیں

## کارکردگی سے متعلق باتیں {#performance-considerations}

1. **بیچ کا سائز**: اپنے ڈیٹا کی مقدار کے حساب سے `batchSize` بدلیں
2. **جانچ کا وقفہ**: وقت پر صفائی اور کارکردگی کے درمیان توازن رکھیں
3. **اسٹور کا سائز**: صفائی ہر ریکارڈ پڑھتی ہے، اس لیے بڑے اسٹور میں زیادہ وقت لگتا ہے
4. **میموری**: میعاد ختم ہو چکی چیزیں صاف ہونے تک میموری گھیرتی ہیں

## اچھے طریقے {#best-practices}

1. **مناسب TTL رکھیں**:
   - کیش: 5-30 منٹ
   - سیشن: 30 منٹ - 2 گھنٹے
   - عارضی: 1-24 گھنٹے
   - لمبے عرصے کے لیے: کچھ دن یا ہفتے

2. **بار بار استعمال ہونے والے ڈیٹا پر کھسکتی میعاد آن کریں**:
   ```typescript
   await storage.set('active-session', data, {
     ttl: 1800000,
     sliding: true
   });
   ```

3. **اکٹھے کاموں کے لیے ٹیگز جوڑیں**:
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

4. **`onExpire` کال بیک سے صفائی پر نظر رکھیں**:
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

## API حوالہ {#api-reference}

### TTLManager کلاس {#ttlmanager-class}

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

## مثالیں {#examples}

### TTL والی خریداری کی ٹوکری {#shopping-cart-with-ttl}

```typescript
// Cart expires after 1 hour of inactivity
await storage.set('shopping-cart', cartItems, {
  ttl: 3600000,
  sliding: true,
  tags: ['cart', 'user-123']
});
```

### API کے جواب کیش کرنا {#api-response-caching}

```typescript
// Cache API responses with different TTLs
await storage.set(`api-${endpoint}`, response, {
  ttl: endpoint.includes('/static') ? 86400000 : 300000
});
```

### سیشن سنبھالنا {#session-management}

```typescript
// Session with absolute expiration
const sessionEnd = Date.now() + (8 * 3600000); // 8 hours
await storage.set('user-session', session, {
  expireAt: sessionEnd,
  encrypt: true
});
```

## مسائل حل کرنا {#troubleshooting}

### چیزیں ختم نہیں ہو رہیں {#items-not-expiring}

1. دیکھیں کہ خودکار صفائی آن ہے
2. جانچیں کہ TTL کی ویلیوز ملی سیکنڈ میں ہیں
3. دیکھیں کہ صفائی کا وقفہ مناسب ہے
4. کی پڑھ کر دیکھیں: صفائی نہ چلی ہو تب بھی میعاد ختم ہو چکی ویلیو پر `null` آتا ہے

### کارکردگی کے مسائل {#performance-issues}

1. صفائی کا وقفہ بڑھائیں
2. بیچ کا سائز گھٹائیں
3. بڑا، تھوڑی دیر کا ڈیٹا اس کے اپنے انسٹنس میں رکھیں

### میموری {#memory-usage}

1. صفائی کا وقفہ گھٹائیں
2. TTL گھٹائیں
3. صفائی خود چلائیں
4. اسٹوریج کے سائز پر نظر رکھیں

## متعلقہ خصوصیات {#related-features}

- [انکرپشن](./encryption.md) - انکرپشن کے ساتھ محفوظ اسٹوریج
- [کمپریشن](./compression.md) - اسٹوریج کا سائز گھٹانا
- [سنک](./sync.md) - ٹیبز کے درمیان سنک
- [کوئریز](./query.md) - محفوظ ڈیٹا پر کوئری
