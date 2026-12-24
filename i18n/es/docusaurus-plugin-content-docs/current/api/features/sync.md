---
description: "La API de sincronización entre pestañas de Strata Storage: actívala, suscríbete a una clave o un patrón y lee los eventos que envían las otras pestañas."
---

# API de sincronización

Sincronización en tiempo real entre pestañas para aplicaciones de navegador.

## Resumen {#overview}

Strata Storage sincroniza automáticamente los cambios de datos entre varias pestañas y ventanas del navegador. Cuando los datos cambian en una pestaña, las demás reciben el aviso de inmediato y pueden reaccionar.

Esta función usa la API BroadcastChannel (navegadores modernos), con los eventos de almacenamiento como respaldo para cubrir más navegadores.

> **Reforzada (v2.7.0):** los identificadores de origen se generan con `crypto.randomUUID()`, y los mensajes que llegan por BroadcastChannel se validan antes de aplicarse. El respaldo con eventos de almacenamiento funciona solo con localStorage (entre pestañas).

## Configuración {#configuration}

### Activar la sincronización {#enable-synchronization}

```typescript
import { Strata, defineStorage } from 'strata-storage';

const storage = defineStorage({
  sync: {
    enabled: true,
    storages: ['localStorage', 'indexedDB'], // Storages to keep in sync (optional)
  }
});

```

### Opciones de configuración {#configuration-options}

```typescript
interface SyncConfig {
  enabled?: boolean; // Enable/disable sync
  storages?: StorageType[]; // Which storages participate in sync
  conflictResolution?: 'latest' | 'merge' | ((conflicts: unknown[]) => unknown);
  // How to resolve concurrent writes (default: 'latest')
}
```

## Suscribirse a los cambios {#subscribing-to-changes}

### Suscripción básica {#basic-subscription}

Suscríbete a todos los cambios de almacenamiento:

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

### Suscribirse a claves concretas {#subscribe-to-specific-keys}

La función de suscripción se ejecuta con cada cambio, así que filtra dentro de ella con `change.key`:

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

### Suscribirse a patrones de claves {#subscribe-to-key-patterns}

```typescript
// React to keys matching a pattern
storage.subscribe((change) => {
  if (change.key && /^pref:/.test(change.key)) {
    console.log('User preference changed:', change);
  }
});
```

## Eventos de cambio {#change-events}

### Forma de StorageChange {#storagechange-shape}

La función de suscripción recibe un `StorageChange`. No hay un campo `type`: deduce la operación a partir de `newValue`/`oldValue`:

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

### Ejemplos de eventos {#event-examples}

**Valor guardado (creado):**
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

**Valor eliminado (`newValue` es undefined):**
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

## Métodos {#methods}

### subscribe(callback, options?) {#subscribecallback-options}

Suscríbete a los eventos de cambio. El argumento opcional `options` solo limita qué almacenamiento y espacio de nombres se observan (`StorageOptions`); no hay un filtro por clave o tipo en cada suscripción, así que filtra dentro de la función con `change.key`:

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

La función que devuelve `subscribe` quita esa suscripción:

```typescript
const unsubscribe = storage.subscribe((change) => {
  console.log(change);
});

// Later...
unsubscribe();
```

## Ejemplos de casos reales {#real-world-examples}

### Sincronizar el tema {#theme-synchronization}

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

### Refrescar la interfaz de la sesión {#session-ui-refresh}

La autenticación es responsabilidad del servidor o del proveedor de identidad. No copies tokens de sesión en los adaptadores de navegador predeterminados de Strata. Si tu aplicación ya tiene una sesión que pertenece al servidor, un evento local sin secretos puede decir a las otras pestañas que la comprueben de nuevo:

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

Este evento es solo un aviso. No crea, renueva ni revoca una sesión.

### Sincronizar el carrito de compras {#shopping-cart-sync}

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

### Sincronizar notificaciones {#notification-sync}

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

## Uso avanzado {#advanced-usage}

### Resolución de conflictos {#conflict-resolution}

Trata los conflictos cuando la misma clave se actualiza en varias pestañas:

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

### Lógica de sincronización propia {#custom-sync-logic}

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

## Navegadores admitidos {#browser-support}

| Función | Chrome | Firefox | Safari | Edge |
|---------|--------|---------|--------|------|
| BroadcastChannel | 54+ | 38+ | 15.4+ | 79+ |
| Eventos de almacenamiento | Todas | Todas | Todas | Todas |

Strata usa BroadcastChannel automáticamente cuando está disponible y recurre a los eventos de almacenamiento en navegadores antiguos.

## Consideraciones de rendimiento {#performance-considerations}

### Filtra pronto dentro de la función {#filter-early-in-the-callback}

La función se ejecuta con cada cambio, así que sal enseguida con las claves que no te interesan para que siga siendo ligera:

```typescript
storage.subscribe((change) => {
  // Bail out fast for unrelated keys
  if (change.key !== 'theme') return;
  updateTheme(change.newValue);
});
```

### Limita por almacenamiento o espacio de nombres {#scope-by-storage-or-namespace}

Pasa las opciones `storage`/`namespace` para que la suscripción observe solo el adaptador o el espacio de nombres que te interesa:

```typescript
storage.subscribe(
  (change) => {
    updateTheme(change.newValue);
  },
  { storage: 'localStorage', namespace: 'app' }
);
```

## Buenas prácticas {#best-practices}

1. **Filtra pronto dentro de la función**: comprueba `change.key` antes de hacer nada
2. **Limita las suscripciones** con las opciones `storage`/`namespace` cuando sea posible
3. **Quita las suscripciones** cuando se desmonten los componentes
4. **Trata los conflictos** con `sync.conflictResolution` (predeterminado `'latest'`)
5. **Usa el TTL** para datos temporales sincronizados

## Ver también {#see-also}

- [API de consultas](./query.md)
- [API de TTL](./ttl.md)
- [API de cifrado](./encryption.md)
