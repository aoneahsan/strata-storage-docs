---
description: "واجهة TTL في Strata Storage: منح القيمة مدة صلاحية نسبية أو مطلقة أو منزلقة، وضبط القيم الافتراضية للمثيل، وتشغيل مسح التنظيف أو إيقافه."
---

# إدارة TTL (مدة الصلاحية)

## نظرة عامة {#overview}

تنهي ميزة TTL في Strata Storage صلاحية العناصر المخزّنة تلقائيًا. ويساعد ذلك في إدارة مساحة التخزين وإبقاء البيانات حديثة بإزالة العناصر المنتهية تلقائيًا.

## الميزات {#features}

- **انتهاء تلقائي**: تنتهي العناصر تلقائيًا بعد المدة المحددة
- **صلاحية منزلقة**: إعادة ضبط TTL عند الوصول، اختياريًا
- **تنظيف بالدفعات**: إزالة فعالة لعدة عناصر منتهية
- **ضبط مرن**: إعدادات TTL لكل عنصر أو على مستوى المثيل
- **دعم كل المنصات**: تعمل على كل المنصات (الويب وiOS وAndroid)

## الاستخدام الأساسي {#basic-usage}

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

## خيارات الضبط {#configuration-options}

### إعدادات TTL العامة {#global-ttl-configuration}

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

### خيارات TTL لكل عنصر {#per-item-ttl-options}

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

## استخدام متقدم {#advanced-usage}

### TTL مشروطة {#conditional-ttl}

```typescript
// Set different TTL based on content type
const ttl = data.type === 'cache' ? 300000 : 3600000;
await storage.set(key, data, { ttl });
```

### التنظيف اليدوي {#manual-cleanup}

```typescript
// Manually trigger a sweep of expired items; resolves with the number removed
const removed = await storage.cleanupExpired();
console.log(`Removed ${removed} expired items`);
```

### TTL مع التشفير {#ttl-with-encryption}

```typescript
// Combine TTL with encryption
await storage.set('secure-temp', sensitiveData, {
  ttl: 600000, // 10 minutes
  encrypt: true,
  encryptionPassword: 'secret'
});
```

## السلوك حسب المنصة {#platform-specific-behavior}

### الويب {#web}
- يستخدم مؤقت JavaScript للتنظيف الدوري ما دام المثيل نشطًا
- قد يؤخر تقييد المتصفح لعلامات التبويب في الخلفية مسح التنظيف
- تُزال القيم المنتهية عند القراءة أيضًا، بما في ذلك بعد إعادة تحميل الصفحة

### iOS/Android {#iosandroid}
- يستخدم مؤقت JavaScript نفسه في webview الخاص بـ Capacitor ما دام التطبيق نشطًا
- قد يؤخر التعليق في الخلفية مسح التنظيف
- تُزال القيم المنتهية عند أول قراءة بعد عودة التطبيق

## اعتبارات الأداء {#performance-considerations}

1. **حجم الدفعة**: ضبط `batchSize` حسب كمية البيانات
2. **فترة الفحص**: الموازنة بين التنظيف في وقته والأداء
3. **حجم المخزن**: يقرأ المسح كل سجل، فالمخزن الكبير يستغرق وقتًا أطول
4. **استخدام الذاكرة**: تستهلك العناصر المنتهية الذاكرة حتى تنظيفها

## أفضل الممارسات {#best-practices}

1. **استخدام قيم TTL مناسبة**:
   - ذاكرة مؤقتة: 5-30 دقيقة
   - جلسة: 30 دقيقة - 2 ساعة
   - مؤقتة: 1-24 ساعة
   - طويلة الأمد: أيام أو أسابيع

2. **تفعيل الصلاحية المنزلقة للبيانات النشطة**:
   ```typescript
   await storage.set('active-session', data, {
     ttl: 1800000,
     sliding: true
   });
   ```

3. **الجمع مع الوسوم للعمليات الجماعية**:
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

4. **مراقبة التنظيف عبر دالة `onExpire`**:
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

## مرجع API {#api-reference}

### فئة TTLManager {#ttlmanager-class}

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

## أمثلة {#examples}

### عربة تسوق مع TTL {#shopping-cart-with-ttl}

```typescript
// Cart expires after 1 hour of inactivity
await storage.set('shopping-cart', cartItems, {
  ttl: 3600000,
  sliding: true,
  tags: ['cart', 'user-123']
});
```

### تخزين ردود API مؤقتًا {#api-response-caching}

```typescript
// Cache API responses with different TTLs
await storage.set(`api-${endpoint}`, response, {
  ttl: endpoint.includes('/static') ? 86400000 : 300000
});
```

### إدارة الجلسات {#session-management}

```typescript
// Session with absolute expiration
const sessionEnd = Date.now() + (8 * 3600000); // 8 hours
await storage.set('user-session', session, {
  expireAt: sessionEnd,
  encrypt: true
});
```

## استكشاف الأخطاء وإصلاحها {#troubleshooting}

### عناصر لا تنتهي صلاحيتها {#items-not-expiring}

1. التحقق من تفعيل التنظيف التلقائي
2. التأكد من أن قيم TTL بالمللي ثانية
3. التأكد من أن فترة التنظيف معقولة
4. قراءة المفتاح: القيمة المنتهية تعيد `null` حتى لو لم يعمل المسح بعد

### مشكلات الأداء {#performance-issues}

1. زيادة فترة التنظيف
2. تقليل حجم الدفعة
3. إبقاء البيانات الكبيرة قصيرة العمر في مثيل خاص بها

### استخدام الذاكرة {#memory-usage}

1. تقصير فترة التنظيف
2. تقليل قيم TTL
3. تشغيل التنظيف يدويًا
4. مراقبة حجم التخزين

## ميزات ذات صلة {#related-features}

- [التشفير](./encryption.md) - تخزين آمن بالتشفير
- [الضغط](./compression.md) - تقليل حجم التخزين
- [المزامنة](./sync.md) - المزامنة بين علامات التبويب
- [الاستعلامات](./query.md) - الاستعلام في البيانات المخزّنة
