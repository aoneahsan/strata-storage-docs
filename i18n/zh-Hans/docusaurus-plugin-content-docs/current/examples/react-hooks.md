---
description: "Strata Storage 的 React hook 示例：useStrata 和 useStorage、持久的表单状态、跨标签页同步的购物车、登录界面状态和离线队列。"
---

# React Hooks 示例

使用 Strata Storage 与 React hooks 集成的示例。

## 设置 {#setup}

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

> 不想使用 Provider？用 `defineStorage()` 创建实例，再用 `createStrataHooks(instance)`（2.5.0+）绑定同样的 hooks。为保持一致，下面的示例使用绑定到 Provider 的 hooks。

## Hook 基本用法 {#basic-hook-usage}

### useStrata Hook {#usestrata-hook}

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

### useStorage Hook {#usestorage-hook}

`useStorage<T>(key, defaultValue?, options?)` 返回 `[value, setValue, loading]`。第一次读取完成之前，`value` 是 `T | null`，所以请先判断 `loading`，或在标记中使用默认值作为后备。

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

## 进阶写法 {#advanced-patterns}

### 持久的表单状态 {#persistent-form-state}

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

### 带同步的购物车 {#shopping-cart-with-sync}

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

### 管理认证状态 {#auth-state-management}

认证由服务器掌管。hook 可以显示会话状态，但 Strata Storage 中的值不能证明已经登录。这个示例假定宿主应用提供基于 cookie 的 `/api/session` 端点：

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

请把浏览器会话凭据放在由服务器发出的 `HttpOnly` cookie 中。Strata 的 JavaScript cookie 适配器无法创建它。

### 离线队列 {#offline-queue}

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

### 查询 hook {#query-hook}

`useStorageQuery(condition, options?)` 由 `strata-storage/react` 导出。它返回 `{ data, loading, refetch }`，并在存储变化时重新运行。条件用直接的字段名匹配**解码后的值**（没有 `value.` 前缀；键不属于条件），所以请把记录存成对象，并带上你想用来过滤的字段。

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

## 自定义 hooks {#custom-hooks}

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

请先创建开启加密的实例，再把它包进 hook。向没有配置的 `useStrata()` 实例传入 `encrypt: true`，不会初始化加密管理器。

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

## 支持 TypeScript {#typescript-support}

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

## 另请参阅 {#see-also}

- [Vue 组合式函数](./vue-composables.md)
- [Angular 服务](./angular-services.md)
- [React 集成](./frameworks/react.md)