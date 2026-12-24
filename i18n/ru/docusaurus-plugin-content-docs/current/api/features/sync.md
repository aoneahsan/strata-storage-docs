---
description: "API синхронизации вкладок в Strata Storage: как включить, подписаться на один ключ или шаблон и читать события, которые присылают другие вкладки источника."
---

# API синхронизации

Синхронизация между вкладками в реальном времени для браузерных приложений.

## Обзор {#overview}

Strata Storage автоматически синхронизирует изменения данных между вкладками и окнами браузера. Когда данные меняются в одной вкладке, остальные сразу получают уведомление и могут на него отреагировать.

Для этого используется BroadcastChannel API (современные браузеры), а запасной вариант для более старых — события хранилища.

> **Усилено (v2.7.0):** идентификаторы отправителя создаются через `crypto.randomUUID()`, а входящие сообщения BroadcastChannel проверяются до применения. Запасной вариант через события хранилища работает только с localStorage (между вкладками).

## Конфигурация {#configuration}

### Включение синхронизации {#enable-synchronization}

```typescript
import { Strata, defineStorage } from 'strata-storage';

const storage = defineStorage({
  sync: {
    enabled: true,
    storages: ['localStorage', 'indexedDB'], // Storages to keep in sync (optional)
  }
});

```

### Опции конфигурации {#configuration-options}

```typescript
interface SyncConfig {
  enabled?: boolean; // Enable/disable sync
  storages?: StorageType[]; // Which storages participate in sync
  conflictResolution?: 'latest' | 'merge' | ((conflicts: unknown[]) => unknown);
  // How to resolve concurrent writes (default: 'latest')
}
```

## Подписка на изменения {#subscribing-to-changes}

### Простая подписка {#basic-subscription}

Подпишитесь на все изменения хранилища:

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

### Подписка на конкретные ключи {#subscribe-to-specific-keys}

Колбэк подписки срабатывает на каждое изменение, поэтому отбирайте внутри него по `change.key`:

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

### Подписка по шаблону ключей {#subscribe-to-key-patterns}

```typescript
// React to keys matching a pattern
storage.subscribe((change) => {
  if (change.key && /^pref:/.test(change.key)) {
    console.log('User preference changed:', change);
  }
});
```

## События изменения {#change-events}

### Структура StorageChange {#storagechange-shape}

Колбэк подписки получает `StorageChange`. Поля `type` нет: какая была операция, видно по `newValue`/`oldValue`:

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

### Примеры событий {#event-examples}

**Значение записано (создано):**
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

**Значение удалено (`newValue` равно undefined):**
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

## Методы {#methods}

### subscribe(callback, options?) {#subscribecallback-options}

Подписка на события изменения. Необязательный `options` лишь сужает, за каким хранилищем и пространством имён наблюдать (`StorageOptions`); отбора по ключу или типу для отдельной подписки нет, поэтому отбирайте внутри колбэка по `change.key`:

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

Функция, которую вернул `subscribe`, снимает эту подписку:

```typescript
const unsubscribe = storage.subscribe((change) => {
  console.log(change);
});

// Later...
unsubscribe();
```

## Примеры из практики {#real-world-examples}

### Синхронизация темы {#theme-synchronization}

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

### Обновление интерфейса сессии {#session-ui-refresh}

Аутентификация принадлежит серверу или провайдеру идентификации. Не копируйте токены сессии в стандартные браузерные адаптеры Strata. Если в приложении уже есть сессия, которой владеет сервер, несекретное локальное событие может подсказать другим вкладкам, что её пора перепроверить:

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

Это событие — только подсказка. Оно не создаёт, не продлевает и не отзывает сессию.

### Синхронизация корзины {#shopping-cart-sync}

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

### Синхронизация уведомлений {#notification-sync}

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

## Расширенное использование {#advanced-usage}

### Разрешение конфликтов {#conflict-resolution}

Что делать, если один ключ обновили в нескольких вкладках:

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

### Собственная логика синхронизации {#custom-sync-logic}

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

## Поддержка браузеров {#browser-support}

| Возможность | Chrome | Firefox | Safari | Edge |
|---------|--------|---------|--------|------|
| BroadcastChannel | 54+ | 38+ | 15.4+ | 79+ |
| События хранилища | Все | Все | Все | Все |

Strata сама выбирает BroadcastChannel, если он доступен, а в старых браузерах переходит на события хранилища.

## О производительности {#performance-considerations}

### Отбирайте в начале колбэка {#filter-early-in-the-callback}

Колбэк срабатывает на каждое изменение, поэтому сразу выходите, если ключ вам не нужен: так обработчики остаются дешёвыми:

```typescript
storage.subscribe((change) => {
  // Bail out fast for unrelated keys
  if (change.key !== 'theme') return;
  updateTheme(change.newValue);
});
```

### Ограничьте хранилище или пространство имён {#scope-by-storage-or-namespace}

Передайте опции `storage`/`namespace`, чтобы подписка наблюдала только за нужным адаптером или пространством имён:

```typescript
storage.subscribe(
  (change) => {
    updateTheme(change.newValue);
  },
  { storage: 'localStorage', namespace: 'app' }
);
```

## Рекомендации {#best-practices}

1. **Отбирайте в начале колбэка**: проверьте `change.key`, прежде чем что-то делать
2. **Ограничивайте подписки** опциями `storage`/`namespace`, где это возможно
3. **Снимайте подписки**, когда компонент размонтируется
4. **Разрешайте конфликты** через `sync.conflictResolution` (по умолчанию `'latest'`)
5. **Задавайте TTL** временным синхронизируемым данным

## См. также {#see-also}

- [API запросов](./query.md)
- [API TTL](./ttl.md)
- [API шифрования](./encryption.md)
