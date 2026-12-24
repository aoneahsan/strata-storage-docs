---
description: "Strata Storage 的跨标签页同步 API：开启它，订阅一个键或一种模式，读取同源其他标签页发来的变更事件。"
---

# 同步 API

为浏览器应用提供实时的跨标签页同步。

## 概览 {#overview}

Strata Storage 会在多个浏览器标签页和窗口之间自动同步数据变化。一个标签页中的数据被修改后，其他标签页会立即收到通知并作出响应。

这项功能使用 BroadcastChannel API（现代浏览器），并回退到 storage 事件以支持更多浏览器。

> **已加固（v2.7.0）：** 来源 ID 用 `crypto.randomUUID()` 生成，收到的 BroadcastChannel 消息在应用之前会先校验。回退用的 storage 事件只适用于 localStorage（跨标签页）。

## 配置 {#configuration}

### 开启同步 {#enable-synchronization}

```typescript
import { Strata, defineStorage } from 'strata-storage';

const storage = defineStorage({
  sync: {
    enabled: true,
    storages: ['localStorage', 'indexedDB'], // Storages to keep in sync (optional)
  }
});

```

### 配置选项 {#configuration-options}

```typescript
interface SyncConfig {
  enabled?: boolean; // Enable/disable sync
  storages?: StorageType[]; // Which storages participate in sync
  conflictResolution?: 'latest' | 'merge' | ((conflicts: unknown[]) => unknown);
  // How to resolve concurrent writes (default: 'latest')
}
```

## 订阅变更 {#subscribing-to-changes}

### 基本订阅 {#basic-subscription}

订阅所有存储变更：

```typescript
const storage = defineStorage({
  sync: { enabled: true }
});


// Subscribe to changes
const unsubscribe = storage.subscribe((change) => {
  console.log('Change detected:', change);
  // {
  //   key: 'username',
  //   newValue: 'john_doe',
  //   oldValue: undefined,
  //   source: 'remote',
  //   storage: 'localStorage',
  //   timestamp: 1640000000000
  // }
});

// Unsubscribe when done
unsubscribe();
```

### 订阅指定的键 {#subscribe-to-specific-keys}

每次变更都会触发订阅回调，所以请在回调中用 `change.key` 过滤：

```typescript
// React to a single key
storage.subscribe((change) => {
  if (change.key === 'theme') {
    console.log('Theme changed to:', change.newValue);
    applyTheme(change.newValue);
  }
});

// React to a set of keys
const watched = new Set(['user', 'profile', 'settings']);
storage.subscribe((change) => {
  if (change.key && watched.has(change.key)) {
    console.log('User data changed:', change);
  }
});
```

### 按模式订阅键 {#subscribe-to-key-patterns}

```typescript
// React to keys matching a pattern
storage.subscribe((change) => {
  if (change.key && /^pref:/.test(change.key)) {
    console.log('User preference changed:', change);
  }
});
```

## 变更事件 {#change-events}

### StorageChange 的形状 {#storagechange-shape}

订阅回调会收到一个 `StorageChange`。它没有 `type` 字段，请根据 `newValue`/`oldValue` 判断是什么操作：

```typescript
interface StorageChange<T = unknown> {
  key: string;
  oldValue?: T; // undefined when the key did not previously exist
  newValue?: T; // undefined when the key was removed
  source: 'local' | 'remote' | 'sync'; // change category, not a tab id
  storage: StorageType; // storage adapter the change came from
  timestamp: number;
}
```

### 事件示例 {#event-examples}

**设置了值（新建）：**
```typescript
{
  key: 'username',
  newValue: 'john_doe',
  oldValue: undefined,
  source: 'remote',
  storage: 'localStorage',
  timestamp: 1640000000000
}
```

**删除了值（`newValue` 为 undefined）：**
```typescript
{
  key: 'username',
  newValue: undefined,
  oldValue: 'john_doe',
  source: 'remote',
  storage: 'localStorage',
  timestamp: 1640000000000
}
```

## 方法 {#methods}

### subscribe(callback, options?) {#subscribecallback-options}

订阅变更事件。可选的 `options` 只用来缩小监听的存储和 namespace（`StorageOptions`）；没有按订阅过滤键或类型的功能，请在回调中通过 `change.key` 过滤：

```typescript
const unsubscribe = storage.subscribe(
  (change) => {
    // Handle change; filter on change.key as needed
  },
  {
    storage: 'localStorage', // Optional: only this storage adapter
    namespace: 'app' // Optional: only this namespace
  }
);
```

