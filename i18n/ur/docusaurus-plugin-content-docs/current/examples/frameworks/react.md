---
description: "React میں Strata Storage: createStrataHooks()‎ کے ہکس provider کے بغیر، پرانا provider، فہرستوں اور آبجیکٹس کے لیے useStorage اور ہکس میں انکرپٹڈ ویلیوز۔"
---

# React فریم ورک کی مثالیں

React ایپس میں Strata Storage استعمال کرنے کی مثالیں۔

## انسٹالیشن {#installation}

```bash
yarn add strata-storage
```

`react` اختیاری peer ڈیپنڈنسی ہے (`>= 19.2.3`)؛ اسے ویسے ہی انسٹال کریں جیسے ہمیشہ کرتے ہیں۔

## provider کے بغیر استعمال (یہی تجویز کیا جاتا ہے، 2.5.0+) {#provider-free-usage-recommended-250}

سب سے سادہ طریقے میں `<StrataProvider>` کی ضرورت نہیں۔ `defineStorage()` سے ایک انسٹنس بنائیں، ماڈیول کی سطح پر `createStrataHooks()` سے ہکس اس کے ساتھ جوڑیں، پھر انہیں کہیں بھی استعمال کریں۔

```tsx
// storage.ts
import { defineStorage } from 'strata-storage';
import { createStrataHooks } from 'strata-storage/react';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'localStorage'] });
export const { useStorage, useStorageQuery, useStorageTTL } = createStrataHooks(storage);
```

`createStrataHooks(instance)` تین ہکس لوٹاتا ہے:

- `useStorage<T>(key, defaultValue?, options?)` → `[value, setValue, loading]`۔ `setValue(null)` کی کو ہٹا دیتا ہے۔ دوسرے ٹیب یا کہیں اور سے اس کی میں تبدیلی آئے تو کمپونینٹ دوبارہ رینڈر ہوتا ہے۔
- `useStorageQuery<T>(condition, options?)` → `{ data, loading, refetch }`.
- `useStorageTTL(key, options?)` → `{ ttl, extendTTL, persist }`، جہاں `ttl` باقی ملی سیکنڈ ہیں (یا `null`)۔

```tsx
// Settings.tsx
import { useStorage } from './storage';

function Settings() {
  const [theme, setTheme, loading] = useStorage<string>('theme', 'light');

  if (loading) return <p>Loading…</p>;

  return (
    <button onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
      Theme: {theme}
    </button>
  );
}
```

آپ انسٹنس پر کام براہِ راست بھی کال کر سکتے ہیں؛ یہ فوراً چلتا ہے، `initialize()` کی ضرورت نہیں:

```tsx
import { storage } from './storage';

await storage.set('lastSeen', Date.now());
const lastSeen = await storage.get<number>('lastSeen');
```

## provider والا سیٹ اپ (پرانا طریقہ) {#provider-based-setup-classic}

Provider والا طریقہ اب بھی چلتا ہے۔ `2.5.0` سے `<StrataProvider>` میں `instance` کا prop ہے، تاکہ وہ آپ کے اپنے بنائے ہوئے انسٹنس کو لپیٹ سکے؛ انسٹنس اسی سے بنوانا ہو تو `config` دیں۔ پھر کمپونینٹس ایکسپورٹ کیے ہوئے ہکس `useStorage`، `useStorageQuery`، `useStorageTTL` اور `useStrata` سے context میں سے انسٹنس لیتے ہیں۔

```tsx
import React from 'react';
import { StrataProvider } from 'strata-storage/react';
import { storage } from './storage';

function App() {
  return (
    // Wrap an existing instance…
    <StrataProvider instance={storage}>
      <YourApp />
    </StrataProvider>
  );
}

// …or let the Provider create one from config:
// <StrataProvider config={{ defaultStorages: ['indexedDB', 'localStorage'] }}> … </StrataProvider>
```

`config` سے بنا ہو تو Provider انسٹنس کو شروع کرتا ہے اور ہٹنے پر بند کر دیتا ہے؛ `instance` دیا گیا ہو تو کال کرنے والے کا انسٹنس کبھی بند نہیں کرتا۔ `useStrata()` کو Provider کے باہر کال کریں تو ایرر آتا ہے؛ provider کے بغیر والے کوڈ میں اس کی جگہ `createStrataHooks()` استعمال کریں۔

## ہکس کی مثالیں {#hook-examples}

### useStrata ہک {#usestrata-hook}

