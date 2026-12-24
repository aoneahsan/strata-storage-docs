---
description: "محوّل localStorage في Strata Storage: تخزين دائم في المتصفح تحت بادئة المفتاح strata:، ومناطق تخزين مشتركة، وأحداث التغيير بين علامات التبويب، وخياراته."
---

# محوّل LocalStorage

تخزين دائم في المتصفح عبر واجهة localStorage.

## نظرة عامة {#overview}

يقدم محوّل LocalStorage تخزينًا بسيطًا متزامنًا ودائمًا في متصفحات الويب. تبقى البيانات بين جلسات المتصفح وبعد إعادة تحميل الصفحة.

### القدرات {#capabilities}

| الميزة | الدعم |
|---------|----------|
| الدوام | ✅ نعم |
| التزامن | ✅ نعم |
| قابلية المراقبة | ✅ نعم (الأصل نفسه) |
| قابلية البحث | ✅ نعم |
| قابلية السرد | ✅ نعم |
| السعة | تختلف حسب المتصفح ومساحة التخزين المتاحة على الجهاز |
| الأداء | 🚀 سريع |
| دعم TTL | ✅ نعم (يدويًا) |
| دعم الدفعات | ✅ نعم |
| دعم المعاملات | ❌ لا |

## مناطق التخزين المشتركة {#shared-storage-areas}

تتشارك كل السكربتات الأخرى على الأصل نفسه `localStorage`. ومنذ 3.0.0 يضيف هذا المحوّل البادئة `strata:` إلى المفاتيح افتراضيًا. لا ينبغي ضبط `keyPrefix: false` إلا عندما يجب أن يقرأ سكربت آخر المفتاح الفعلي بعينه؛ ويمكن ترحيل المفاتيح القديمة بلا بادئة عند القراءة.

**منذ 2.9.0 يتعرف المحوّل على بياناته من شكلها**: لا يُعد المفتاح ملكًا له إلا عندما يمكن إعادة بناء القيمة المخزّنة كغلاف `StorageValue`. ويُتخطى كل ما عدا ذلك.

وهذا يعني عمليًا:

- لا تعيد `keys()` إلا المفاتيح التي كتبتها هذه المكتبة. والمفتاح الذي يضعه أي شيء آخر في `localStorage` غير مرئي لها **بحكم التصميم**.
- لا يقرأ مسح TTL ولا `clear()` بيانات تطبيق آخر ولا يحذفها ولا يسجل عنها شيئًا.
- القيمة التي ليست لنا **ليست خطأ**، بل دليل على أن المفتاح يخص غيرنا. تُتخطى ويُبلَّغ عنها بمستوى `debug`. ويُحجز `logger.error` لمفتاح يحمل غلافنا ومع ذلك يفشل، ولعطل حقيقي في الوصول إلى التخزين مثل أصل محجوب.

```typescript
import { setLogLevel } from 'strata-storage';
setLogLevel('debug');   // names every skipped key and why
```

:::note قبل 2.9.0
كانت البادئة الفارغة تجعل المحوّل ينسب إلى نفسه كل مفتاح على الأصل. فكان يسجل `Failed to get key <foreign-key> from localStorage: SyntaxError…` عند كل مسح TTL، ويعيد مفاتيح غيره من `keys()`، وقد يحذف مفتاحًا لغيره إذا صادف أن حمل JSON فيه `expires` منتهية. لا يزال ضبط بادئة أو namespace ممارسة جيدة لترتيب المفاتيح، لكنه لم يعد هو ما يُبعد المكتبة عن مفاتيح الآخرين.
:::

## الاستخدام {#usage}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();