### unsubscribe() {#unsubscribe}

`subscribe` 返回的函数会取消该订阅：

```typescript
const unsubscribe = storage.subscribe((change) => {
  console.log(change);
});

// Later...
unsubscribe();
```

## 真实场景示例 {#real-world-examples}

### 同步主题 {#theme-synchronization}

```typescript
class ThemeManager {
  private storage: Strata;

  constructor() {
    this.storage = defineStorage({
      sync: { enabled: true }
    });
  }

  async initialize() {
    await this.storage.initialize();

    // Subscribe to theme changes from other tabs
    this.storage.subscribe((change) => {
      if (change.key === 'theme') {
        this.applyTheme(change.newValue);
      }
    });

    // Apply initial theme
    const theme = await this.storage.get('theme') || 'light';
    this.applyTheme(theme);
  }

  async setTheme(theme: 'light' | 'dark') {
    await this.storage.set('theme', theme);
    // Other tabs will automatically receive this change
  }

  private applyTheme(theme: string) {
    document.documentElement.setAttribute('data-theme', theme);
  }
}

// Usage
const themeManager = new ThemeManager();
await themeManager.initialize();

// Change theme in one tab
await themeManager.setTheme('dark');
// All other tabs automatically update
```

### 刷新会话界面 {#session-ui-refresh}

认证属于服务器或身份提供方。不要把会话令牌复制到 Strata 的默认浏览器适配器中。如果你的应用已经有由服务器掌管的会话，可以用一个不含机密的本地事件，告诉其他标签页重新检查：

```typescript
const storage = defineStorage({ sync: { enabled: true } });

const unsubscribe = storage.subscribe(change => {
  if (change.key === 'session-check' && change.source === 'remote') {
    // Ask your server or identity provider for current session state.
    void refreshSessionFromServer();
  }
});

await storage.set('session-check', Date.now(), { storage: 'localStorage' });
// Call unsubscribe() when this view is removed.
```

这个事件只是提示。它不会创建、续期或撤销会话。

### 同步购物车 {#shopping-cart-sync}

```typescript
interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

class ShoppingCart {
  private storage: Strata;
  private onUpdateCallback?: (cart: CartItem[]) => void;

  constructor() {
    this.storage = defineStorage({
      sync: { enabled: true }
    });
  }

  async initialize() {
    await this.storage.initialize();

    // Sync cart updates across tabs
    this.storage.subscribe((change) => {
      if (change.key === 'cart') {
        this.onUpdateCallback?.(change.newValue || []);
      }
    });
  }

  async addItem(item: CartItem) {
    const cart = await this.getCart();
    const existing = cart.find(i => i.id === item.id);

    if (existing) {
      existing.quantity += item.quantity;
    } else {
      cart.push(item);
    }

    await this.storage.set('cart', cart);
    // Other tabs will automatically update
  }

  async removeItem(itemId: string) {
    const cart = await this.getCart();
    const filtered = cart.filter(i => i.id !== itemId);
    await this.storage.set('cart', filtered);
  }

  async getCart(): Promise<CartItem[]> {
    return await this.storage.get('cart') || [];
  }

  onUpdate(callback: (cart: CartItem[]) => void) {
    this.onUpdateCallback = callback;
  }
}

// Usage in React
function CartComponent() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const cartManager = useRef(new ShoppingCart());

  useEffect(() => {
    const manager = cartManager.current;

    manager.initialize().then(() => {
      manager.getCart().then(setCart);
      manager.onUpdate(setCart);
    });
  }, []);

  return (
    <div>
      {cart.map(item => (
        <div key={item.id}>{item.name} x {item.quantity}</div>
      ))}
    </div>
  );
}
```

### 同步通知 {#notification-sync}

