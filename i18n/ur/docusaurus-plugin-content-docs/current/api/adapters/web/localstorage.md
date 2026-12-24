---
description: "Strata Storage کا localStorage اڈاپٹر: strata: کے سابقے کے نیچے براؤزر میں مستقل اسٹوریج، مشترکہ اسٹوریج، ٹیبز کے درمیان تبدیلی کے ایونٹس اور آپشنز۔"
---

# LocalStorage اڈاپٹر

localStorage API سے براؤزر میں مستقل اسٹوریج۔

## جائزہ {#overview}

LocalStorage اڈاپٹر ویب براؤزرز میں سادہ، سنکرونس اور مستقل اسٹوریج دیتا ہے۔ ڈیٹا براؤزر کے اگلے سیشن اور صفحہ ری لوڈ ہونے کے بعد بھی رہتا ہے۔

### صلاحیتیں {#capabilities}

| خصوصیت | سپورٹ |
|---------|----------|
| پائیداری | ✅ ہاں |
| سنکرونس | ✅ ہاں |
| تبدیلی پر نظر | ✅ ہاں (ایک ہی اوریجن پر) |
| تلاش | ✅ ہاں |
| فہرست بنانا | ✅ ہاں |
| گنجائش | براؤزر اور ڈیوائس پر دستیاب اسٹوریج کے حساب سے |
| کارکردگی | 🚀 تیز |
| TTL سپورٹ | ✅ ہاں (خود کرنا ہوتا ہے) |
| بیچ سپورٹ | ✅ ہاں |
| ٹرانزیکشن سپورٹ | ❌ نہیں |

## مشترکہ اسٹوریج {#shared-storage-areas}

`localStorage` اسی اوریجن کے باقی ہر اسکرپٹ کے ساتھ مشترک ہوتا ہے۔ 3.0.0 سے یہ اڈاپٹر ڈیفالٹ طور پر کیز میں `strata:` کا سابقہ لگاتا ہے۔ `keyPrefix: false` صرف تب سیٹ کریں جب کسی دوسرے اسکرپٹ کو بالکل وہی اصل کی پڑھنی ہو؛ بغیر سابقے والی پرانی کیز پڑھے جانے پر منتقل ہو سکتی ہیں۔

**2.9.0 سے اڈاپٹر اپنا ڈیٹا اس کی بناوٹ سے پہچانتا ہے**: کوئی کی اس کی تبھی مانی جاتی ہے جب محفوظ ویلیو سے `StorageValue` ریپر دوبارہ بن سکے۔ باقی سب چھوڑ دیا جاتا ہے۔

عملاً اس کا مطلب یہ ہے:

- `keys()` صرف وہی کیز لوٹاتا ہے جو اس لائبریری نے لکھی ہوں۔ کسی اور کی `localStorage` میں ڈالی ہوئی کی اسے **جان بوجھ کر** نظر نہیں آتی۔
- TTL کی صفائی اور `clear()` کسی دوسری ایپ کا ڈیٹا کبھی نہ پڑھتے ہیں، نہ مٹاتے ہیں، نہ اس کے بارے میں لاگ کرتے ہیں۔
- جو ویلیو ہماری نہیں، وہ **ایرر نہیں ہے**؛ وہ اس بات کا ثبوت ہے کہ کی کسی اور کی ہے۔ اسے چھوڑ دیا جاتا ہے اور `debug` پر بتایا جاتا ہے۔ `logger.error` صرف اُس کی کے لیے ہے جس پر ہمارا ریپر ہو اور پھر بھی وہ ناکام ہو، اور اسٹوریج تک رسائی کی اصل خرابی کے لیے، جیسے بلاک کیا ہوا اوریجن۔

```typescript
import { setLogLevel } from 'strata-storage';
setLogLevel('debug');   // names every skipped key and why
```

