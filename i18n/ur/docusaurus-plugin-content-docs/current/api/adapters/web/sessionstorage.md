---
description: "Strata Storage کا sessionStorage اڈاپٹر ایک براؤزر ٹیب کے بند ہونے تک ویلیوز رکھتا ہے: سیٹ اپ، آپشنز، ٹیبز کی علیحدگی اور سیشن کی ویلیوز کی صفائی۔"
---

# SessionStorage اڈاپٹر

sessionStorage API سے براؤزر میں سیشن تک کی اسٹوریج۔

## جائزہ {#overview}

SessionStorage اڈاپٹر عارضی اسٹوریج دیتا ہے، جو براؤزر کے ٹیب یا ونڈو کے سیشن تک رہتی ہے۔ ٹیب بند ہونے پر ڈیٹا مٹ جاتا ہے۔

### صلاحیتیں {#capabilities}

| خصوصیت | سپورٹ |
|---------|----------|
| پائیداری | 🔄 صرف سیشن تک |
| سنکرونس | ✅ ہاں |
| تبدیلی پر نظر | ✅ ہاں (اسی ٹیب کی تبدیلیاں؛ ٹیبز کے درمیان سنک نہیں) |
| تلاش | ✅ ہاں |
| فہرست بنانا | ✅ ہاں |
| گنجائش | براؤزر اور ڈیوائس پر دستیاب اسٹوریج کے حساب سے |
| کارکردگی | 🚀 تیز |
| TTL سپورٹ | ✅ ہاں (خود کرنا ہوتا ہے) |
| بیچ سپورٹ | ✅ ہاں |
| ٹرانزیکشن سپورٹ | ❌ نہیں |