```tsx
import { useStrata } from 'strata-storage/react';

function MyComponent() {
  const storage = useStrata();
  const [data, setData] = useState(null);

  useEffect(() => {
    // Load data on mount
    storage.get('my-data').then(setData);
  }, [storage]);

  const saveData = async (newData) => {
    await storage.set('my-data', newData);
    setData(newData);
  };

  return (
    <div>
      <pre>{JSON.stringify(data, null, 2)}</pre>
      <button onClick={() => saveData({ updated: Date.now() })}>
        Update Data
      </button>
    </div>
  );
}
```

### useStorage ہک {#usestorage-hook}

`useStorage<T>(key, defaultValue?, options?)`، `[value, setValue, loading]` لوٹاتا ہے۔ `value` ہمیشہ `T | null` ہوتی ہے (پہلا ریڈ مکمل ہونے تک null، چاہے `defaultValue` دی گئی ہو)، اس لیے `loading` دیکھیں اور ڈیفالٹ ویلیو مارک اپ میں لگائیں۔

```tsx
import { useStorage } from './storage';

function Settings() {
  const [theme, setTheme, loadingTheme] = useStorage<string>('theme', 'light');
  const [language, setLanguage, loadingLang] = useStorage<string>('language', 'en');
  const [notifications, setNotifications, loadingNotif] = useStorage<boolean>('notifications', true);

  if (loadingTheme || loadingLang || loadingNotif) return <p>Loading…</p>;

  return (
    <div>
      <label>
        Theme:
        <select value={theme ?? 'light'} onChange={(e) => setTheme(e.target.value)}>
          <option value="light">Light</option>
          <option value="dark">Dark</option>
          <option value="auto">Auto</option>
        </select>
      </label>

      <label>
        Language:
        <select value={language ?? 'en'} onChange={(e) => setLanguage(e.target.value)}>
          <option value="en">English</option>
          <option value="es">Spanish</option>
          <option value="fr">French</option>
        </select>
      </label>

      <label>
        <input
          type="checkbox"
          checked={notifications ?? true}
          onChange={(e) => setNotifications(e.target.checked)}
        />
        Enable Notifications
      </label>
    </div>
  );
}
```

### فہرستیں اور آبجیکٹس (useStorage) {#lists--objects-usestorage}

```tsx
import { useState } from 'react';
import { useStorage } from './storage';

interface Todo { id: number; text: string; completed: boolean }

function TodoList() {
  const [todos, setTodos, loading] = useStorage<Todo[]>('todos', []);
  const [input, setInput] = useState('');

  if (loading || todos === null) return <p>Loading…</p>;

  const addTodo = () => {
    if (input.trim()) {
      setTodos([...todos, {
        id: Date.now(),
        text: input,
        completed: false
      }]);
      setInput('');
    }
  };

  const toggleTodo = (id: number) => {
    setTodos(todos.map(todo =>
      todo.id === id ? { ...todo, completed: !todo.completed } : todo
    ));
  };

  const deleteTodo = (id: number) => {
    setTodos(todos.filter(todo => todo.id !== id));
  };

  return (
    <div>
      <div>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && addTodo()}
        />
        <button onClick={addTodo}>Add Todo</button>
      </div>
      
      <ul>
        {todos.map(todo => (
          <li key={todo.id}>
            <input
              type="checkbox"
              checked={todo.completed}
              onChange={() => toggleTodo(todo.id)}
            />
            <span style={{
              textDecoration: todo.completed ? 'line-through' : 'none'
            }}>
              {todo.text}
            </span>
            <button onClick={() => deleteTodo(todo.id)}>Delete</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
```

## ایڈوانسڈ طریقے {#advanced-patterns}

### انکرپٹڈ اسٹوریج {#encrypted-storage}

انکرپشن کے لیے الگ ہک نہیں ہے۔ انکرپشن آن کر کے انسٹنس بنائیں، پھر ہر کال پر پاس ورڈ دیں۔

```tsx
import { useState } from 'react';
import { defineStorage } from 'strata-storage';

const secureStorage = defineStorage({ encryption: { enabled: true } });

function SecureData() {
  const [data, setData] = useState(null);
  const [pwd, setPwd] = useState('');

  const unlock = async () => {
    const secureData = await secureStorage.get('secure-data', { encryptionPassword: pwd });
    setData(secureData);
  };

  const saveSecure = async (value) => {
    await secureStorage.set('secure-data', value, { encrypt: true, encryptionPassword: pwd });
    setData(value);
  };

  return (
    <div>
      {!data ? (
        <div>
          <input
            type="password"
            value={pwd}
            onChange={(e) => setPwd(e.target.value)}
            placeholder="Enter password"
          />
          <button onClick={unlock}>Unlock</button>
        </div>
      ) : (
        <div>
          <pre>{JSON.stringify(data, null, 2)}</pre>
          <button onClick={() => saveSecure({ 
            secret: 'Updated at ' + new Date().toISOString() 
          })}>
            Update Secure Data
          </button>
        </div>
      )}
    </div>
  );
}
```

