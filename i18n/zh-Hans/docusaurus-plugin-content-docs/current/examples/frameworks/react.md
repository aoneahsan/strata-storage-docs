---
description: "在 React 中使用 Strata Storage：createStrataHooks() 提供的免 provider hooks、经典的 provider、用于列表和对象的 useStorage，以及加密的 hook 值。"
---

# React 框架示例

在 React 应用中使用 Strata Storage 的示例。

## 安装 {#installation}

```bash
yarn add strata-storage
```

`react` 是可选的 peer 依赖（`>= 19.2.3`），按平时的方式安装即可。

## 不需要 provider 的用法（推荐，2.5.0+） {#provider-free-usage-recommended-250}

最简单的写法不需要 `<StrataProvider>`。用 `defineStorage()` 创建一个实例，在模块作用域用 `createStrataHooks()` 把 hooks 绑定到它，然后在任何地方使用。

```tsx
// storage.ts
import { defineStorage } from 'strata-storage';
import { createStrataHooks } from 'strata-storage/react';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'localStorage'] });
export const { useStorage, useStorageQuery, useStorageTTL } = createStrataHooks(storage);
```

`createStrataHooks(instance)` 返回三个 hook：

- `useStorage<T>(key, defaultValue?, options?)` → `[value, setValue, loading]`。`setValue(null)` 会删除该键。其他标签页或别处修改该键时会重新渲染。
- `useStorageQuery<T>(condition, options?)` → `{ data, loading, refetch }`.
- `useStorageTTL(key, options?)` → `{ ttl, extendTTL, persist }`，其中 `ttl` 是剩余的毫秒数（或 `null`）。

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

你也可以直接在实例上调用这些操作，它立即可用，不需要 `initialize()`：

```tsx
import { storage } from './storage';

await storage.set('lastSeen', Date.now());
const lastSeen = await storage.get<number>('lastSeen');
```

## 基于 provider 的设置（经典） {#provider-based-setup-classic}

Provider 写法仍然有效。从 `2.5.0` 起，`<StrataProvider>` 接受 `instance` 属性，可以包裹你自己创建的实例；也可以传入 `config` 让它创建一个。之后，组件通过导出的 hooks `useStorage`、`useStorageQuery`、`useStorageTTL` 和 `useStrata` 从 context 中读取实例。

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

按 `config` 创建时，Provider 会初始化实例，并在卸载时关闭它；传入 `instance` 时，绝不会关闭由调用方持有的实例。在 Provider 之外调用 `useStrata()` 会抛出错误；不需要 provider 的代码请改用 `createStrataHooks()`。

## Hook 示例 {#hook-examples}

### useStrata Hook {#usestrata-hook}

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

### useStorage Hook {#usestorage-hook}

`useStorage<T>(key, defaultValue?, options?)` 返回 `[value, setValue, loading]`。`value` 始终是 `T | null`（第一次读取完成之前为 null，即使传入了 `defaultValue`），所以请先判断 `loading`，并在标记中使用默认值作为后备。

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

### 列表和对象（useStorage） {#lists--objects-usestorage}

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

## 进阶写法 {#advanced-patterns}

### 加密存储 {#encrypted-storage}

没有专门用于加密的 hook。请创建开启加密的实例，然后逐次调用传入密码。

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

### 查询 hook {#query-hook}

`useStorageQuery<T>(condition, options?)` 返回 `{ data, loading, refetch }`，并在存储变化时自动重新运行。条件用直接的字段名匹配**解码后的值**（没有 `value.` 前缀；键不属于条件）。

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

### 跨标签页同步 {#cross-tab-sync}

没有单独的同步 hook，因为当键在另一个标签页中变化时，`useStorage` 本来就会重新渲染。网页适配器的跨标签页更新以 `source: 'remote'` 送达，hook 会自动重新读取。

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

## 保存表单 {#form-persistence}

用 `useStorage` 把整个表单值对象存在一个键下，草稿表单就会自动保存。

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

## 在组件之间共享状态 {#sharing-state-across-components}

你不需要单独的 context。任何用 `useStorage` 读取同一个键的组件都会保持同步，因为 Strata 会把变化广播给每个绑定的 hook。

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

## 性能优化 {#performance-optimization}

没有 `useStorageMemo`/`useStorageCallback` hooks，请把 `useStorage` 与 React 自带的 `useMemo`/`useCallback` 结合使用。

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

## 测试 {#testing}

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

## 最佳实践 {#best-practices}

1. **只选一种接入方式**：不需要 provider 的 `createStrataHooks(instance)`（推荐，2.5.0+），**或者**用 `<StrataProvider>` 包裹组件树，不必两者都用。
2. **处理加载状态**：第一次读取完成之前，hooks 返回 `null`，请判断 `loading`，并在使用前检查 null。
3. **错误边界**：把存储操作放在错误边界之内
4. **类型安全**：使用 TypeScript 获得更好的类型推断
5. **清理**：绑定到 Provider 的 hooks 会自动取消订阅；手动调用的 `subscribe()` 请在 `useEffect` 的清理函数中取消

## 另请参阅 {#see-also}

- [React Hooks 示例](../react-hooks.md)
- [Vue 示例](./vue.md)
- [Angular 示例](./angular.md)
- [基本用法](../basic-usage.md)
