---
description: "Strata Storage کا ٹیبز کے درمیان سنک API: اسے آن کرنا، ایک کی یا پیٹرن کو سبسکرائب کرنا، اور اسی اوریجن کے دوسرے ٹیبز سے آئے تبدیلی کے ایونٹس پڑھنا۔"
---

# سنک API

براؤزر میں چلنے والی ایپس کے لیے ٹیبز کے درمیان ریئل ٹائم سنک۔

## جائزہ {#overview}

Strata Storage ڈیٹا کی تبدیلیاں کئی براؤزر ٹیبز اور ونڈوز کے درمیان خود بخود سنک کرتا ہے۔ ایک ٹیب میں ڈیٹا بدلنے پر باقی ٹیبز کو فوراً خبر ملتی ہے اور وہ اس پر ردِعمل دے سکتے ہیں۔

یہ خصوصیت BroadcastChannel API (نئے براؤزرز) استعمال کرتی ہے، اور زیادہ براؤزرز میں چلنے کے لیے اسٹوریج ایونٹس کا متبادل رکھتی ہے۔

> **مزید مضبوط (v2.7.0):** بھیجنے والے کی ID `crypto.randomUUID()` سے بنتی ہے، اور BroadcastChannel سے آنے والے پیغام لاگو ہونے سے پہلے جانچے جاتے ہیں۔ اسٹوریج ایونٹس کا متبادل صرف localStorage کے لیے ہے (ٹیبز کے درمیان)۔

## کنفیگریشن {#configuration}

### سنک آن کریں {#enable-synchronization}

```typescript
import { Strata, defineStorage } from 'strata-storage';

const storage = defineStorage({
  sync: {
    enabled: true,
    storages: ['localStorage', 'indexedDB'], // Storages to keep in sync (optional)
  }
});

```

### کنفیگریشن کے آپشنز {#configuration-options}

```typescript
interface SyncConfig {
  enabled?: boolean; // Enable/disable sync
  storages?: StorageType[]; // Which storages participate in sync
  conflictResolution?: 'latest' | 'merge' | ((conflicts: unknown[]) => unknown);
  // How to resolve concurrent writes (default: 'latest')
}
```

## تبدیلیاں سبسکرائب کرنا {#subscribing-to-changes}

### بنیادی سبسکرپشن {#basic-subscription}

اسٹوریج کی تمام تبدیلیاں سبسکرائب کریں:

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

### خاص کیز سبسکرائب کریں {#subscribe-to-specific-keys}

سبسکرپشن کا کال بیک ہر تبدیلی پر چلتا ہے، اس لیے کال بیک کے اندر `change.key` سے چھانیں:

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

### کیز کا پیٹرن سبسکرائب کریں {#subscribe-to-key-patterns}

```typescript
// React to keys matching a pattern
storage.subscribe((change) => {
  if (change.key && /^pref:/.test(change.key)) {
    console.log('User preference changed:', change);
  }
});
```

## تبدیلی کے ایونٹس {#change-events}

### StorageChange کی بناوٹ {#storagechange-shape}

سبسکرپشن کے کال بیک کو `StorageChange` ملتا ہے۔ اس میں `type` کا فیلڈ نہیں ہے؛ کیا ہوا، یہ `newValue`/`oldValue` سے سمجھیں:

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

### ایونٹس کی مثالیں {#event-examples}

**ویلیو سیٹ ہوئی (نئی بنی):**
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

**ویلیو ہٹی (`newValue` undefined ہے):**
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

## میتھڈز {#methods}

### subscribe(callback, options?) {#subscribecallback-options}

تبدیلی کے ایونٹس سبسکرائب کریں۔ اختیاری `options` بس یہ طے کرتا ہے کہ کون سی اسٹوریج اور namespace دیکھنی ہے (`StorageOptions`)؛ ہر سبسکرپشن کے لیے کی یا ٹائپ کا فلٹر نہیں ہے، کال بیک کے اندر `change.key` سے چھانیں:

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

