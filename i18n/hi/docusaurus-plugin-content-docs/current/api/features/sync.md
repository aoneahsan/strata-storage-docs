---
description: "Strata Storage का टैब के बीच सिंक API: इसे चालू करना, एक की या पैटर्न को सब्सक्राइब करना, और उसी ऑरिजिन के दूसरे टैब से आए बदलाव के इवेंट पढ़ना।"
---

# सिंक API

ब्राउज़र में चलने वाले ऐप के लिए टैब के बीच रीयल-टाइम सिंक।

## एक नज़र में {#overview}

Strata Storage डेटा के बदलाव कई ब्राउज़र टैब और विंडो के बीच अपने आप सिंक करता है। एक टैब में डेटा बदलने पर बाक़ी टैब को तुरंत ख़बर मिलती है और वे उस पर कुछ कर सकते हैं।

यह फ़ीचर BroadcastChannel API (नए ब्राउज़र) इस्तेमाल करता है, और ज़्यादा ब्राउज़र में चलने के लिए स्टोरेज इवेंट का फ़ॉलबैक रखता है।

> **और मज़बूत (v2.7.0):** भेजने वाले की ID `crypto.randomUUID()` से बनती है, और BroadcastChannel से आए संदेश लागू होने से पहले जाँचे जाते हैं। स्टोरेज इवेंट का फ़ॉलबैक सिर्फ़ localStorage के लिए है (टैब के बीच)।

## कॉन्फ़िगरेशन {#configuration}

### सिंक चालू करें {#enable-synchronization}

```typescript
import { Strata, defineStorage } from 'strata-storage';

const storage = defineStorage({
  sync: {
    enabled: true,
    storages: ['localStorage', 'indexedDB'], // Storages to keep in sync (optional)
  }
});

```

### कॉन्फ़िगरेशन के विकल्प {#configuration-options}

```typescript
interface SyncConfig {
  enabled?: boolean; // Enable/disable sync
  storages?: StorageType[]; // Which storages participate in sync
  conflictResolution?: 'latest' | 'merge' | ((conflicts: unknown[]) => unknown);
  // How to resolve concurrent writes (default: 'latest')
}
```

## बदलाव सब्सक्राइब करना {#subscribing-to-changes}

### बुनियादी सब्सक्रिप्शन {#basic-subscription}

स्टोरेज के सारे बदलाव सब्सक्राइब करें:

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

### ख़ास कीज़ सब्सक्राइब करें {#subscribe-to-specific-keys}

सब्सक्रिप्शन का कॉलबैक हर बदलाव पर चलता है, इसलिए कॉलबैक के अंदर `change.key` से छाँटें:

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

### कीज़ का पैटर्न सब्सक्राइब करें {#subscribe-to-key-patterns}

```typescript
// React to keys matching a pattern
storage.subscribe((change) => {
  if (change.key && /^pref:/.test(change.key)) {
    console.log('User preference changed:', change);
  }
});
```

## बदलाव के इवेंट {#change-events}

### StorageChange की बनावट {#storagechange-shape}

सब्सक्रिप्शन के कॉलबैक को `StorageChange` मिलता है। इसमें `type` फ़ील्ड नहीं है; क्या हुआ, यह `newValue`/`oldValue` से समझें:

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

### इवेंट के उदाहरण {#event-examples}

**वैल्यू सेट हुई (नई बनी):**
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

**वैल्यू हटी (`newValue` undefined है):**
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

## मेथड {#methods}

### subscribe(callback, options?) {#subscribecallback-options}

बदलाव के इवेंट सब्सक्राइब करें। वैकल्पिक `options` बस यह तय करता है कि कौन-सा स्टोरेज और namespace देखना है (`StorageOptions`); हर सब्सक्रिप्शन के लिए की या टाइप का फ़िल्टर नहीं है, कॉलबैक के अंदर `change.key` से छाँटें:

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

`subscribe` जो फ़ंक्शन लौटाता है, वह उस सब्सक्रिप्शन को हटा देता है:

```typescript
const unsubscribe = storage.subscribe((change) => {
  console.log(change);
});

// Later...
unsubscribe();
```

## असली उदाहरण {#real-world-examples}

### थीम का सिंक {#theme-synchronization}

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

### सेशन की UI ताज़ा करना {#session-ui-refresh}

ऑथेंटिकेशन सर्वर या पहचान देने वाली सेवा का काम है। सेशन टोकन को Strata के डिफ़ॉल्ट ब्राउज़र अडैप्टर में न डालें। आपके ऐप का सेशन पहले से सर्वर के पास हो, तो एक ऐसा लोकल इवेंट, जिसमें कुछ गुप्त न हो, दूसरे टैब को उसे फिर जाँचने को कह सकता है:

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

यह इवेंट सिर्फ़ इशारा है। यह सेशन न बनाता है, न बढ़ाता है, न रद्द करता है।

### शॉपिंग कार्ट का सिंक {#shopping-cart-sync}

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

### नोटिफ़िकेशन का सिंक {#notification-sync}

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

## उन्नत इस्तेमाल {#advanced-usage}

### टकराव सुलझाना {#conflict-resolution}

एक ही की कई टैब में बदले, तो टकराव संभालें:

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

### सिंक का अपना तरीक़ा {#custom-sync-logic}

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

## ब्राउज़र का सपोर्ट {#browser-support}

| फ़ीचर | Chrome | Firefox | Safari | Edge |
|---------|--------|---------|--------|------|
| BroadcastChannel | 54+ | 38+ | 15.4+ | 79+ |
| स्टोरेज इवेंट | सभी | सभी | सभी | सभी |

BroadcastChannel उपलब्ध हो तो Strata अपने आप वही इस्तेमाल करता है, और पुराने ब्राउज़र में स्टोरेज इवेंट पर आ जाता है।

## परफ़ॉर्मेंस से जुड़ी बातें {#performance-considerations}

### कॉलबैक में जल्दी छाँटें {#filter-early-in-the-callback}

कॉलबैक हर बदलाव पर चलता है, इसलिए जिन कीज़ से मतलब नहीं, उन पर तुरंत लौट आएँ, ताकि काम हल्का रहे:

```typescript
storage.subscribe((change) => {
  // Bail out fast for unrelated keys
  if (change.key !== 'theme') return;
  updateTheme(change.newValue);
});
```

### स्टोरेज या namespace तक सीमित रखें {#scope-by-storage-or-namespace}

`storage`/`namespace` विकल्प दें, ताकि सब्सक्रिप्शन सिर्फ़ आपके काम के अडैप्टर या namespace को देखे:

```typescript
storage.subscribe(
  (change) => {
    updateTheme(change.newValue);
  },
  { storage: 'localStorage', namespace: 'app' }
);
```

## अच्छे तरीक़े {#best-practices}

1. **कॉलबैक में जल्दी छाँटें**: कोई काम करने से पहले `change.key` देखें
2. **सब्सक्रिप्शन का दायरा रखें**: जहाँ हो सके, `storage`/`namespace` विकल्प दें
3. **सब्सक्रिप्शन साफ़ करें**: कंपोनेंट हटने पर बंद कर दें
4. **टकराव संभालें**: `sync.conflictResolution` से (डिफ़ॉल्ट `'latest'`)
5. **TTL रखें**: सिंक होने वाले अस्थायी डेटा के लिए

## यह भी देखें {#see-also}

- [क्वेरी API](./query.md)
- [TTL API](./ttl.md)
- [एन्क्रिप्शन API](./encryption.md)