// Explicitly use localStorage
await storage.set('preference', value, { storage: 'localStorage' });
```

## الإعدادات {#configuration}

```typescript
const storage = defineStorage({
  adapters: {
    localStorage: {
      prefix: 'myapp_'
    }
  }
});
```

### خيارات الضبط {#configuration-options}

- `prefix` (نص): بادئة المفتاح الفعلي لهذا المحوّل. القيمة الافتراضية لـ `keyPrefix` على مستوى المثيل هي `strata:`، ويمكن ضبطها على `false` لقارئ خارجي معروف؛ وبادئة المحوّل تتقدم عليها. ولا يزال المحوّل يتعرف على قيمه المخزّنة من شكل غلافها.

## الميزات {#features}

### المزامنة بين علامات التبويب {#cross-tab-synchronization}

```typescript
// Changes are synchronized across tabs
storage.subscribe((change) => {
  if (change.source === 'remote') {
    console.log(`Tab updated ${change.key}`);
  }
}, { storage: 'localStorage' });
```

### الدوام على مستوى النطاق {#domain-persistence}

```typescript
// Data persists for the domain
await storage.set('userData', user, { storage: 'localStorage' });
// Available after browser restart
```

### العمليات المتزامنة {#synchronous-operations}

```typescript
// LocalStorage operations are synchronous under the hood
// But Strata wraps them in promises for consistency
const value = await storage.get('key', { storage: 'localStorage' });
```

## حالات الاستخدام {#use-cases}

### 1. تفضيلات المستخدم {#1-user-preferences}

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

### 2. حفظ مسودة النموذج {#2-form-draft-saving}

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

### 3. عربة التسوق {#3-shopping-cart}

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

### 4. طابور العمل دون اتصال {#4-offline-queue}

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

## حدود التخزين {#storage-limits}

تختلف حدود التخزين في المتصفح حسب المتصفح والجهاز والأصل ووضع التصفح الخاص والمساحة الحالية على القرص. ينبغي اعتبار خطأ الحصة نتيجة ممكنة للكتابة؛ لا التصميم على سعة ثابتة لكل متصفح.

### معالجة أخطاء الحصة {#handling-quota-errors}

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

## قيود الأصول المختلفة {#cross-origin-limitations}

```typescript
// LocalStorage is bound to origin (protocol + domain + port)
// https://example.com cannot access http://example.com localStorage
// example.com:3000 cannot access example.com:3001 localStorage

// Use a consistent origin or implement cross-origin communication
if (window.location.origin === 'https://app.example.com') {
  await storage.set('data', value, { storage: 'localStorage' });
}
```

## أفضل الممارسات {#best-practices}

### 1. استخدام البادئات {#1-use-prefixes}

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

### 2. تنفيذ ترقيم الإصدارات {#2-implement-versioning}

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

### 3. معالجة أحداث التخزين {#3-handle-storage-events}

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

### 4. ضغط البيانات الكبيرة {#4-compress-large-data}

```typescript
import { defineStorage } from 'strata-storage';

const compressedStorage = defineStorage({ compression: { enabled: true } });
await compressedStorage.set('largeData', data, {
  storage: 'localStorage',
  compress: true,
});
```

لا يعمل الضغط إلا عندما يكون لدى المثيل `compression.enabled: true`؛ فالعلم في كل عملية كتابة وحده لا ينشئ الضاغط. وقد يترك القيمة بلا ضغط عندما لا يصغر حجمها.

## اعتبارات الأداء {#performance-considerations}

### 1. العمليات الحاجبة {#1-blocking-operations}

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

### 2. التحويل إلى JSON {#2-json-serialization}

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

## اعتبارات الأمان {#security-considerations}

### 1. لا بيانات حساسة {#1-no-sensitive-data}

لا ينبغي تخزين كلمات مرور الحسابات في أي محوّل في جهة العميل. تستطيع السكربتات على الأصل نفسه قراءة `localStorage` في المتصفح. ويمكن لتطبيق Capacitor تسجيل محوّل `secure` الأصلي لبيانات اعتماد محفوظة على الجهاز، لكنه ليس جلسة مصادقة على الخادم ولا بديلًا احتياطيًا للمتصفح.

### 2. ثغرات XSS {#2-xss-vulnerabilities}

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

## الترحيل والبدائل الاحتياطية {#migration-and-fallbacks}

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

## تصحيح الأخطاء {#debugging}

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

## انظر أيضًا {#see-also}

- [نظرة عامة على محوّلات التخزين](../README.md)
- [محوّل SessionStorage](./sessionstorage.md) - تخزين على نطاق الجلسة
- [محوّل IndexedDB](./indexeddb.md) - تخزين للأحجام الكبيرة
- [دليل المزامنة بين علامات التبويب](../../../guides/features/sync.md)