### unsubscribe()‎ {#unsubscribe}

`subscribe` جو فنکشن لوٹاتا ہے، وہ اس سبسکرپشن کو ہٹا دیتا ہے:

```typescript
const unsubscribe = storage.subscribe((change) => {
  console.log(change);
});

// Later...
unsubscribe();
```

## عملی مثالیں {#real-world-examples}

### تھیم کا سنک {#theme-synchronization}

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

### سیشن کی UI تازہ کرنا {#session-ui-refresh}

لاگ اِن کی تصدیق سرور یا شناخت فراہم کرنے والی سروس کا کام ہے۔ سیشن ٹوکنز کو Strata کے ڈیفالٹ براؤزر اڈاپٹرز میں نہ ڈالیں۔ آپ کی ایپ کا سیشن پہلے سے سرور کے پاس ہو تو ایک مقامی ایونٹ، جس میں کوئی راز نہ ہو، دوسرے ٹیبز کو اسے دوبارہ جانچنے کا کہہ سکتا ہے:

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

یہ ایونٹ صرف اشارہ ہے۔ یہ سیشن نہ بناتا ہے، نہ بڑھاتا ہے، نہ منسوخ کرتا ہے۔

### خریداری کی ٹوکری کا سنک {#shopping-cart-sync}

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

### اطلاعات کا سنک {#notification-sync}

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

## ایڈوانسڈ استعمال {#advanced-usage}

### ٹکراؤ حل کرنا {#conflict-resolution}

ایک ہی کی کئی ٹیبز میں بدلے تو ٹکراؤ سنبھالیں:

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

### سنک کا اپنا طریقہ {#custom-sync-logic}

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

## براؤزرز کی سپورٹ {#browser-support}

| خصوصیت | Chrome | Firefox | Safari | Edge |
|---------|--------|---------|--------|------|
| BroadcastChannel | 54+ | 38+ | 15.4+ | 79+ |
| اسٹوریج ایونٹس | سب | سب | سب | سب |

BroadcastChannel دستیاب ہو تو Strata خود بخود وہی استعمال کرتا ہے، اور پرانے براؤزرز میں اسٹوریج ایونٹس پر آ جاتا ہے۔

## کارکردگی سے متعلق باتیں {#performance-considerations}

### کال بیک میں جلدی چھانیں {#filter-early-in-the-callback}

کال بیک ہر تبدیلی پر چلتا ہے، اس لیے جن کیز سے مطلب نہیں، ان پر فوراً لوٹ آئیں تاکہ کام ہلکا رہے:

```typescript
storage.subscribe((change) => {
  // Bail out fast for unrelated keys
  if (change.key !== 'theme') return;
  updateTheme(change.newValue);
});
```

### اسٹوریج یا namespace تک محدود رکھیں {#scope-by-storage-or-namespace}

`storage`/`namespace` آپشنز دیں، تاکہ سبسکرپشن صرف آپ کے کام کے اڈاپٹر یا namespace کو دیکھے:

```typescript
storage.subscribe(
  (change) => {
    updateTheme(change.newValue);
  },
  { storage: 'localStorage', namespace: 'app' }
);
```

## اچھے طریقے {#best-practices}

1. **کال بیک میں جلدی چھانیں**: کوئی کام کرنے سے پہلے `change.key` دیکھیں
2. **سبسکرپشن کا دائرہ رکھیں**: جہاں ہو سکے، `storage`/`namespace` آپشنز دیں
3. **سبسکرپشنز صاف کریں**: کمپونینٹ ہٹنے پر بند کر دیں
4. **ٹکراؤ سنبھالیں**: `sync.conflictResolution` سے (ڈیفالٹ `'latest'`)
5. **TTL رکھیں**: سنک ہونے والے عارضی ڈیٹا کے لیے

## یہ بھی دیکھیں {#see-also}

- [کوئری API](./query.md)
- [TTL API](./ttl.md)
- [انکرپشن API](./encryption.md)
