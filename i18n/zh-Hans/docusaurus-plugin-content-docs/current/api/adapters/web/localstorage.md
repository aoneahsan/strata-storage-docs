---
description: "Strata Storage 的 localStorage 适配器：使用 strata: 键前缀的浏览器持久存储、共用的存储区、跨标签页变更事件和它的选项。"
---

# LocalStorage 适配器

使用 localStorage API 的浏览器持久存储。

## 概览 {#overview}

LocalStorage 适配器在网页浏览器中提供简单、同步、持久的存储。数据在浏览器会话之间和页面重新加载之后都会保留。

### 能力 {#capabilities}

| 功能 | 支持情况 |
|---------|----------|
| 持久性 | ✅ 是 |
| 同步 | ✅ 是 |
| 可观察 | ✅ 是（同源） |
| 可搜索 | ✅ 是 |
| 可遍历 | ✅ 是 |
| 容量 | 随浏览器和设备可用存储空间而不同 |
| 性能 | 🚀 快 |
| TTL 支持 | ✅ 是（手动） |
| 批量操作 | ✅ 是 |
| 事务支持 | ❌ 否 |

## 共用的存储区 {#shared-storage-areas}

`localStorage` 由同源的所有脚本共用。从 3.0.0 起，这个适配器默认给键加上 `strata:` 前缀。只有当其他脚本必须读取确切的物理键时，才设置 `keyPrefix: false`；没有前缀的旧键可以在读取时迁移。

**从 2.9.0 起，适配器按形状识别自己的数据**：只有当存储的值能反序列化为 `StorageValue` 包装时，键才算它的。其他的都会跳过。

实际意味着：

- `keys()` 只返回这个库写入的键。由其他程序放进 `localStorage` 的键，对它来说**有意**不可见。
- TTL 清理和 `clear()` 绝不读取、删除其他应用的数据，也不为它们写日志。
- 值不是我们的，**不算错误**，它说明键属于别人。它会被跳过，并以 `debug` 级别报告。`logger.error` 只用于带有我们自己的包装却仍然失败的键，以及真正的存储访问故障，例如源被屏蔽。

```typescript
import { setLogLevel } from 'strata-storage';
setLogLevel('debug');   // names every skipped key and why
```

:::note 2.9.0 之前
空前缀让适配器把同源的每个键都当作自己的。它每次 TTL 清理都会记录 `Failed to get key <foreign-key> from localStorage: SyntaxError…`，`keys()` 会返回外来的键，还可能删除外来的键，只因为它的 JSON 里恰好带有已过期的 `expires`。为了键空间整洁，设置前缀或 namespace 仍然是好习惯，但让这个库不碰别人的键，已经不再靠它了。
:::

## 用法 {#usage}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();

// Explicitly use localStorage
await storage.set('preference', value, { storage: 'localStorage' });
```

## 配置 {#configuration}

```typescript
const storage = defineStorage({
  adapters: {
    localStorage: {
      prefix: 'myapp_'
    }
  }
});
```

### 配置选项 {#configuration-options}

- `prefix`（字符串）：这个适配器的物理键前缀。实例级别的 `keyPrefix` 默认为 `strata:`，如果有已知的外部读取程序，可以设为 `false`；适配器前缀会覆盖它。适配器仍然按包装的形状识别自己存储的值。

## 功能 {#features}

### 跨标签页同步 {#cross-tab-synchronization}

```typescript
// Changes are synchronized across tabs
storage.subscribe((change) => {
  if (change.source === 'remote') {
    console.log(`Tab updated ${change.key}`);
  }
}, { storage: 'localStorage' });
```

### 按域名持久保存 {#domain-persistence}

```typescript
// Data persists for the domain
await storage.set('userData', user, { storage: 'localStorage' });
// Available after browser restart
```

### 同步操作 {#synchronous-operations}

```typescript
// LocalStorage operations are synchronous under the hood
// But Strata wraps them in promises for consistency
const value = await storage.get('key', { storage: 'localStorage' });
```

## 使用场景 {#use-cases}

### 1. 用户偏好设置 {#1-user-preferences}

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

### 2. 保存表单草稿 {#2-form-draft-saving}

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

### 3. 购物车 {#3-shopping-cart}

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

### 4. 离线队列 {#4-offline-queue}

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

## 存储上限 {#storage-limits}

浏览器的存储上限随浏览器、设备、源、隐私浏览模式和当前磁盘空间而不同。请把配额错误当作写入可能出现的结果来处理，不要按某个浏览器的固定容量来设计。

### 处理配额错误 {#handling-quota-errors}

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

## 跨源限制 {#cross-origin-limitations}

```typescript
// LocalStorage is bound to origin (protocol + domain + port)
// https://example.com cannot access http://example.com localStorage
// example.com:3000 cannot access example.com:3001 localStorage

// Use a consistent origin or implement cross-origin communication
if (window.location.origin === 'https://app.example.com') {
  await storage.set('data', value, { storage: 'localStorage' });
}
```

## 最佳实践 {#best-practices}

### 1. 使用前缀 {#1-use-prefixes}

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

### 2. 加入版本控制 {#2-implement-versioning}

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

### 3. 处理 storage 事件 {#3-handle-storage-events}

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

### 4. 压缩大型数据 {#4-compress-large-data}

```typescript
import { defineStorage } from 'strata-storage';

const compressedStorage = defineStorage({ compression: { enabled: true } });
await compressedStorage.set('largeData', data, {
  storage: 'localStorage',
  compress: true,
});
```

只有实例设置了 `compression.enabled: true` 时才会压缩；仅在单次写入时加标志，不会创建压缩器。如果压缩后不会变小，值可能会保持未压缩。

## 性能考虑 {#performance-considerations}

### 1. 阻塞操作 {#1-blocking-operations}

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

### 2. JSON 序列化 {#2-json-serialization}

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

## 安全考虑 {#security-considerations}

### 1. 不存放敏感数据 {#1-no-sensitive-data}

不要把账户密码存进任何客户端适配器。浏览器的 `localStorage` 可以被同源的脚本读取。Capacitor 应用可以注册原生的 `secure` 适配器来保存设备上的凭据，但它不是服务器认证会话，也不是浏览器的后备方案。

### 2. XSS 漏洞 {#2-xss-vulnerabilities}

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

## 迁移和回退 {#migration-and-fallbacks}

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

## 调试 {#debugging}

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

## 另请参阅 {#see-also}

- [存储适配器概览](../README.md)
- [SessionStorage 适配器](./sessionstorage.md) - 限于会话的存储
- [IndexedDB 适配器](./indexeddb.md) - 大容量存储
- [跨标签页同步指南](../../../guides/features/sync.md)
