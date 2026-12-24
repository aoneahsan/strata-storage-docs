---
description: "React で Strata Storage を使う：createStrataHooks() によるプロバイダー不要のフック、従来のプロバイダー、リストやオブジェクトの useStorage、暗号化した値。"
---

# React のサンプル

React アプリで Strata Storage を使うサンプルです。

## インストール {#installation}

```bash
yarn add strata-storage
```

`react` は任意のピア依存です（`>= 19.2.3`）。いつもどおりにインストールしてください。

## プロバイダー不要の使い方（推奨、2.5.0 以降） {#provider-free-usage-recommended-250}

いちばん簡単な形では、`<StrataProvider>` は要りません。`defineStorage()` でインスタンスを 1 つ作り、モジュールのスコープで `createStrataHooks()` を使ってフックを結び付ければ、どこでも使えます。

```tsx
// storage.ts
import { defineStorage } from 'strata-storage';
import { createStrataHooks } from 'strata-storage/react';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'localStorage'] });
export const { useStorage, useStorageQuery, useStorageTTL } = createStrataHooks(storage);
```

`createStrataHooks(instance)` は 3 つのフックを返します。

- `useStorage<T>(key, defaultValue?, options?)` → `[value, setValue, loading]`。`setValue(null)` でキーを削除します。ほかのタブなどでそのキーが変わると、再レンダリングします。
- `useStorageQuery<T>(condition, options?)` → `{ data, loading, refetch }`.
- `useStorageTTL(key, options?)` → `{ ttl, extendTTL, persist }`。`ttl` は残りのミリ秒（または `null`）です。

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

インスタンスの操作を直接呼ぶこともできます。`initialize()` は不要で、すぐに動きます。

```tsx
import { storage } from './storage';

await storage.set('lastSeen', Date.now());
const lastSeen = await storage.get<number>('lastSeen');
```

## プロバイダーを使う準備（従来の方法） {#provider-based-setup-classic}

プロバイダーを使う書き方も、これまでどおり動きます。`2.5.0` から、`<StrataProvider>` は `instance` prop を受け取り、自分で作ったインスタンスを包めます。代わりに `config` を渡せば、プロバイダーがインスタンスを作ります。コンポーネントは、エクスポートされた `useStorage`、`useStorageQuery`、`useStorageTTL`、`useStrata` フックを使い、コンテキストからインスタンスを読みます。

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

`config` から作った場合、プロバイダーがインスタンスを初期化し、アンマウント時に閉じます。`instance` を渡した場合、呼び出し側が持つインスタンスを閉じることはありません。`useStrata()` は、プロバイダーの外で呼ぶとエラーを投げます。プロバイダーを使わないコードでは、代わりに `createStrataHooks()` を使ってください。

## フックのサンプル {#hook-examples}

### useStrata フック {#usestrata-hook}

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

### useStorage フック {#usestorage-hook}

`useStorage<T>(key, defaultValue?, options?)` は `[value, setValue, loading]` を返します。`value` は常に `T | null` です（`defaultValue` を渡しても、最初の読み取りが終わるまでは null）。そのため、`loading` を確かめ、マークアップの中で既定値に切り替えてください。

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

### リストとオブジェクト（useStorage） {#lists--objects-usestorage}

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

## 高度なパターン {#advanced-patterns}

### 暗号化したストレージ {#encrypted-storage}

暗号化専用のフックはありません。暗号化をオンにしてインスタンスを作り、呼び出しごとにパスワードを渡してください。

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

### クエリのフック {#query-hook}

`useStorageQuery<T>(condition, options?)` は `{ data, loading, refetch }` を返し、ストレージが変わると自動で実行し直します。条件は、フィールド名だけで**復元した値**と照合します（`value.` の接頭辞は付けず、キーは条件に含まれません）。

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

### タブ間の同期 {#cross-tab-sync}

同期専用のフックはありません。別のタブでキーが変わると、`useStorage` が再レンダリングします。ウェブのアダプターでは、タブ間の更新は `source: 'remote'` として届き、フックが自動で読み直します。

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

## フォームの保存 {#form-persistence}

下書きのフォームは、値のオブジェクト全体を `useStorage` で 1 つのキーに保存することで、自動で残ります。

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

## コンポーネント間で状態を共有する {#sharing-state-across-components}

別のコンテキストは不要です。Strata は、結び付けたすべてのフックに変更を知らせるので、`useStorage` で同じキーを読むコンポーネントは、どれも同じ値にそろいます。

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

## 性能の最適化 {#performance-optimization}

`useStorageMemo`/`useStorageCallback` というフックはありません。`useStorage` を、React に備わっている `useMemo`/`useCallback` と組み合わせてください。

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

## テスト {#testing}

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

## ベストプラクティス {#best-practices}

1. **つなぎ方を 1 つ選ぶ**：プロバイダー不要の `createStrataHooks(instance)`（推奨、2.5.0 以降）を使う**か**、ツリーを `<StrataProvider>` で包みます。両方は要りません。
2. **読み込み中の状態を扱う**：最初の読み取りが終わるまで、フックは `null` を返します。使う前に `loading` と null を確かめてください。
3. **エラーバウンダリー**：ストレージの操作をエラーバウンダリーで包む
4. **型の安全性**：型推論を活かすために TypeScript を使う
5. **片付け**：プロバイダーに結び付いたフックは自動で購読を解除します。手動の `subscribe()` は、`useEffect` のクリーンアップで片付けてください

## 関連項目 {#see-also}

- [React フックのサンプル](../react-hooks.md)
- [Vue のサンプル](./vue.md)
- [Angular のサンプル](./angular.md)
- [基本の使い方](../basic-usage.md)
