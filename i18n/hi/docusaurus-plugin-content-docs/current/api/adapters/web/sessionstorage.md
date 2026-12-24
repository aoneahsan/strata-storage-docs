---
description: "Strata Storage का sessionStorage अडैप्टर एक ब्राउज़र टैब के बंद होने तक वैल्यू रखता है: सेटअप, विकल्प, टैब का अलगाव और सेशन की वैल्यू की सफ़ाई।"
---

# SessionStorage अडैप्टर

sessionStorage API से ब्राउज़र में सेशन तक का स्टोरेज।

## एक नज़र में {#overview}

SessionStorage अडैप्टर अस्थायी स्टोरेज देता है, जो ब्राउज़र के टैब या विंडो के सेशन तक रहता है। टैब बंद होने पर डेटा मिट जाता है।

### क्षमताएँ {#capabilities}

| फ़ीचर | सपोर्ट |
|---------|----------|
| टिकाऊपन | 🔄 सिर्फ़ सेशन तक |
| सिंक्रोनस | ✅ हाँ |
| बदलाव पर नज़र | ✅ हाँ (उसी टैब के बदलाव; टैब के बीच सिंक नहीं) |
| खोज | ✅ हाँ |
| सूची बनाना | ✅ हाँ |
| क्षमता | ब्राउज़र और डिवाइस पर उपलब्ध स्टोरेज के हिसाब से |
| परफ़ॉर्मेंस | 🚀 तेज़ |
| TTL का सपोर्ट | ✅ हाँ (ख़ुद करना होता है) |
| बैच का सपोर्ट | ✅ हाँ |
| ट्रांज़ैक्शन का सपोर्ट | ❌ नहीं |

