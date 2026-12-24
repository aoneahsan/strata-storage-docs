---
description: "Strata Storage का localStorage अडैप्टर: strata: की प्रीफ़िक्स के नीचे टिकाऊ ब्राउज़र स्टोरेज, साझा स्टोरेज, टैब के बीच बदलाव के इवेंट और विकल्प।"
---

# LocalStorage अडैप्टर

localStorage API से ब्राउज़र में टिकाऊ स्टोरेज।

## एक नज़र में {#overview}

LocalStorage अडैप्टर वेब ब्राउज़र में सरल, सिंक्रोनस और टिकाऊ स्टोरेज देता है। डेटा ब्राउज़र के अगले सेशन और पेज रीलोड के बाद भी रहता है।

### क्षमताएँ {#capabilities}

| फ़ीचर | सपोर्ट |
|---------|----------|
| टिकाऊपन | ✅ हाँ |
| सिंक्रोनस | ✅ हाँ |
| बदलाव पर नज़र | ✅ हाँ (एक ही ऑरिजिन पर) |
| खोज | ✅ हाँ |
| सूची बनाना | ✅ हाँ |
| क्षमता | ब्राउज़र और डिवाइस पर उपलब्ध स्टोरेज के हिसाब से |
| परफ़ॉर्मेंस | 🚀 तेज़ |
| TTL का सपोर्ट | ✅ हाँ (ख़ुद करना होता है) |
| बैच का सपोर्ट | ✅ हाँ |
| ट्रांज़ैक्शन का सपोर्ट | ❌ नहीं |

## साझा स्टोरेज {#shared-storage-areas}

`localStorage` उसी ऑरिजिन की बाक़ी हर स्क्रिप्ट के साथ साझा होता है। 3.0.0 से यह अडैप्टर डिफ़ॉल्ट रूप से कीज़ में `strata:` प्रीफ़िक्स लगाता है। `keyPrefix: false` तभी सेट करें जब किसी दूसरी स्क्रिप्ट को ठीक वही असली की पढ़नी हो; बिना प्रीफ़िक्स वाली पुरानी कीज़ पढ़े जाने पर माइग्रेट हो सकती हैं।

**2.9.0 से अडैप्टर अपना डेटा उसकी बनावट से पहचानता है**: कोई की उसकी तभी मानी जाती है जब स्टोर की हुई वैल्यू से `StorageValue` रैपर वापस बन सके। बाक़ी सब छोड़ दिया जाता है।

असल में इसका मतलब यह है:

- `keys()` सिर्फ़ वही कीज़ लौटाता है जो इस लाइब्रेरी ने लिखी हों। किसी और की `localStorage` में डाली हुई की इसे **जान-बूझकर** नहीं दिखती।
- TTL की सफ़ाई और `clear()` किसी दूसरे ऐप का डेटा कभी न पढ़ते हैं, न मिटाते हैं, न उसके बारे में लॉग करते हैं।
- जो वैल्यू हमारी नहीं है, वह **एरर नहीं है**; वह इस बात का सबूत है कि की किसी और की है। उसे छोड़ दिया जाता है और `debug` पर बताया जाता है। `logger.error` सिर्फ़ उस की के लिए है जिस पर हमारा रैपर हो और फिर भी वह विफल हो, और स्टोरेज तक पहुँचने की असली ख़राबी के लिए, जैसे ब्लॉक किया हुआ ऑरिजिन।

```typescript
import { setLogLevel } from 'strata-storage';
setLogLevel('debug');   // names every skipped key and why
```

:::note 2.9.0 से पहले
ख़ाली प्रीफ़िक्स होने पर अडैप्टर ऑरिजिन की हर की को अपना मान लेता था। वह हर TTL सफ़ाई पर `Failed to get key <foreign-key> from localStorage: SyntaxError…` लॉग करता था, `keys()` से दूसरों की कीज़ लौटाता था, और दूसरे की ऐसी की मिटा सकता था जिसके JSON में इत्तेफ़ाक़ से बीत चुका `expires` हो। प्रीफ़िक्स या namespace सेट करना कीज़ को साफ़-सुथरा रखने की अच्छी आदत अब भी है; पर दूसरों की कीज़ से दूर रहने के लिए लाइब्रेरी को अब इसकी ज़रूरत नहीं।
:::

## इस्तेमाल {#usage}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();