:::info مشترکہ اسٹوریج: کیز کس کی ہیں
یہ جگہ اسی اوریجن کے باقی ہر اسکرپٹ کے ساتھ مشترک ہوتی ہے۔ 3.0.0 سے اڈاپٹر ڈیفالٹ طور پر کیز میں `strata:` کا سابقہ لگاتا ہے۔ 2.9.0 سے اڈاپٹر محفوظ `StorageValue` ریپر کو بھی جانچتا ہے، اس لیے `keys()`، TTL کی صفائی اور `clear()` ایسے ڈیٹا کو کبھی نہیں چھوتے جو اس لائبریری نے نہ لکھا ہو۔ کسی اور کی یہاں لکھی ہوئی کی `keys()` کو جان بوجھ کر نظر نہیں آتی؛ کیا چھوڑا جا رہا ہے، یہ `setLogLevel('debug')` سے نظر آتا ہے۔ پوری تفصیل: [کنفیگریشن ▸ کیز کس کی ہیں](../../../configuration.md#key-ownership)۔
:::

## استعمال {#usage}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();

// Explicitly use sessionStorage
await storage.set('sessionData', data, { storage: 'sessionStorage' });
```

## کنفیگریشن {#configuration}

```typescript
const storage = defineStorage({
  adapters: {
    sessionStorage: {
      prefix: 'session_'
    }
  }
});
```

### کنفیگریشن کے آپشنز {#configuration-options}

- `prefix` (string): اصل کی کا سابقہ۔ انسٹنس کی سطح پر ڈیفالٹ `strata:` ہے؛ اڈاپٹر کا یہ آپشن اس پر ترجیح رکھتا ہے۔ سیریلائز کرنے والے کال بیک `StrataConfig` کا حصہ نہیں ہیں۔

## خصوصیات {#features}

### ٹیبز کی علیحدگی {#tab-isolation}

```typescript
// Each tab has its own sessionStorage
// Tab 1
await storage.set('tabId', 'tab1', { storage: 'sessionStorage' });

// Tab 2 (different tab)
const tabId = await storage.get('tabId', { storage: 'sessionStorage' });
console.log(tabId); // null - different session
```

### سیشن کے دوران برقرار رہنا {#session-persistence}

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

### خود بخود صفائی {#automatic-cleanup}

```typescript
// No manual cleanup needed - cleared when tab closes
await storage.set('tempData', data, { storage: 'sessionStorage' });
// Automatically cleared when user closes the tab
```

## کہاں کام آتا ہے {#use-cases}

### 1. کئی مرحلوں والے فارم {#1-multi-step-forms}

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

### 2. خریداری کا سیشن {#2-shopping-session}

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

### 3. سائن اِن کیے ہوئے صفحے کی عارضی حالت {#3-temporary-signed-in-page-state}

یہاں صرف انٹرفیس کی ایسی حالت رکھیں جو دوبارہ بن سکے، جیسے چنا ہوا ٹیب یا ادھوری تلاش۔ لاگ اِن معلومات اپنے توثیقی نظام کو سنبھالنے دیں؛ `sessionStorage` کی ویلیو صفحے کے اسکرپٹس پڑھ سکتے ہیں اور اس سے یہ ثابت نہیں ہوتا کہ کوئی سائن اِن ہے۔

### 4. صفحے کی حالت سنبھالنا {#4-page-state-management}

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

## اسٹوریج کا رویہ {#storage-behavior}

### ٹیب کی نقل بنانا {#tab-duplication}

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

### نیویگیشن پر رویہ {#navigation-behavior}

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

## اچھے طریقے {#best-practices}

### 1. عارضی حالت کے لیے رکھیں {#1-use-for-temporary-state}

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

### 2. ریکوری کا انتظام کریں {#2-implement-recovery}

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

### 3. حساس ڈیٹا صاف کریں {#3-clean-up-sensitive-data}

```typescript
// Clear recreatable session data explicitly on sign-out.
class SecureSession {
  async logout() {
    await storage.clear({ storage: 'sessionStorage', prefix: 'session_' });
  }
}
```

### 4. ٹیبز کی آپس کی بات چیت سنبھالیں {#4-handle-tab-communication}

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

## کارکردگی بہتر کرنا {#performance-optimization}

### 1. اسٹوریج کا سائز کم رکھیں {#1-minimize-storage-size}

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

### 2. کام اکٹھے کریں {#2-batch-operations}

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

## سکیورٹی سے متعلق باتیں {#security-considerations}

### 1. سیشن ٹوکنز {#1-session-tokens}

براؤزر میں رکھے یوزر ایجنٹ، اوریجن یا میعاد کے فیلڈ کو درست لاگ اِن کا ثبوت نہ سمجھیں۔ ہر محفوظ ریکویسٹ پر سرور کو اپنا سیشن یا ایکسیس ٹوکن خود جانچنا ہوگا۔ بار بار کام آ سکنے والی لاگ اِن معلومات براؤزر اسٹوریج میں رکھنے سے بچیں۔

### 2. ڈیٹا کتنا حساس ہے {#2-data-sensitivity}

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

## LocalStorage سے موازنہ {#comparison-with-localstorage}

| خصوصیت | SessionStorage | LocalStorage |
|---------|---------------|---------------|
| پائیداری | ٹیب کا سیشن | مستقل |
| اشتراک | صرف اسی ٹیب میں | پورے ڈومین میں |
| گنجائش | براؤزر پر منحصر | براؤزر پر منحصر |
| کس کام کے لیے | عارضی حالت | صارف کی ترجیحات |
| خود بخود صفائی | ہاں (ٹیب بند ہونے پر) | نہیں |

## مائیگریشن کا طریقہ {#migration-strategy}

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

## یہ بھی دیکھیں {#see-also}

- [اسٹوریج اڈاپٹرز کا جائزہ](../README.md)
- [LocalStorage اڈاپٹر](./localstorage.md) - مستقل اسٹوریج
- [Memory اڈاپٹر](./memory.md) - برقرار نہ رہنے والا متبادل