:::info साझा स्टोरेज: कीज़ किसकी हैं
यह जगह उसी ऑरिजिन की बाक़ी हर स्क्रिप्ट के साथ साझा होती है। 3.0.0 से अडैप्टर डिफ़ॉल्ट रूप से कीज़ में `strata:` प्रीफ़िक्स लगाता है। 2.9.0 से अडैप्टर स्टोर किए `StorageValue` रैपर को भी जाँचता है, इसलिए `keys()`, TTL की सफ़ाई और `clear()` ऐसे डेटा को कभी नहीं छूते जो इस लाइब्रेरी ने न लिखा हो। किसी और की यहाँ लिखी की `keys()` को जान-बूझकर नहीं दिखती; क्या छोड़ा जा रहा है, यह `setLogLevel('debug')` से दिखता है। पूरी जानकारी: [कॉन्फ़िगरेशन ▸ कीज़ किसकी हैं](../../../configuration.md#key-ownership)।
:::

## इस्तेमाल {#usage}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();

// Explicitly use sessionStorage
await storage.set('sessionData', data, { storage: 'sessionStorage' });
```

## कॉन्फ़िगरेशन {#configuration}

```typescript
const storage = defineStorage({
  adapters: {
    sessionStorage: {
      prefix: 'session_'
    }
  }
});
```

### कॉन्फ़िगरेशन के विकल्प {#configuration-options}

- `prefix` (string): असली की का प्रीफ़िक्स। इंस्टेंस के स्तर पर डिफ़ॉल्ट `strata:` है; अडैप्टर का यह विकल्प उससे ऊपर माना जाता है। सीरियलाइज़ करने वाले कॉलबैक `StrataConfig` का हिस्सा नहीं हैं।

## फ़ीचर {#features}

### टैब का अलगाव {#tab-isolation}

```typescript
// Each tab has its own sessionStorage
// Tab 1
await storage.set('tabId', 'tab1', { storage: 'sessionStorage' });

// Tab 2 (different tab)
const tabId = await storage.get('tabId', { storage: 'sessionStorage' });
console.log(tabId); // null - different session
```

### सेशन के दौरान टिके रहना {#session-persistence}

```typescript
// Data survives page refresh within the same tab
await storage.set('formProgress', { step: 3 }, { 
  storage: 'sessionStorage' 
});

// After page refresh (same tab)
const progress = await storage.get('formProgress', { 
  storage: 'sessionStorage' 
});
console.log(progress); // { step: 3 }
```

### अपने आप सफ़ाई {#automatic-cleanup}

```typescript
// No manual cleanup needed - cleared when tab closes
await storage.set('tempData', data, { storage: 'sessionStorage' });
// Automatically cleared when user closes the tab
```

## कहाँ काम आता है {#use-cases}

### 1. कई चरणों वाले फ़ॉर्म {#1-multi-step-forms}

```typescript
class FormWizard {
  private currentStep = 1;
  private formKey = 'wizard_data';
  
  async saveStep(stepData: unknown) {
    const existing = await this.getFormData();
    const updated = {
      ...existing,
      [`step${this.currentStep}`]: stepData,
      currentStep: this.currentStep,
      lastUpdated: Date.now()
    };
    
    await storage.set(this.formKey, updated, {
      storage: 'sessionStorage'
    });
  }
  
  async getFormData() {
    return await storage.get(this.formKey, {
      storage: 'sessionStorage'
    }) || {};
  }
  
  async nextStep() {
    this.currentStep++;
    await this.saveStep({ step: this.currentStep });
  }
  
  async submitForm() {
    const formData = await this.getFormData();
    await api.submitForm(formData);
    
    // Clear after submission
    await storage.remove(this.formKey, {
      storage: 'sessionStorage'
    });
  }
}
```

### 2. ख़रीदारी का सेशन {#2-shopping-session}

```typescript
class SessionCart {
  async addItem(item: CartItem) {
    const cart = await this.getCart();
    cart.items.push(item);
    cart.sessionId = cart.sessionId || generateSessionId();
    
    await storage.set('session_cart', cart, {
      storage: 'sessionStorage'
    });
  }
  
  async getCart() {
    return await storage.get('session_cart', {
      storage: 'sessionStorage'
    }) || { items: [], sessionId: null };
  }
  
  async convertToUser(userId: string) {
    const sessionCart = await this.getCart();
    
    // Move to persistent storage
    await storage.set(`cart:${userId}`, sessionCart, {
      storage: 'localStorage'
    });
    
    // Clear session cart
    await storage.remove('session_cart', {
      storage: 'sessionStorage'
    });
  }
}
```

### 3. साइन इन किए पेज की अस्थायी स्थिति {#3-temporary-signed-in-page-state}

यहाँ सिर्फ़ इंटरफ़ेस की ऐसी स्थिति रखें जो दोबारा बन सके, जैसे चुना हुआ टैब या अधूरी खोज। लॉगिन जानकारी अपने ऑथेंटिकेशन सिस्टम को संभालने दें; `sessionStorage` की वैल्यू पेज की स्क्रिप्ट पढ़ सकती हैं और उससे यह साबित नहीं होता कि कोई साइन इन है।

### 4. पेज की स्थिति संभालना {#4-page-state-management}

```typescript
class PageStateManager {
  async saveScrollPosition(page: string) {
    await storage.set(`scroll:${page}`, {
      x: window.scrollX,
      y: window.scrollY,
      timestamp: Date.now()
    }, {
      storage: 'sessionStorage'
    });
  }
  
  async restoreScrollPosition(page: string) {
    const position = await storage.get(`scroll:${page}`, {
      storage: 'sessionStorage'
    });
    
    if (position) {
      window.scrollTo(position.x, position.y);
    }
  }
  
  async saveFilters(filters: FilterOptions) {
    await storage.set('page_filters', filters, {
      storage: 'sessionStorage'
    });
  }
  
  async getFilters() {
    return await storage.get('page_filters', {
      storage: 'sessionStorage'
    });
  }
}
```

## स्टोरेज का व्यवहार {#storage-behavior}

### टैब की नक़ल बनाना {#tab-duplication}

```typescript
// When duplicating a tab, sessionStorage is copied
// Original tab
await storage.set('data', { value: 1 }, { 
  storage: 'sessionStorage' 
});

// Duplicated tab starts with same data
const data = await storage.get('data', { 
  storage: 'sessionStorage' 
});
console.log(data); // { value: 1 }

// But changes are independent
await storage.set('data', { value: 2 }, { 
  storage: 'sessionStorage' 
});
// Original tab still has { value: 1 }
```

### नेविगेशन पर व्यवहार {#navigation-behavior}

```typescript
// SessionStorage persists across:
// - Page refresh (F5)
// - Navigation within same origin
// - History back/forward

// SessionStorage is cleared when:
// - Tab is closed
// - Browser is closed
// - New tab is opened (even to same URL)
```

## अच्छे तरीक़े {#best-practices}

### 1. अस्थायी स्थिति के लिए रखें {#1-use-for-temporary-state}

```typescript
// Good: Temporary form data
await storage.set('formDraft', draft, { 
  storage: 'sessionStorage' 
});

// Bad: User preferences (use localStorage)
await storage.set('theme', 'dark', { 
  storage: 'localStorage' // Better choice
});
```

### 2. वापस लाने का इंतज़ाम करें {#2-implement-recovery}

```typescript
class SessionManager {
  async getOrCreate(key: string, factory: () => Promise<unknown>) {
    let value = await storage.get(key, { 
      storage: 'sessionStorage' 
    });
    
    if (!value) {
      value = await factory();
      await storage.set(key, value, { 
        storage: 'sessionStorage' 
      });
    }
    
    return value;
  }
}

// Usage
const sessionId = await sessionManager.getOrCreate(
  'sessionId',
  async () => generateSessionId()
);
```

### 3. संवेदनशील डेटा साफ़ करें {#3-clean-up-sensitive-data}

```typescript
// Clear recreatable session data explicitly on sign-out.
class SecureSession {
  async logout() {
    await storage.clear({ storage: 'sessionStorage', prefix: 'session_' });
  }
}
```

### 4. टैब के बीच बातचीत संभालें {#4-handle-tab-communication}

```typescript
// Since sessionStorage doesn't sync between tabs,
// use localStorage or BroadcastChannel for tab communication

class TabCoordinator {
  async setLeaderTab() {
    const tabId = generateTabId();
    
    // Store in session
    await storage.set('tabId', tabId, {
      storage: 'sessionStorage'
    });
    
    // Announce to other tabs via localStorage
    await storage.set('activeTab', tabId, {
      storage: 'localStorage',
      ttl: 5000 // 5 second heartbeat
    });
  }
}
```

## परफ़ॉर्मेंस बेहतर करना {#performance-optimization}

### 1. स्टोरेज का आकार कम रखें {#1-minimize-storage-size}

```typescript
// SessionStorage has same size limits as localStorage
// Keep data compact

interface CompactSession {
  id: string;
  s: number; // start time
  u: number; // last update
  d: unknown; // data
}

// Use short keys for frequently accessed data
await storage.set('s', compactSession, {
  storage: 'sessionStorage'
});
```

### 2. काम एक साथ करें {#2-batch-operations}

```typescript
// Batch multiple operations
const updates = [
  { key: 'view1', value: data1 },
  { key: 'view2', value: data2 },
  { key: 'view3', value: data3 }
];

for (const { key, value } of updates) {
  await storage.set(key, value, { 
    storage: 'sessionStorage' 
  });
}
```

## सुरक्षा से जुड़ी बातें {#security-considerations}

### 1. सेशन टोकन {#1-session-tokens}

ब्राउज़र में रखे यूज़र एजेंट, ऑरिजिन या समय-सीमा वाले फ़ील्ड को सही लॉगिन का सबूत न मानें। हर सुरक्षित रिक्वेस्ट पर सर्वर को अपना सेशन या ऐक्सेस टोकन ख़ुद जाँचना होगा। बार-बार काम आ सकने वाली लॉगिन जानकारी ब्राउज़र स्टोरेज में रखने से बचें।

### 2. डेटा कितना संवेदनशील है {#2-data-sensitivity}

```typescript
// Be cautious with sensitive data
// SessionStorage is accessible via JavaScript

// Encryption requires a password supplied separately from browser storage.
await storage.set('sensitiveData', data, {
  storage: 'sessionStorage',
  encrypt: true,
  encryptionPassword: sessionKey
});
```

## LocalStorage से तुलना {#comparison-with-localstorage}

| फ़ीचर | SessionStorage | LocalStorage |
|---------|---------------|---------------|
| टिकाऊपन | टैब का सेशन | स्थायी |
| साझा होना | सिर्फ़ उसी टैब में | पूरे डोमेन में |
| क्षमता | ब्राउज़र पर निर्भर | ब्राउज़र पर निर्भर |
| किस काम के लिए | अस्थायी स्थिति | यूज़र की पसंद |
| अपने आप सफ़ाई | हाँ (टैब बंद होने पर) | नहीं |

## माइग्रेशन का तरीक़ा {#migration-strategy}

```typescript
// Graceful fallback when sessionStorage unavailable
const sessionFallback = ['sessionStorage', 'memory'];

await storage.set('data', value, {
  storage: sessionFallback
});

// Detect private browsing mode
function hasSessionStorage() {
  try {
    const test = '__test__';
    sessionStorage.setItem(test, test);
    sessionStorage.removeItem(test);
    return true;
  } catch {
    return false;
  }
}
```

## यह भी देखें {#see-also}

- [स्टोरेज अडैप्टर: एक नज़र में](../README.md)
- [LocalStorage अडैप्टर](./localstorage.md) - टिकाऊ स्टोरेज
- [Memory अडैप्टर](./memory.md) - न टिकने वाला विकल्प
