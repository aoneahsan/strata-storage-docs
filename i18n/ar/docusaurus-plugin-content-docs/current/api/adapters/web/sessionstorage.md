---
description: "يحفظ محوّل sessionStorage في Strata Storage القيم لعلامة تبويب واحدة حتى إغلاقها: الإعداد والخيارات وعزل علامات التبويب وتنظيف قيم الجلسة."
---

# محوّل SessionStorage

تخزين في المتصفح على نطاق الجلسة عبر واجهة sessionStorage.

## نظرة عامة {#overview}

يقدم محوّل SessionStorage تخزينًا مؤقتًا يبقى طوال جلسة علامة التبويب أو النافذة. وتُمحى البيانات عند إغلاق علامة التبويب.

### القدرات {#capabilities}

| الميزة | الدعم |
|---------|----------|
| الدوام | 🔄 الجلسة فقط |
| التزامن | ✅ نعم |
| قابلية المراقبة | ✅ نعم (تغييرات علامة التبويب نفسها؛ بلا مزامنة بين علامات التبويب) |
| قابلية البحث | ✅ نعم |
| قابلية السرد | ✅ نعم |
| السعة | تختلف حسب المتصفح ومساحة التخزين المتاحة على الجهاز |
| الأداء | 🚀 سريع |
| دعم TTL | ✅ نعم (يدويًا) |
| دعم الدفعات | ✅ نعم |
| دعم المعاملات | ❌ لا |

:::info منطقة تخزين مشتركة: ملكية المفاتيح
تتشارك كل السكربتات الأخرى على الأصل نفسه هذه المنطقة. ومنذ 3.0.0 يضيف المحوّل البادئة `strata:` إلى المفاتيح افتراضيًا. كما يتحقق منذ 2.9.0 من غلاف `StorageValue` المخزّن، فلا تمس `keys()` ولا مسح TTL ولا `clear()` بيانات لم تكتبها هذه المكتبة. والمفتاح الذي يكتبه هنا أي شيء آخر غير مرئي لـ `keys()` بحكم التصميم؛ وتُظهر `setLogLevel('debug')` ما يجري تخطيه. الشرح الكامل: [الإعدادات ▸ ملكية المفاتيح](../../../configuration.md#key-ownership).
:::

## الاستخدام {#usage}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();

// Explicitly use sessionStorage
await storage.set('sessionData', data, { storage: 'sessionStorage' });
```

## الإعدادات {#configuration}

```typescript
const storage = defineStorage({
  adapters: {
    sessionStorage: {
      prefix: 'session_'
    }
  }
});
```

### خيارات الضبط {#configuration-options}

- `prefix` (نص): بادئة المفتاح الفعلي. القيمة الافتراضية على مستوى المثيل هي `strata:`؛ وخيار المحوّل هذا يتقدم عليها. ولا تدخل دوال التحويل إلى نص ضمن `StrataConfig`.

## الميزات {#features}

### عزل علامات التبويب {#tab-isolation}

```typescript
// Each tab has its own sessionStorage
// Tab 1
await storage.set('tabId', 'tab1', { storage: 'sessionStorage' });

// Tab 2 (different tab)
const tabId = await storage.get('tabId', { storage: 'sessionStorage' });
console.log(tabId); // null - different session
```

### الدوام خلال الجلسة {#session-persistence}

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

### التنظيف التلقائي {#automatic-cleanup}

```typescript
// No manual cleanup needed - cleared when tab closes
await storage.set('tempData', data, { storage: 'sessionStorage' });
// Automatically cleared when user closes the tab
```

## حالات الاستخدام {#use-cases}

### 1. نماذج متعددة الخطوات {#1-multi-step-forms}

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

### 2. جلسة تسوق {#2-shopping-session}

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

### 3. حالة مؤقتة لصفحة بعد تسجيل الدخول {#3-temporary-signed-in-page-state}

لا ينبغي أن يُحفظ هنا إلا حالة واجهة يمكن إعادة إنشائها، مثل علامة التبويب المختارة أو بحث لم يكتمل. أما بيانات الاعتماد فيديرها نظام المصادقة؛ فالقيمة في `sessionStorage` تقرؤها سكربتات الصفحة ولا تثبت أن المستخدم سجّل الدخول.

### 4. إدارة حالة الصفحة {#4-page-state-management}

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

## سلوك التخزين {#storage-behavior}

### تكرار علامة التبويب {#tab-duplication}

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

### السلوك عند التنقل {#navigation-behavior}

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

## أفضل الممارسات {#best-practices}

### 1. الاستخدام للحالة المؤقتة {#1-use-for-temporary-state}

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

### 2. توفير الاسترداد {#2-implement-recovery}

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

### 3. تنظيف البيانات الحساسة {#3-clean-up-sensitive-data}

```typescript
// Clear recreatable session data explicitly on sign-out.
class SecureSession {
  async logout() {
    await storage.clear({ storage: 'sessionStorage', prefix: 'session_' });
  }
}
```

### 4. التعامل مع التواصل بين علامات التبويب {#4-handle-tab-communication}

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

## تحسين الأداء {#performance-optimization}

### 1. تقليل حجم التخزين {#1-minimize-storage-size}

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

### 2. تجميع العمليات {#2-batch-operations}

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

## اعتبارات الأمان {#security-considerations}

### 1. رموز الجلسة {#1-session-tokens}

لا يصح اعتبار وكيل المستخدم أو الأصل أو حقل انتهاء الصلاحية المخزّن في المتصفح دليلًا على تسجيل دخول صالح. يجب أن يتحقق الخادم من جلسته أو رمز الوصول لديه في كل طلب محمي. وينبغي تجنب وضع بيانات اعتماد قابلة لإعادة الاستخدام في تخزين المتصفح.

### 2. حساسية البيانات {#2-data-sensitivity}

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

## مقارنة مع LocalStorage {#comparison-with-localstorage}

| الميزة | SessionStorage | LocalStorage |
|---------|---------------|---------------|
| الدوام | جلسة علامة التبويب | دائم |
| المشاركة | خاصة بعلامة التبويب | على مستوى النطاق |
| السعة | حسب المتصفح | حسب المتصفح |
| حالة الاستخدام | حالة مؤقتة | تفضيلات المستخدم |
| تنظيف تلقائي | نعم (عند إغلاق علامة التبويب) | لا |

## استراتيجية الترحيل {#migration-strategy}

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

## انظر أيضًا {#see-also}

- [نظرة عامة على محوّلات التخزين](../README.md)
- [محوّل LocalStorage](./localstorage.md) - تخزين دائم
- [محوّل Memory](./memory.md) - بديل غير دائم
