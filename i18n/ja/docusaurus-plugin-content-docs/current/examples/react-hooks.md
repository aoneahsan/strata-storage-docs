---
description: "Strata Storage の React フックのサンプル：useStrata と useStorage、残るフォームの状態、タブ間で同期するカート、ログイン状態の UI、オフラインの待ち行列。"
---

# React フックのサンプル

Strata Storage を React のフックで使うサンプルです。

## セットアップ {#setup}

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

> プロバイダーを使いたくない場合は、`defineStorage()` でインスタンスを作り、`createStrataHooks(instance)` で同じフックを結び付けてください（2.5.0 以降）。下のサンプルは、書き方をそろえるため、プロバイダーに結び付いたフックを使っています。

## フックの基本の使い方 {#basic-hook-usage}

### useStrata フック {#usestrata-hook}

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

### useStorage フック {#usestorage-hook}

`useStorage<T>(key, defaultValue?, options?)` は `[value, setValue, loading]` を返します。最初の読み取りが終わるまで `value` は `T | null` なので、`loading` を確かめ、マークアップの中で既定値に切り替えてください。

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

## 高度なパターン {#advanced-patterns}

### 残るフォームの状態 {#persistent-form-state}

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

### 同期するショッピングカート {#shopping-cart-with-sync}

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

### 認証状態の管理 {#auth-state-management}

認証を受け持つのはサーバーです。フックはそのセッションの状態を表示できますが、Strata Storage に値があることは、ログインの証明になりません。このサンプルは、Cookie を使う `/api/session` エンドポイントがアプリにあるものとしています。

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

ブラウザーのセッションの認証情報は、サーバーが発行する `HttpOnly` の Cookie に置いてください。JavaScript で動く Strata の Cookie アダプターでは作れません。

### オフラインの待ち行列 {#offline-queue}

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

### クエリのフック {#query-hook}

`useStorageQuery(condition, options?)` は `strata-storage/react` からエクスポートされています。`{ data, loading, refetch }` を返し、ストレージが変わると実行し直します。条件は、フィールド名だけで**復元した値**と照合します（`value.` の接頭辞は付けず、キーは条件に含まれません）。そのため、絞り込みに使いたいフィールドを持つオブジェクトとしてレコードを保存してください。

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

## 独自のフック {#custom-hooks}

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

フックで包む前に、暗号化をオンにしてインスタンスを作ってください。設定のない `useStrata()` のインスタンスに `encrypt: true` を渡しても、暗号化マネージャーは初期化されません。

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

## TypeScript の対応 {#typescript-support}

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

## 関連項目 {#see-also}

- [Vue コンポーザブル](./vue-composables.md)
- [Angular サービス](./angular-services.md)
- [React との連携](./frameworks/react.md)