:::note 2.9.0 سے پہلے
خالی سابقے کی وجہ سے اڈاپٹر اوریجن کی ہر کی کو اپنا مان لیتا تھا۔ وہ ہر TTL صفائی پر `Failed to get key <foreign-key> from localStorage: SyntaxError…` لاگ کرتا تھا، `keys()` سے دوسروں کی کیز لوٹاتا تھا، اور دوسرے کی ایسی کی مٹا سکتا تھا جس کے JSON میں اتفاق سے گزرا ہوا `expires` ہو۔ سابقہ یا namespace سیٹ کرنا کیز کو صاف ستھرا رکھنے کی اچھی عادت اب بھی ہے؛ مگر دوسروں کی کیز سے دور رہنے کے لیے لائبریری کو اب اس کی ضرورت نہیں۔
:::

## استعمال {#usage}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();

// Explicitly use localStorage
await storage.set('preference', value, { storage: 'localStorage' });
```

## کنفیگریشن {#configuration}

```typescript
const storage = defineStorage({
  adapters: {
    localStorage: {
      prefix: 'myapp_'
    }
  }
});
```

### کنفیگریشن کے آپشنز {#configuration-options}

- `prefix` (string): اس اڈاپٹر کی اصل کیز کا سابقہ۔ انسٹنس کی سطح کا `keyPrefix` ڈیفالٹ طور پر `strata:` ہے اور کسی معلوم بیرونی ریڈر کے لیے `false` کیا جا سکتا ہے؛ اڈاپٹر کا سابقہ اس پر ترجیح رکھتا ہے۔ اپنی محفوظ ویلیوز کو اڈاپٹر تب بھی ریپر کی بناوٹ ہی سے پہچانتا ہے۔

## خصوصیات {#features}

### ٹیبز کے درمیان سنک {#cross-tab-synchronization}

```typescript
// Changes are synchronized across tabs
storage.subscribe((change) => {
  if (change.source === 'remote') {
    console.log(`Tab updated ${change.key}`);
  }
}, { storage: 'localStorage' });
```

### ڈومین پر برقرار رہنا {#domain-persistence}

```typescript
// Data persists for the domain
await storage.set('userData', user, { storage: 'localStorage' });
// Available after browser restart
```

### سنکرونس کام {#synchronous-operations}

```typescript
// LocalStorage operations are synchronous under the hood
// But Strata wraps them in promises for consistency
const value = await storage.get('key', { storage: 'localStorage' });
```

## کہاں کام آتا ہے {#use-cases}

### 1. صارف کی ترجیحات {#1-user-preferences}

```typescript
class PreferenceManager {
  async saveTheme(theme: 'light' | 'dark') {
    await storage.set('theme', theme, { 
      storage: 'localStorage' 
    });
  }
  
  async getTheme() {
    return await storage.get<'light' | 'dark'>('theme', { 
      storage: 'localStorage' 
    }) || 'light';
  }
  
  async saveLanguage(lang: string) {
    await storage.set('language', lang, { 
      storage: 'localStorage' 
    });
  }
}
```

### 2. فارم کا ڈرافٹ محفوظ کرنا {#2-form-draft-saving}

```typescript
// Auto-save form drafts
function setupFormAutosave(formId: string) {
  const form = document.getElementById(formId);
  
  form?.addEventListener('input', async (e) => {
    const formData = new FormData(form as HTMLFormElement);
    const data = Object.fromEntries(formData);
    
    await storage.set(`draft:${formId}`, data, {
      storage: 'localStorage',
      ttl: 604800000 // 7 days
    });
  });
  
  // Restore draft on load
  const draft = await storage.get(`draft:${formId}`, {
    storage: 'localStorage'
  });
  
  if (draft) {
    // Restore form fields
  }
}
```

### 3. شاپنگ کارٹ {#3-shopping-cart}

```typescript
class CartManager {
  private cartKey = 'shopping_cart';
  
  async addItem(item: CartItem) {
    const cart = await this.getCart();
    cart.items.push(item);
    cart.updatedAt = Date.now();
    
    await storage.set(this.cartKey, cart, {
      storage: 'localStorage'
    });
  }
  