```typescript
interface Notification {
  id: string;
  title: string;
  message: string;
  read: boolean;
  timestamp: number;
}

class NotificationManager {
  private storage: Strata;
  private onNewNotification?: (notification: Notification) => void;

  constructor() {
    this.storage = defineStorage({
      sync: { enabled: true }
    });
  }

  async initialize() {
    await this.storage.initialize();

    // Listen for new notifications
    this.storage.subscribe((change) => {
      if (change.key?.startsWith('notification:')) {
        if (!change.oldValue && change.newValue) {
          // New notification
          this.onNewNotification?.(change.newValue);
        }
      }
    });
  }

  async addNotification(notification: Notification) {
    await this.storage.set(`notification:${notification.id}`, notification);
  }

  async markAsRead(notificationId: string) {
    const notification = await this.storage.get(`notification:${notificationId}`);
    if (notification) {
      notification.read = true;
      await this.storage.set(`notification:${notificationId}`, notification);
    }
  }

  async getUnreadNotifications(): Promise<Notification[]> {
    const keys = await this.storage.keys();
    const notificationKeys = keys.filter(k => k.startsWith('notification:'));

    const notifications: Notification[] = [];
    for (const key of notificationKeys) {
      const notification = await this.storage.get(key);
      if (notification && !notification.read) {
        notifications.push(notification);
      }
    }

    return notifications.sort((a, b) => b.timestamp - a.timestamp);
  }

  onNew(callback: (notification: Notification) => void) {
    this.onNewNotification = callback;
  }
}

// Usage
const notifications = new NotificationManager();
await notifications.initialize();

notifications.onNew((notification) => {
  // Show toast/banner in this tab when notification added in another tab
  showToast(notification.title, notification.message);
});
```

## 高级用法 {#advanced-usage}

### 冲突处理 {#conflict-resolution}

处理多个标签页更新同一个键时的冲突：

```typescript
storage.subscribe((change) => {
  if (change.key === 'counter') {
    // Resolve conflict: always use higher value
    const currentValue = await storage.get('counter') || 0;
    const newValue = change.newValue || 0;

    if (newValue > currentValue) {
      // Accept remote change
      await storage.set('counter', newValue);
    } else {
      // Keep local value
      console.log('Conflict resolved: keeping local value');
    }
  }
});
```

### 自定义同步逻辑 {#custom-sync-logic}

```typescript
import type { StorageChange } from 'strata-storage';

class CustomSyncManager {
  private storage: Strata;
  private syncQueue: StorageChange[] = [];

  constructor() {
    this.storage = defineStorage({
      sync: { enabled: true }
    });
  }

  async initialize() {
    await this.storage.initialize();

    this.storage.subscribe((change) => {
      this.syncQueue.push(change);
      this.processSyncQueue();
    });
  }

  private async processSyncQueue() {
    // Batch process changes
    if (this.syncQueue.length === 0) return;

    const changes = [...this.syncQueue];
    this.syncQueue = [];

    // Group changes by key
    const grouped = changes.reduce((acc, change) => {
      if (!acc[change.key]) acc[change.key] = [];
      acc[change.key].push(change);
      return acc;
    }, {} as Record<string, StorageChange[]>);

    // Apply latest change for each key
    for (const [key, keyChanges] of Object.entries(grouped)) {
      const latest = keyChanges[keyChanges.length - 1];
      await this.applyChange(latest);
    }
  }

  private async applyChange(change: StorageChange) {
    // Custom sync logic
    console.log('Applying synced change:', change);
  }
}
```

## 浏览器支持 {#browser-support}

| 功能 | Chrome | Firefox | Safari | Edge |
|---------|--------|---------|--------|------|
| BroadcastChannel | 54+ | 38+ | 15.4+ | 79+ |
| storage 事件 | 全部 | 全部 | 全部 | 全部 |

Strata 会在 BroadcastChannel 可用时自动使用它，在旧浏览器中回退到 storage 事件。

## 性能考虑 {#performance-considerations}

### 在回调中尽早过滤 {#filter-early-in-the-callback}

每次变更都会触发回调，所以对不关心的键请尽早返回，让处理函数保持轻量：

```typescript
storage.subscribe((change) => {
  // Bail out fast for unrelated keys
  if (change.key !== 'theme') return;
  updateTheme(change.newValue);
});
```

### 按存储或 namespace 限定范围 {#scope-by-storage-or-namespace}

传入 `storage`/`namespace` 选项，让订阅只监听你关心的适配器或 namespace：

```typescript
storage.subscribe(
  (change) => {
    updateTheme(change.newValue);
  },
  { storage: 'localStorage', namespace: 'app' }
);
```

## 最佳实践 {#best-practices}

1. **在回调中尽早过滤**：先检查 `change.key`，再做其他工作
2. **限定订阅范围**：尽可能使用 `storage`/`namespace` 选项
3. **清理订阅**：组件卸载时取消
4. **处理冲突**：使用 `sync.conflictResolution`（默认 `'latest'`）
5. **使用 TTL**：用于临时的同步数据

## 另请参阅 {#see-also}

- [查询 API](./query.md)
- [TTL API](./ttl.md)
- [加密 API](./encryption.md)
