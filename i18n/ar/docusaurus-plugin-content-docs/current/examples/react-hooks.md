---
description: "أمثلة خطافات React في Strata Storage: ‏useStrata وuseStorage، وحالة نموذج دائمة، وعربة تتزامن بين علامات التبويب، وحالة تسجيل الدخول، وطابور دون اتصال."
---

# أمثلة خطافات React

أمثلة على استخدام Strata Storage مع خطافات React.

## الإعداد {#setup}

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

> لمن يفضّل العمل بلا Provider: يُنشأ مثيل بـ `defineStorage()` وتُربط الخطافات نفسها بـ `createStrataHooks(instance)` ‏(2.5.0+). تستخدم الأمثلة أدناه الخطافات المرتبطة بـ Provider ليبقى أسلوبها واحدًا.

## استخدام أساسي للخطافات {#basic-hook-usage}

### خطاف useStrata {#usestrata-hook}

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

### خطاف useStorage {#usestorage-hook}

تعيد `useStorage<T>(key, defaultValue?, options?)` ‏`[value, setValue, loading]`. وتكون `value` هي `T | null` حتى تنتهي القراءة الأولى، فينبغي فحص `loading` واستخدام القيمة الافتراضية في شيفرة العرض.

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

## أنماط متقدمة {#advanced-patterns}

### حالة نموذج دائمة {#persistent-form-state}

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

### عربة تسوق مع المزامنة {#shopping-cart-with-sync}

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

### إدارة حالة المصادقة {#auth-state-management}

المصادقة ملك للخادم. يستطيع الخطاف عرض حالة جلسته، لكن وجود قيمة في Strata Storage ليس دليلًا على تسجيل الدخول. يفترض هذا المثال أن التطبيق المضيف يتيح نقطة نهاية `/api/session` تعتمد على ملف تعريف ارتباط:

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

ينبغي حفظ بيانات اعتماد الجلسة في المتصفح داخل ملف تعريف ارتباط `HttpOnly` يصدره الخادم. ولا يستطيع محوّل ملفات تعريف الارتباط في Strata إنشاءه لأنه يعمل بـ JavaScript.

### طابور دون اتصال {#offline-queue}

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

### خطاف الاستعلام {#query-hook}

تُصدَّر `useStorageQuery(condition, options?)` من `strata-storage/react`. وتعيد `{ data, loading, refetch }` وتعمل من جديد عند تغيّر التخزين. يطابق الشرط **القيمة بعد فك ترميزها** بأسماء الحقول المجردة (بلا بادئة `value.`؛ والمفتاح ليس جزءًا من الشرط)، فتُخزَّن السجلات ككائنات فيها الحقول المراد التصفية بها.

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

## خطافات مخصصة {#custom-hooks}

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

يُنشأ المثيل مع تفعيل التشفير قبل تغليفه في خطاف. وتمرير `encrypt: true` إلى مثيل `useStrata()` غير مضبوط للتشفير لا يهيئ مدير التشفير.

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

## دعم TypeScript {#typescript-support}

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

## انظر أيضًا {#see-also}

- [دوال Vue التركيبية](./vue-composables.md)
- [خدمات Angular](./angular-services.md)
- [التكامل مع React](./frameworks/react.md)