  async getCart(): Promise<Cart> {
    const cart = await storage.get<Cart>(this.cartKey, {
      storage: 'localStorage'
    });
    
    return cart || { items: [], updatedAt: Date.now() };
  }
  
  async clearCart() {
    await storage.remove(this.cartKey, {
      storage: 'localStorage'
    });
  }
}
```

### 4. آف لائن قطار {#4-offline-queue}

```typescript
// Queue actions for offline processing
class OfflineQueue {
  async addAction(action: Action) {
    const queue = await this.getQueue();
    queue.push({
      ...action,
      timestamp: Date.now()
    });
    
    await storage.set('offline_queue', queue, {
      storage: 'localStorage'
    });
  }
  
  async processQueue() {
    const queue = await this.getQueue();
    
    for (const action of queue) {
      try {
        await this.processAction(action);
        // Remove processed action
      } catch (error) {
        // Keep in queue for retry
      }
    }
  }
  
  private async getQueue() {
    return await storage.get('offline_queue', {
      storage: 'localStorage'
    }) || [];
  }
}
```

## اسٹوریج کی حدود {#storage-limits}

براؤزر کی اسٹوریج کی حد براؤزر، ڈیوائس، اوریجن، پرائیویٹ براؤزنگ اور ڈسک پر اس وقت خالی جگہ کے حساب سے بدلتی ہے۔ مان کر چلیں کہ لکھتے وقت کوٹے کا ایرر آ سکتا ہے؛ ہر براؤزر کی کوئی طے شدہ گنجائش فرض کر کے ڈیزائن نہ کریں۔

### کوٹے کے ایررز سنبھالنا {#handling-quota-errors}

```typescript
import { QuotaExceededError } from 'strata-storage';

try {
  await storage.set('data', largeData, { storage: 'localStorage' });
} catch (error) {
  if (error instanceof QuotaExceededError) {
    // Only remove data that your application can recreate.
    await storage.clear({
      storage: 'localStorage',
      prefix: 'cache:',
    });
    await storage.set('data', largeData, { storage: 'localStorage' });
  } else {
    throw error;
  }
}
```

## مختلف اوریجنز کی حدود {#cross-origin-limitations}

```typescript
// LocalStorage is bound to origin (protocol + domain + port)
// https://example.com cannot access http://example.com localStorage
// example.com:3000 cannot access example.com:3001 localStorage

// Use a consistent origin or implement cross-origin communication
if (window.location.origin === 'https://app.example.com') {
  await storage.set('data', value, { storage: 'localStorage' });
}
```

## اچھے طریقے {#best-practices}

### 1. سابقے استعمال کریں {#1-use-prefixes}

```typescript
// Namespace your keys to avoid conflicts
const storage = defineStorage({
  adapters: {
    localStorage: {
      prefix: 'myapp_v1_'
    }
  }
});
```

### 2. ورژن رکھیں {#2-implement-versioning}

```typescript
// Version your storage schema
const STORAGE_VERSION = 2;

async function migrateStorage() {
  const version = await storage.get('_version', { 
    storage: 'localStorage' 
  });
  
  if (!version || version < STORAGE_VERSION) {
    // Run migrations
    if (version === 1) {
      await migrateV1ToV2();
    }
    
    await storage.set('_version', STORAGE_VERSION, { 
      storage: 'localStorage' 
    });
  }
}
```

### 3. اسٹوریج ایونٹس سنبھالیں {#3-handle-storage-events}

```typescript
// Listen for changes from other tabs
window.addEventListener('storage', (e) => {
  if (e.key?.startsWith('myapp_')) {
    console.log('Storage changed:', e.key, e.newValue);
  }
});

// Or use Strata's subscription
const unsubscribe = storage.subscribe((change) => {
  console.log('Change detected:', change);
}, { storage: 'localStorage' });
```

### 4. بڑا ڈیٹا کمپریس کریں {#4-compress-large-data}

```typescript
import { defineStorage } from 'strata-storage';