### کوئری ہک {#query-hook}

`useStorageQuery<T>(condition, options?)`، `{ data, loading, refetch }` لوٹاتا ہے اور اسٹوریج بدلنے پر خود دوبارہ چلتا ہے۔ شرط **ڈی کوڈ کی ہوئی ویلیو** سے صرف فیلڈز کے ناموں پر ملتی ہے (`value.` کا سابقہ نہیں لگتا؛ کی شرط کا حصہ نہیں ہے)۔

```tsx
import { useState } from 'react';
import { useStorageQuery } from './storage';

interface User { name: string; email: string; role: string }

function UserList() {
  const [role, setRole] = useState('user');
  const { data: users, loading } = useStorageQuery<User>({ role });

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <select value={role} onChange={(e) => setRole(e.target.value)}>
        <option value="user">Users</option>
        <option value="admin">Admins</option>
        <option value="moderator">Moderators</option>
      </select>

      <ul>
        {users.map(({ key, value }) => (
          <li key={key}>
            {value.name} ({value.email}) - {value.role}
          </li>
        ))}
      </ul>
    </div>
  );
}
```

### ٹیبز کے درمیان سنک {#cross-tab-sync}

سنک کے لیے الگ ہک نہیں ہے؛ دوسرے ٹیب میں کی بدلنے پر `useStorage` پہلے ہی دوبارہ رینڈر کرتا ہے۔ ویب اڈاپٹرز کی دوسرے ٹیبز سے آنے والی تبدیلیاں `source: 'remote'` کے ساتھ پہنچتی ہیں اور ہک خود دوبارہ پڑھ لیتا ہے۔

```tsx
import { useStorage } from './storage';

interface Counter { count: number; lastUpdated: string | null }

function SyncedComponent() {
  const [value, setValue, loading] = useStorage<Counter>('shared-state', {
    count: 0,
    lastUpdated: null
  });

  if (loading || value === null) return <p>Loading…</p>;

  const increment = () => {
    setValue({
      count: value.count + 1,
      lastUpdated: new Date().toISOString()
    });
  };

  return (
    <div>
      <h3>Count: {value.count}</h3>
      <p>Last Updated: {value.lastUpdated || 'Never'}</p>
      <button onClick={increment}>Increment</button>
    </div>
  );
}
```

## فارم کا ڈیٹا برقرار رکھنا {#form-persistence}

تمام ویلیوز کا آبجیکٹ `useStorage` سے ایک ہی کی پر رکھنے سے فارم کا ڈرافٹ خود بخود محفوظ رہتا ہے۔

```tsx
import { useStorage } from './storage';

interface ContactValues { name?: string; email?: string; message?: string }

function ContactForm() {
  const [values, setValues, loading] = useStorage<ContactValues>('contact-form', {});

  if (loading || values === null) return <p>Loading…</p>;

  const isDirty = Object.keys(values).length > 0;
  const updateValue = (field: keyof ContactValues, value: string) =>
    setValues({ ...values, [field]: value });
  const clearForm = () => setValues({});

  const handleSubmit = async (e) => {
    e.preventDefault();
    // Submit form
    await submitForm(values);
    await clearForm();
  };

  return (
    <form onSubmit={handleSubmit}>
      <input
        name="name"
        value={values.name || ''}
        onChange={(e) => updateValue('name', e.target.value)}
        placeholder="Name"
      />
      
      <input
        name="email"
        type="email"
        value={values.email || ''}
        onChange={(e) => updateValue('email', e.target.value)}
        placeholder="Email"
      />
      
      <textarea
        name="message"
        value={values.message || ''}
        onChange={(e) => updateValue('message', e.target.value)}
        placeholder="Message"
        rows={5}
      />
      
      <div>
        <button type="submit">Submit</button>
        {isDirty && (
          <button type="button" onClick={clearForm}>
            Clear Draft
          </button>
        )}
      </div>
      
      {isDirty && <p>Draft saved automatically</p>}
    </form>
  );
}
```

