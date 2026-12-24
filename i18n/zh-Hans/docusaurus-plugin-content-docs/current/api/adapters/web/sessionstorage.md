---
description: "Strata Storage 的 sessionStorage 适配器在标签页关闭之前保存值：设置、选项、标签页隔离，以及会话中的值怎样清理。"
---

# SessionStorage 适配器

使用 sessionStorage API、限于会话的浏览器存储。

## 概览 {#overview}

SessionStorage 适配器提供临时存储，在浏览器标签页或窗口的会话期间有效。标签页关闭时数据会清除。

### 能力 {#capabilities}

| 功能 | 支持情况 |
|---------|----------|
| 持久性 | 🔄 仅限会话 |
| 同步 | ✅ 是 |
| 可观察 | ✅ 是（同一标签页内的变化；没有跨标签页同步） |
| 可搜索 | ✅ 是 |
| 可遍历 | ✅ 是 |
| 容量 | 随浏览器和设备可用存储空间而不同 |
| 性能 | 🚀 快 |
| TTL 支持 | ✅ 是（手动） |
| 批量操作 | ✅ 是 |
| 事务支持 | ❌ 否 |

:::info 共用的存储区：键的归属
这个存储区由同源的所有脚本共用。从 3.0.0 起，适配器默认给键加上 `strata:` 前缀。从 2.9.0 起，适配器还会检查存储的 `StorageValue` 包装，所以 `keys()`、TTL 清理和 `clear()` 绝不碰这个库没有写过的数据。由其他程序写在这里的键，对 `keys()` 有意不可见；`setLogLevel('debug')` 会显示跳过了什么。完整说明：[配置 ▸ 键的归属](../../../configuration.md#key-ownership)。
:::

## 用法 {#usage}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();

// Explicitly use sessionStorage
await storage.set('sessionData', data, { storage: 'sessionStorage' });
```

## 配置 {#configuration}

```typescript
const storage = defineStorage({
  adapters: {
    sessionStorage: {
      prefix: 'session_'
    }
  }
});
```

### 配置选项 {#configuration-options}

- `prefix`（字符串）：物理键前缀。实例级别的默认值是 `strata:`；这个适配器选项会覆盖它。序列化回调不属于 `StrataConfig`。

## 功能 {#features}

### 标签页隔离 {#tab-isolation}

```typescript
// Each tab has its own sessionStorage
// Tab 1
await storage.set('tabId', 'tab1', { storage: 'sessionStorage' });

// Tab 2 (different tab)
const tabId = await storage.get('tabId', { storage: 'sessionStorage' });
console.log(tabId); // null - different session
```

### 会话内保留 {#session-persistence}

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

### 自动清理 {#automatic-cleanup}

```typescript
// No manual cleanup needed - cleared when tab closes
await storage.set('tempData', data, { storage: 'sessionStorage' });
// Automatically cleared when user closes the tab
```

## 使用场景 {#use-cases}

### 1. 多步骤表单 {#1-multi-step-forms}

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

### 2. 购物会话 {#2-shopping-session}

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

### 3. 已登录页面的临时状态 {#3-temporary-signed-in-page-state}

这里只保存可以重新创建的界面状态，例如选中的标签或未完成的搜索。凭据请交给认证系统管理；`sessionStorage` 中的值可以被页面上的脚本读取，也无法证明用户已经登录。

### 4. 页面状态管理 {#4-page-state-management}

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

## 存储行为 {#storage-behavior}

### 复制标签页 {#tab-duplication}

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

### 导航行为 {#navigation-behavior}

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

## 最佳实践 {#best-practices}

### 1. 用于临时状态 {#1-use-for-temporary-state}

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

### 2. 设计恢复途径 {#2-implement-recovery}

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

### 3. 清理敏感数据 {#3-clean-up-sensitive-data}

```typescript
// Clear recreatable session data explicitly on sign-out.
class SecureSession {
  async logout() {
    await storage.clear({ storage: 'sessionStorage', prefix: 'session_' });
  }
}
```

### 4. 处理标签页之间的通信 {#4-handle-tab-communication}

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

## 性能优化 {#performance-optimization}

### 1. 尽量减少存储大小 {#1-minimize-storage-size}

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

### 2. 批量操作 {#2-batch-operations}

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

## 安全考虑 {#security-considerations}

### 1. 会话令牌 {#1-session-tokens}

不要把存在浏览器中的 user agent、源或过期字段当作有效登录的证明。服务器必须在每个受保护的请求中校验自己的会话或访问令牌。避免把可以重复使用的凭据放进浏览器存储。

### 2. 数据敏感性 {#2-data-sensitivity}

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

## 与 LocalStorage 对比 {#comparison-with-localstorage}

| 功能 | SessionStorage | LocalStorage |
|---------|---------------|---------------|
| 持久性 | 标签页会话 | 永久 |
| 共享范围 | 限于标签页 | 整个域名 |
| 容量 | 取决于浏览器 | 取决于浏览器 |
| 使用场景 | 临时状态 | 用户偏好设置 |
| 自动清理 | 是（关闭标签页时） | 否 |

## 迁移策略 {#migration-strategy}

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

## 另请参阅 {#see-also}

- [存储适配器概览](../README.md)
- [LocalStorage 适配器](./localstorage.md) - 持久存储
- [Memory 适配器](./memory.md) - 不持久的替代