const compressedStorage = defineStorage({ compression: { enabled: true } });
await compressedStorage.set('largeData', data, {
  storage: 'localStorage',
  compress: true,
});
```

کمپریشن تبھی چلتی ہے جب انسٹنس میں `compression.enabled: true` ہو؛ صرف کسی ایک لکھائی پر فلیگ لگانے سے کمپریسر نہیں بنتا۔ جس ویلیو کا سائز کم نہ ہو، اسے یہ کمپریس کیے بغیر چھوڑ سکتا ہے۔

## کارکردگی سے متعلق باتیں {#performance-considerations}

### 1. روکنے والے کام {#1-blocking-operations}

```typescript
// localStorage is synchronous and can block the main thread
// For large operations, consider batching

const batch = [];
for (let i = 0; i < 1000; i++) {
  batch.push({ key: `item_${i}`, value: data[i] });
}

// Batch write
for (const { key, value } of batch) {
  await storage.set(key, value, { storage: 'localStorage' });
}
```

### 2. JSON میں بدلنا {#2-json-serialization}

```typescript
// Avoid storing non-serializable values
const good = {
  name: 'John',
  age: 30,
  tags: ['user', 'active']
};

const bad = {
  date: new Date(), // Loses type
  func: () => {}, // Cannot serialize
  regex: /pattern/ // Loses type
};

// Adapter-level serialize/deserialize callbacks are not part of StrataConfig.
// Convert a custom value to a supported data shape before calling set().
```

## سکیورٹی سے متعلق باتیں {#security-considerations}

### 1. حساس ڈیٹا نہیں {#1-no-sensitive-data}

اکاؤنٹ کے پاس ورڈ کلائنٹ کی طرف کے کسی بھی اڈاپٹر میں نہ رکھیں۔ براؤزر کا `localStorage` اسی اوریجن کے اسکرپٹس پڑھ سکتے ہیں۔ Capacitor ایپ ڈیوائس پر رکھی لاگ اِن معلومات کے لیے نیٹو `secure` اڈاپٹر رجسٹر کر سکتی ہے، مگر وہ نہ سرور کا سائن اِن سیشن ہے، نہ براؤزر کا متبادل۔

### 2. XSS کی کمزوریاں {#2-xss-vulnerabilities}

```typescript
// Validate data before storing
function sanitizeUserInput(input: string): string {
  // Remove potential XSS vectors
  return input.replace(/<script[^>]*>.*?<\/script>/gi, '');
}

await storage.set('userContent', sanitizeUserInput(content), {
  storage: 'localStorage'
});
```

## مائیگریشن اور متبادل {#migration-and-fallbacks}

```typescript
// Fallback chain when localStorage is not available
await storage.set('data', value, {
  storage: ['localStorage', 'sessionStorage', 'memory']
});

// Check availability
if (storage.getAvailableStorageTypes().includes('localStorage')) {
  // Use localStorage
} else {
  // Use alternative
}
```

## ڈی بگ کرنا {#debugging}

```typescript
// Debug localStorage contents
const allKeys = await storage.keys(undefined, { storage: 'localStorage' });
for (const key of allKeys) {
  const value = await storage.get(key, { storage: 'localStorage' });
  console.log(key, value);
}

// Get size information
const size = await storage.size(true);
console.log('LocalStorage usage:', size.byStorage?.localStorage);
```

## یہ بھی دیکھیں {#see-also}

- [اسٹوریج اڈاپٹرز کا جائزہ](../README.md)
- [SessionStorage اڈاپٹر](./sessionstorage.md) - سیشن تک کی اسٹوریج
- [IndexedDB اڈاپٹر](./indexeddb.md) - بڑے ڈیٹا کے لیے اسٹوریج
- [ٹیبز کے درمیان سنک کی گائیڈ](../../../guides/features/sync.md)
