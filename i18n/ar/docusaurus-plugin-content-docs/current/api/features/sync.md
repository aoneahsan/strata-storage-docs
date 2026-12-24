---
description: "واجهة المزامنة بين علامات التبويب في Strata Storage: تفعيلها، والاشتراك في مفتاح أو نمط، وقراءة أحداث التغيير القادمة من علامات التبويب الأخرى للأصل نفسه."
---

# واجهة المزامنة

مزامنة لحظية بين علامات التبويب لتطبيقات المتصفح.

## نظرة عامة {#overview}

يوفر Strata Storage مزامنة تلقائية لتغييرات البيانات بين علامات تبويب المتصفح ونوافذه المتعددة. عندما تتغير البيانات في علامة تبويب، تُبلَّغ العلامات الأخرى فورًا وتستطيع التفاعل مع التغيير.

تستخدم هذه الميزة BroadcastChannel API ‏(المتصفحات الحديثة) مع بديل احتياطي بأحداث التخزين لتوافق أوسع.

> **تقوية (v2.7.0):** تُولَّد معرّفات المصدر بـ `crypto.randomUUID()`، ويُتحقق من رسائل BroadcastChannel الواردة قبل تطبيقها. والبديل بأحداث التخزين يخص localStorage فقط (بين علامات التبويب).

## الإعدادات {#configuration}

### تفعيل المزامنة {#enable-synchronization}

```typescript
import { Strata, defineStorage } from 'strata-storage';

const storage = defineStorage({
  sync: {
    enabled: true,
    storages: ['localStorage', 'indexedDB'], // Storages to keep in sync (optional)
  }
});

```

### خيارات الضبط {#configuration-options}

```typescript
interface SyncConfig {
  enabled?: boolean; // Enable/disable sync
  storages?: StorageType[]; // Which storages participate in sync
  conflictResolution?: 'latest' | 'merge' | ((conflicts: unknown[]) => unknown);
  // How to resolve concurrent writes (default: 'latest')
}
```

## الاشتراك في التغييرات {#subscribing-to-changes}

### اشتراك أساسي {#basic-subscription}

الاشتراك في كل تغييرات التخزين:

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

### الاشتراك في مفاتيح محددة {#subscribe-to-specific-keys}

تعمل دالة الاشتراك عند كل تغيير، فتجري التصفية داخلها باستخدام `change.key`:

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

### الاشتراك في أنماط المفاتيح {#subscribe-to-key-patterns}

```typescript
// React to keys matching a pattern
storage.subscribe((change) => {
  if (change.key && /^pref:/.test(change.key)) {
    console.log('User preference changed:', change);
  }
});
```

## أحداث التغيير {#change-events}

### شكل StorageChange {#storagechange-shape}

تتلقى دالة الاشتراك كائن `StorageChange`. لا يوجد حقل `type`؛ وتُستنتج العملية من `newValue`/`oldValue`:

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

### أمثلة على الأحداث {#event-examples}

**تعيين قيمة (إنشاء):**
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

**إزالة قيمة (`newValue` تساوي undefined):**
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

## الدوال {#methods}

### subscribe(callback, options?) {#subscribecallback-options}

اشتراك في أحداث التغيير. يقتصر `options` الاختياري على تضييق التخزين وnamespace المراقبين (`StorageOptions`)؛ ولا توجد تصفية حسب المفتاح أو النوع لكل اشتراك، فتجري التصفية داخل الدالة عبر `change.key`:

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

الدالة التي تعيدها `subscribe` تلغي ذلك الاشتراك:

```typescript
const unsubscribe = storage.subscribe((change) => {
  console.log(change);
});

// Later...
unsubscribe();
```

## أمثلة واقعية {#real-world-examples}

### مزامنة السمة {#theme-synchronization}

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

### تحديث واجهة الجلسة {#session-ui-refresh}

المصادقة من شأن الخادم أو موفر الهوية. لا ينبغي نسخ رموز الجلسة إلى محوّلات المتصفح الافتراضية في Strata. وإذا كانت لدى التطبيق جلسة يملكها الخادم، فيكفي حدث محلي غير سري لإخبار علامات التبويب الأخرى بإعادة التحقق منها:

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

هذا الحدث مجرد تلميح. لا ينشئ جلسة ولا يجددها ولا يبطلها.

### مزامنة عربة التسوق {#shopping-cart-sync}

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

### مزامنة الإشعارات {#notification-sync}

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

## استخدام متقدم {#advanced-usage}

### حل التعارض {#conflict-resolution}

معالجة التعارض عند تحديث المفتاح نفسه في عدة علامات تبويب:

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

### منطق مزامنة مخصص {#custom-sync-logic}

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

## دعم المتصفحات {#browser-support}

| الميزة | Chrome | Firefox | Safari | Edge |
|---------|--------|---------|--------|------|
| BroadcastChannel | 54+ | 38+ | 15.4+ | 79+ |
| أحداث التخزين | الكل | الكل | الكل | الكل |

يستخدم Strata ‏BroadcastChannel تلقائيًا عند توفره، ويرجع إلى أحداث التخزين في المتصفحات الأقدم.

## اعتبارات الأداء {#performance-considerations}

### التصفية مبكرًا في دالة الاستدعاء {#filter-early-in-the-callback}

تعمل الدالة عند كل تغيير، فالرجوع المبكر للمفاتيح غير المهمة يبقيها خفيفة:

```typescript
storage.subscribe((change) => {
  // Bail out fast for unrelated keys
  if (change.key !== 'theme') return;
  updateTheme(change.newValue);
});
```

### التحديد بالتخزين أو namespace {#scope-by-storage-or-namespace}

يمكن تمرير خياري `storage`/`namespace` ليراقب الاشتراك المحوّل أو namespace المطلوب فقط:

```typescript
storage.subscribe(
  (change) => {
    updateTheme(change.newValue);
  },
  { storage: 'localStorage', namespace: 'app' }
);
```

## أفضل الممارسات {#best-practices}

1. **التصفية مبكرًا في الدالة** بفحص `change.key` قبل أي عمل
2. **تحديد نطاق الاشتراكات** بخياري `storage`/`namespace` حيث أمكن
3. **إلغاء الاشتراكات** عند إزالة المكونات
4. **معالجة التعارض** بـ `sync.conflictResolution` (الافتراضي `'latest'`)
5. **استخدام TTL** للبيانات المتزامنة المؤقتة

## انظر أيضًا {#see-also}

- [واجهة الاستعلام](./query.md)
- [واجهة TTL](./ttl.md)
- [واجهة التشفير](./encryption.md)
