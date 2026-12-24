---
description: "Strata Storage کے لیے React ہکس کی مثالیں: useStrata اور useStorage، فارم کی برقرار حالت، ٹیبز میں سنک ہونے والی ٹوکری، سائن اِن کی UI حالت اور آف لائن قطار۔"
---

# React Hooks کی مثالیں

React ہکس کے ساتھ Strata Storage استعمال کرنے کی مثالیں۔

## سیٹ اپ {#setup}

```typescript
import {
  StrataProvider,
  useStrata,
  useStorage,
  useStorageQuery,
} from 'strata-storage/react';

// Wrap your app, then use the provider-bound hooks below anywhere inside it.
function App() {
  return (
    <StrataProvider config={{ namespace: 'my-app' }}>
      <YourApp />
    </StrataProvider>
  );
}
```

> Provider نہیں چاہیے؟ `defineStorage()` سے انسٹنس بنائیں اور `createStrataHooks(instance)` سے یہی ہکس اس کے ساتھ جوڑیں (2.5.0+)۔ یکسانیت کے لیے نیچے کی مثالوں میں Provider سے جڑے ہکس ہیں۔

## ہکس کا بنیادی استعمال {#basic-hook-usage}

### useStrata ہک {#usestrata-hook}

```typescript
function UserProfile() {
  const storage = useStrata();
  const [user, setUser] = useState(null);
  
  useEffect(() => {
    storage.get('current_user').then(setUser);
  }, []);
  
  const updateUser = async (updates) => {
    const updated = { ...user, ...updates };
    await storage.set('current_user', updated);
    setUser(updated);
  };
  
  return (
    <div>
      <h1>{user?.name}</h1>
      <button onClick={() => updateUser({ name: 'New Name' })}>
        Update Name
      </button>
    </div>
  );
}
```

### useStorage ہک {#usestorage-hook}

`useStorage<T>(key, defaultValue?, options?)`، `[value, setValue, loading]` لوٹاتا ہے۔ پہلا ریڈ مکمل ہونے تک `value` کی ٹائپ `T | null` ہے، اس لیے `loading` دیکھیں اور ڈیفالٹ ویلیو مارک اپ میں لگائیں۔

```typescript
function Settings() {
  const [theme, setTheme, loadingTheme] = useStorage<string>('theme', 'light');
  const [language, setLanguage, loadingLang] = useStorage<string>('language', 'en');

  if (loadingTheme || loadingLang) return <p>Loading…</p>;

  return (
    <div>
      <select value={theme ?? 'light'} onChange={(e) => setTheme(e.target.value)}>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>

      <select value={language ?? 'en'} onChange={(e) => setLanguage(e.target.value)}>
        <option value="en">English</option>
        <option value="es">Spanish</option>
      </select>
    </div>
  );
}
```

## ایڈوانسڈ طریقے {#advanced-patterns}

### فارم کی برقرار حالت {#persistent-form-state}

```typescript
function ContactForm() {
  const [formData, setFormData, loading] = useStorage('contact_form_draft', {
    name: '',
    email: '',
    message: ''
  });

  if (loading || formData === null) return <p>Loading…</p>;

  // setValue takes the next value (not a functional updater) — spread the current value.
  const handleChange = (field, value) => {
    setFormData({ ...formData, [field]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await submitForm(formData);
    await setFormData({ name: '', email: '', message: '' }); // Clear draft
  };

  return (
    <form onSubmit={handleSubmit}>
      <input
        value={formData.name}
        onChange={(e) => handleChange('name', e.target.value)}
        placeholder="Name"
      />
      <input
        value={formData.email}
        onChange={(e) => handleChange('email', e.target.value)}
        placeholder="Email"
      />
      <textarea
        value={formData.message}
        onChange={(e) => handleChange('message', e.target.value)}
        placeholder="Message"
      />
      <button type="submit">Send</button>
    </form>
  );
}
```

### سنک والی خریداری کی ٹوکری {#shopping-cart-with-sync}

```typescript
function useShoppingCart() {
  const storage = useStrata();
  const [cart, setCart] = useState({ items: [], total: 0 });
  
  // Load cart on mount
  useEffect(() => {
    storage.get('shopping_cart').then(data => {
      if (data) setCart(data);
    });
  }, []);
  
  // Subscribe to changes from other tabs
  useEffect(() => {
    const unsubscribe = storage.subscribe((change) => {
      if (change.key === 'shopping_cart' && change.source === 'remote') {
        setCart(change.newValue);
      }
    });
    
    return unsubscribe;
  }, []);
  
  const addItem = async (item) => {
    const updated = {
      items: [...cart.items, item],
      total: cart.total + item.price
    };
    await storage.set('shopping_cart', updated);
    setCart(updated);
  };
  
  const removeItem = async (itemId) => {
    const item = cart.items.find(i => i.id === itemId);
    const updated = {
      items: cart.items.filter(i => i.id !== itemId),
      total: cart.total - (item?.price || 0)
    };
    await storage.set('shopping_cart', updated);
    setCart(updated);
  };
  
  return { cart, addItem, removeItem };
}

// Usage
function ShoppingCart() {
  const { cart, addItem, removeItem } = useShoppingCart();
  
  return (
    <div>
      <h2>Cart ({cart.items.length} items)</h2>
      {cart.items.map(item => (
        <div key={item.id}>
          {item.name} - ${item.price}
          <button onClick={() => removeItem(item.id)}>Remove</button>
        </div>
      ))}
      <div>Total: ${cart.total}</div>
    </div>
  );
}
```

### لاگ اِن کی حالت سنبھالنا {#auth-state-management}