// Explicitly use localStorage
await storage.set('preference', value, { storage: 'localStorage' });
```

## कॉन्फ़िगरेशन {#configuration}

```typescript
const storage = defineStorage({
  adapters: {
    localStorage: {
      prefix: 'myapp_'
    }
  }
});
```

### कॉन्फ़िगरेशन के विकल्प {#configuration-options}

- `prefix` (string): इस अडैप्टर की असली कीज़ का प्रीफ़िक्स। इंस्टेंस के स्तर का `keyPrefix` डिफ़ॉल्ट रूप से `strata:` है और किसी जाने-पहचाने बाहरी रीडर के लिए `false` किया जा सकता है; अडैप्टर का प्रीफ़िक्स उससे ऊपर माना जाता है। अपनी स्टोर की हुई वैल्यू को अडैप्टर तब भी रैपर की बनावट से ही पहचानता है।

## फ़ीचर {#features}

### टैब के बीच सिंक {#cross-tab-synchronization}

```typescript
// Changes are synchronized across tabs
storage.subscribe((change) => {
  if (change.source === 'remote') {
    console.log(`Tab updated ${change.key}`);
  }
}, { storage: 'localStorage' });
```

### डोमेन पर टिके रहना {#domain-persistence}

```typescript
// Data persists for the domain
await storage.set('userData', user, { storage: 'localStorage' });
// Available after browser restart
```

### सिंक्रोनस काम {#synchronous-operations}

```typescript
// LocalStorage operations are synchronous under the hood
// But Strata wraps them in promises for consistency
const value = await storage.get('key', { storage: 'localStorage' });
```

## कहाँ काम आता है {#use-cases}

### 1. यूज़र की पसंद {#1-user-preferences}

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

### 2. फ़ॉर्म का ड्राफ़्ट सेव करना {#2-form-draft-saving}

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

### 3. शॉपिंग कार्ट {#3-shopping-cart}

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

### 4. ऑफ़लाइन क्यू {#4-offline-queue}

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

## स्टोरेज की सीमाएँ {#storage-limits}

ब्राउज़र के स्टोरेज की सीमा ब्राउज़र, डिवाइस, ऑरिजिन, प्राइवेट ब्राउज़िंग और डिस्क पर इस समय ख़ाली जगह के हिसाब से बदलती है। मानकर चलें कि लिखते समय कोटा वाला एरर आ सकता है; हर ब्राउज़र की कोई तय क्षमता मानकर डिज़ाइन न करें।

### कोटा वाले एरर संभालना {#handling-quota-errors}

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

## अलग ऑरिजिन की सीमाएँ {#cross-origin-limitations}

```typescript
// LocalStorage is bound to origin (protocol + domain + port)
// https://example.com cannot access http://example.com localStorage
// example.com:3000 cannot access example.com:3001 localStorage

// Use a consistent origin or implement cross-origin communication
if (window.location.origin === 'https://app.example.com') {
  await storage.set('data', value, { storage: 'localStorage' });
}
```

## अच्छे तरीक़े {#best-practices}

### 1. प्रीफ़िक्स इस्तेमाल करें {#1-use-prefixes}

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

### 2. वर्शन रखें {#2-implement-versioning}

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

### 3. स्टोरेज इवेंट संभालें {#3-handle-storage-events}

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

### 4. बड़ा डेटा कम्प्रेस करें {#4-compress-large-data}

```typescript
import { defineStorage } from 'strata-storage';

const compressedStorage = defineStorage({ compression: { enabled: true } });
await compressedStorage.set('largeData', data, {
  storage: 'localStorage',
  compress: true,
});
```

कम्प्रेशन तभी चलता है जब इंस्टेंस में `compression.enabled: true` हो; सिर्फ़ किसी एक लिखाई पर फ़्लैग लगाने से कम्प्रेसर नहीं बनता। जिस वैल्यू का आकार घटे नहीं, उसे यह बिना कम्प्रेस किए छोड़ सकता है।

## परफ़ॉर्मेंस से जुड़ी बातें {#performance-considerations}

### 1. रोकने वाले काम {#1-blocking-operations}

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

### 2. JSON में बदलना {#2-json-serialization}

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

## सुरक्षा से जुड़ी बातें {#security-considerations}

### 1. संवेदनशील डेटा नहीं {#1-no-sensitive-data}

अकाउंट के पासवर्ड क्लाइंट की ओर के किसी भी अडैप्टर में न रखें। ब्राउज़र का `localStorage` उसी ऑरिजिन की स्क्रिप्ट पढ़ सकती हैं। Capacitor ऐप डिवाइस पर रखी लॉगिन जानकारी के लिए नेटिव `secure` अडैप्टर रजिस्टर कर सकता है, पर वह न सर्वर का साइन इन सेशन है, न ब्राउज़र का फ़ॉलबैक।

### 2. XSS की कमज़ोरियाँ {#2-xss-vulnerabilities}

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

## माइग्रेशन और फ़ॉलबैक {#migration-and-fallbacks}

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

## डीबग करना {#debugging}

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

## यह भी देखें {#see-also}

- [स्टोरेज अडैप्टर: एक नज़र में](../README.md)
- [SessionStorage अडैप्टर](./sessionstorage.md) - सेशन तक का स्टोरेज
- [IndexedDB अडैप्टर](./indexeddb.md) - बड़े डेटा के लिए स्टोरेज
- [टैब के बीच सिंक की गाइड](../../../guides/features/sync.md)