## کمپونینٹس کے درمیان حالت شیئر کرنا {#sharing-state-across-components}

الگ context کی ضرورت نہیں؛ `useStorage` سے ایک ہی کی پڑھنے والے تمام کمپونینٹس سنک رہتے ہیں، کیونکہ Strata تبدیلی کی خبر ہر جڑے ہوئے ہک کو دیتا ہے۔

```tsx
import { useStorage } from './storage';

interface UserData {
  id: string;
  name: string;
  email: string;
  preferences: {
    theme: 'light' | 'dark';
    notifications: boolean;
  };
}

const DEFAULT_USER: UserData = {
  id: '',
  name: '',
  email: '',
  preferences: { theme: 'light', notifications: true },
};

function UserProfile() {
  const [user, setUser, loading] = useStorage<UserData>('user-data', DEFAULT_USER);

  if (loading || user === null) return <p>Loading…</p>;

  return (
    <div>
      <h2>{user.name}</h2>
      <p>{user.email}</p>

      <button onClick={() => setUser({
        ...user,
        preferences: {
          ...user.preferences,
          theme: user.preferences.theme === 'light' ? 'dark' : 'light'
        }
      })}>
        Toggle Theme
      </button>
    </div>
  );
}
```

## کارکردگی بہتر کرنا {#performance-optimization}

`useStorageMemo`/`useStorageCallback` نام کے ہکس نہیں ہیں؛ `useStorage` کو React کے اپنے `useMemo`/`useCallback` کے ساتھ ملا کر استعمال کریں۔

```tsx
import { useMemo, useCallback } from 'react';
import { useStorage, storage } from './storage';

function OptimizedComponent() {
  const [rawData, , loading] = useStorage<number[]>('large-dataset', []);

  // Re-compute only when the stored dataset changes.
  const processedData = useMemo(
    () => (rawData ? processData(rawData) : null),
    [rawData],
  );

  // A stable callback that appends to a stored list.
  const addDataPoint = useCallback(async (point: number) => {
    const current = (await storage.get<number[]>('data')) ?? [];
    await storage.set('data', [...current, point]);
  }, []);

  return (
    <div>
      {!loading && processedData && (
        <DataVisualization data={processedData} />
      )}
      <button onClick={() => addDataPoint(Date.now())}>
        Add Data Point
      </button>
    </div>
  );
}
```

## ٹیسٹنگ {#testing}

```tsx
import { renderHook, act, waitFor } from '@testing-library/react';
import { defineStorage } from 'strata-storage';
import { createStrataHooks } from 'strata-storage/react';

describe('useStorage', () => {
  const storage = defineStorage({ namespace: 'test' });
  const { useStorage } = createStrataHooks(storage);

  it('should persist value', async () => {
    const { result } = renderHook(() => useStorage<string>('test-key', 'initial'));

    // value is null while the first read resolves (result.current[2] === loading)
    await waitFor(() => expect(result.current[2]).toBe(false));
    expect(result.current[0]).toBe('initial');

    await act(async () => {
      await result.current[1]('updated');
    });

    expect(result.current[0]).toBe('updated');
  });
});
```

## اچھے طریقے {#best-practices}

1. **جوڑنے کا ایک ہی طریقہ رکھیں**: provider کے بغیر `createStrataHooks(instance)` (یہی تجویز کیا جاتا ہے، 2.5.0+) **یا** پورے ٹری کو `<StrataProvider>` میں لپیٹیں؛ دونوں کی ضرورت نہیں۔
2. **لوڈنگ کی حالت سنبھالیں**: پہلا ریڈ مکمل ہونے تک ہکس `null` لوٹاتے ہیں؛ `loading` دیکھیں اور استعمال سے پہلے null جانچیں۔
3. **ایرر باؤنڈریز**: اسٹوریج کے کاموں کو ایرر باؤنڈری میں رکھیں
4. **ٹائپ کا تحفظ**: بہتر ٹائپس کے لیے TypeScript استعمال کریں
5. **صفائی**: Provider سے جڑے ہکس سبسکرپشن خود بند کر دیتے ہیں؛ اپنی کی ہوئی `subscribe()` کالز `useEffect` کی صفائی میں بند کریں

## یہ بھی دیکھیں {#see-also}

- [React Hooks کی مثال](../react-hooks.md)
- [Vue کی مثالیں](./vue.md)
- [Angular کی مثالیں](./angular.md)
- [بنیادی استعمال](../basic-usage.md)