لاگ اِن کی تصدیق سرور کا کام ہے۔ ہک سیشن کی حالت دکھا سکتا ہے، مگر Strata Storage کی کوئی ویلیو سائن اِن ہونے کا ثبوت نہیں ہے۔ یہ مثال فرض کرتی ہے کہ آپ کی ایپ میں cookie پر چلنے والا `/api/session` اینڈ پوائنٹ موجود ہے:

```typescript
function useAuth() {
  const [account, setAccount] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/session', { credentials: 'include' })
      .then(response => response.ok ? response.json() : null)
      .then(setAccount)
      .finally(() => setLoading(false));
  }, []);

  return { account, loading };
}
```

براؤزر کے سیشن کی لاگ اِن معلومات سرور کی جاری کی ہوئی `HttpOnly` cookie میں رکھیں۔ Strata کا JavaScript والا cookie اڈاپٹر ایسی cookie نہیں بنا سکتا۔

### آف لائن قطار {#offline-queue}

```typescript
function useOfflineQueue() {
  const storage = useStrata();
  const [queue, setQueue] = useState([]);
  const [online, setOnline] = useState(navigator.onLine);
  
  useEffect(() => {
    // Load queue
    storage.get('offline_queue').then(data => {
      if (data) setQueue(data);
    });
    
    // Monitor online status
    const handleOnline = () => {
      setOnline(true);
      processQueue();
    };
    
    const handleOffline = () => setOnline(false);
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);
  
  const addToQueue = async (action) => {
    const updated = [...queue, { ...action, id: Date.now() }];
    await storage.set('offline_queue', updated);
    setQueue(updated);
    
    if (online) processQueue();
  };
  
  const processQueue = async () => {
    const pending = await storage.get('offline_queue') || [];
    
    for (const action of pending) {
      try {
        await processAction(action);
        // Remove from queue
        const remaining = pending.filter(a => a.id !== action.id);
        await storage.set('offline_queue', remaining);
        setQueue(remaining);
      } catch (error) {
        console.error('Failed to process:', action);
        break; // Stop on first failure
      }
    }
  };
  
  return { addToQueue, queue, online };
}
```

### کوئری ہک {#query-hook}

`useStorageQuery(condition, options?)`، `strata-storage/react` سے ایکسپورٹ ہوتا ہے۔ یہ `{ data, loading, refetch }` لوٹاتا ہے اور اسٹوریج بدلنے پر دوبارہ چلتا ہے۔ شرط **ڈی کوڈ کی ہوئی ویلیو** سے صرف فیلڈز کے ناموں پر ملتی ہے (`value.` کا سابقہ نہیں لگتا؛ کی شرط کا حصہ نہیں ہے)، اس لیے ریکارڈز ایسے آبجیکٹس کی شکل میں رکھیں جن میں وہ فیلڈز ہوں جن سے آپ چھاننا چاہتے ہیں۔

```typescript
// Usage — users are stored as objects like { name, role }
function UserList() {
  const [role, setRole] = useState('user');
  const { data: users, loading } = useStorageQuery({ role });

  return (
    <div>
      <select value={role} onChange={(e) => setRole(e.target.value)}>
        <option value="user">Users</option>
        <option value="admin">Admins</option>
      </select>

      {loading ? (
        <div>Loading...</div>
      ) : (
        <ul>
          {users.map(user => (
            <li key={user.key}>{user.value.name}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
```

## اپنے ہکس {#custom-hooks}

### usePersistentState {#usepersistentstate}

```typescript
function usePersistentState(key, initialValue, options = {}) {
  const storage = useStrata();
  const [state, setState] = useState(initialValue);
  const [loaded, setLoaded] = useState(false);
  
  // Load initial value
  useEffect(() => {
    storage.get(key).then(value => {
      if (value !== null) setState(value);
      setLoaded(true);
    });
  }, [key]);
  
  // Update storage when state changes
  useEffect(() => {
    if (loaded) {
      storage.set(key, state, options);
    }
  }, [state, loaded]);
  
  return [state, setState, loaded];
}
```

### useEncryptedStorage {#useencryptedstorage}

ہک میں لپیٹنے سے پہلے انسٹنس انکرپشن آن کر کے بنائیں۔ جس انسٹنس پر انکرپشن کنفیگر نہ ہو، اس پر `useStrata()` کے ساتھ `encrypt: true` دینے سے انکرپشن مینیجر شروع نہیں ہوتا۔

```typescript
import { defineStorage } from 'strata-storage';

const encryptedStorage = defineStorage({ encryption: { enabled: true } });

function useEncryptedStorage(password: string) {
  return useMemo(() => ({
    set: (key: string, value: unknown) => encryptedStorage.set(key, value, {
      encrypt: true,
      encryptionPassword: password,
    }),
    get: (key: string) => encryptedStorage.get(key, {
      encryptionPassword: password,
    }),
    remove: (key: string) => encryptedStorage.remove(key),
  }), [password]);
}
```

## TypeScript کی سپورٹ {#typescript-support}

```typescript
interface User {
  id: string;
  name: string;
  email: string;
}

function useTypedStorage<T>(key: string, defaultValue: T) {
  const storage = useStrata();
  const [value, setValue] = useState<T>(defaultValue);
  
  useEffect(() => {
    storage.get<T>(key).then(data => {
      if (data) setValue(data);
    });
  }, [key]);
  
  const updateValue = async (newValue: T) => {
    await storage.set(key, newValue);
    setValue(newValue);
  };
  
  return [value, updateValue] as const;
}

// Usage
const [user, setUser] = useTypedStorage<User>('current_user', {
  id: '',
  name: '',
  email: ''
});
```

## یہ بھی دیکھیں {#see-also}

- [Vue کمپوزیبلز](./vue-composables.md)
- [Angular سروسز](./angular-services.md)
- [React کے ساتھ استعمال](./frameworks/react.md)