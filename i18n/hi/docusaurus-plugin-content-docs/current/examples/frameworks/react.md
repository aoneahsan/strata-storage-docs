---
description: "React में Strata Storage: createStrataHooks() से बिना Provider के hooks, पुराना Provider, सूची और ऑब्जेक्ट के लिए useStorage, और एन्क्रिप्ट की हुई वैल्यू।"
---

# React फ़्रेमवर्क के उदाहरण

React ऐप में Strata Storage इस्तेमाल करने के उदाहरण।

## इंस्टॉलेशन {#installation}

```bash
yarn add strata-storage
```

`react` वैकल्पिक peer dependency है (`>= 19.2.3`); इसे हमेशा की तरह इंस्टॉल करें।

## बिना Provider का इस्तेमाल (सुझाया गया, 2.5.0+) {#provider-free-usage-recommended-250}

सबसे आसान तरीक़े में `<StrataProvider>` नहीं चाहिए। `defineStorage()` से एक इंस्टेंस बनाएँ, मॉड्यूल के स्तर पर `createStrataHooks()` से hooks को उससे जोड़ें, फिर उन्हें कहीं भी इस्तेमाल करें।

```tsx
// storage.ts
import { defineStorage } from 'strata-storage';
import { createStrataHooks } from 'strata-storage/react';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'localStorage'] });
export const { useStorage, useStorageQuery, useStorageTTL } = createStrataHooks(storage);
```

`createStrataHooks(instance)` तीन hooks लौटाता है:

- `useStorage<T>(key, defaultValue?, options?)` → `[value, setValue, loading]`। `setValue(null)` की को हटा देता है। दूसरे टैब या कहीं और से वह की बदले, तो कंपोनेंट फिर रेंडर होता है।
- `useStorageQuery<T>(condition, options?)` → `{ data, loading, refetch }`.
- `useStorageTTL(key, options?)` → `{ ttl, extendTTL, persist }`, जहाँ `ttl` बचे हुए मिलीसेकंड है (या `null`)।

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

काम सीधे इंस्टेंस पर भी कॉल किए जा सकते हैं; वह तुरंत चलता है, `initialize()` की ज़रूरत नहीं:

```tsx
import { storage } from './storage';

await storage.set('lastSeen', Date.now());
const lastSeen = await storage.get<number>('lastSeen');
```

## Provider वाला सेटअप (पुराना तरीक़ा) {#provider-based-setup-classic}

Provider वाला ढंग अब भी चलता है। `2.5.0` से `<StrataProvider>` में `instance` prop है, ताकि वह आपके बनाए इंस्टेंस को लपेट सके; `config` दें, तो वह इंस्टेंस ख़ुद बनाता है। फिर कंपोनेंट एक्सपोर्ट किए गए `useStorage`, `useStorageQuery`, `useStorageTTL` और `useStrata` hooks से context का इंस्टेंस पढ़ते हैं।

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

`config` से बनने पर Provider इंस्टेंस शुरू करता है और unmount पर बंद कर देता है; `instance` दिया गया हो, तो बाहर से आए उस इंस्टेंस को कभी बंद नहीं करता। Provider के बाहर `useStrata()` कॉल करने पर एरर आता है; बिना Provider वाले कोड में `createStrataHooks()` इस्तेमाल करें।

## Hooks के उदाहरण {#hook-examples}

### useStrata hook {#usestrata-hook}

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

### useStorage hook {#usestorage-hook}

`useStorage<T>(key, defaultValue?, options?)`, `[value, setValue, loading]` लौटाता है। `value` हमेशा `T | null` होती है (पहली रीड पूरी होने तक null, भले ही `defaultValue` दी हो), इसलिए `loading` देखें और मार्कअप में डिफ़ॉल्ट पर आ जाएँ।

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

### सूचियाँ और ऑब्जेक्ट (useStorage) {#lists--objects-usestorage}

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

## उन्नत तरीक़े {#advanced-patterns}

### एन्क्रिप्ट किया स्टोरेज {#encrypted-storage}

एन्क्रिप्शन के लिए अलग hook नहीं है। एन्क्रिप्शन चालू करके इंस्टेंस बनाएँ, फिर हर कॉल पर पासवर्ड दें।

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

### क्वेरी hook {#query-hook}

`useStorageQuery<T>(condition, options?)`, `{ data, loading, refetch }` लौटाता है और स्टोरेज बदलने पर अपने आप फिर चलता है। शर्त **डीकोड की हुई वैल्यू** से सीधे फ़ील्ड के नाम पर मिलती है (`value.` प्रीफ़िक्स नहीं; की शर्त का हिस्सा नहीं है)।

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

### टैब के बीच सिंक {#cross-tab-sync}

सिंक के लिए अलग hook नहीं है; दूसरे टैब में की बदलने पर `useStorage` पहले से ही फिर रेंडर करता है। वेब अडैप्टर में दूसरे टैब के बदलाव `source: 'remote'` के साथ आते हैं और hook अपने आप वैल्यू फिर पढ़ता है।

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

## फ़ॉर्म का डेटा बनाए रखना {#form-persistence}

ड्राफ़्ट फ़ॉर्म की सारी वैल्यू वाला ऑब्जेक्ट `useStorage` से एक की में रखें, तो वह अपने आप सहेजा जाता है।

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

## कंपोनेंट के बीच स्थिति साझा करना {#sharing-state-across-components}

अलग context की ज़रूरत नहीं: `useStorage` से एक ही की पढ़ने वाले सभी कंपोनेंट एक साथ ताज़ा रहते हैं, क्योंकि Strata जुड़े हुए हर hook को बदलाव भेजता है।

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

## परफ़ॉर्मेंस बेहतर करना {#performance-optimization}

`useStorageMemo`/`useStorageCallback` नाम के hooks नहीं हैं; `useStorage` के साथ React के अपने `useMemo`/`useCallback` इस्तेमाल करें।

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

## टेस्ट करना {#testing}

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

## अच्छे तरीक़े {#best-practices}

1. **एक ही तरीक़ा चुनें**: बिना Provider के `createStrataHooks(instance)` (सुझाया गया, 2.5.0+) **या** पूरे ट्री को `<StrataProvider>` में लपेटना; दोनों की ज़रूरत नहीं।
2. **लोड होने की स्थिति संभालें**: पहली रीड पूरी होने तक hooks `null` लौटाते हैं; इस्तेमाल से पहले `loading` और null की जाँच करें।
3. **Error Boundary**: स्टोरेज के कामों को error boundary में लपेटें
4. **टाइप की सुरक्षा**: टाइप बेहतर पहचाने जाएँ, इसके लिए TypeScript इस्तेमाल करें
5. **सफ़ाई**: Provider से जुड़े hooks सब्सक्रिप्शन अपने आप बंद करते हैं; ख़ुद की `subscribe()` कॉल को `useEffect` के cleanup में बंद करें

## यह भी देखें {#see-also}

- [React Hooks का उदाहरण](../react-hooks.md)
- [Vue के उदाहरण](./vue.md)
- [Angular के उदाहरण](./angular.md)
- [बुनियादी इस्तेमाल](../basic-usage.md)
