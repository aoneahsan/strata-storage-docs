---
description: "Strata Storage в React: хуки без провайдера через createStrataHooks(), классический провайдер, useStorage для списков и объектов и зашифрованные значения."
---

# Примеры для React

Примеры Strata Storage в приложениях на React.

## Установка {#installation}

```bash
yarn add strata-storage
```

`react` — необязательная peer-зависимость (`>= 19.2.3`); установите его как обычно.

## Использование без провайдера (рекомендуется, 2.5.0+) {#provider-free-usage-recommended-250}

В самом простом варианте `<StrataProvider>` не нужен. Создайте один экземпляр через `defineStorage()`, привяжите к нему хуки через `createStrataHooks()` на уровне модуля и используйте их где угодно.

```tsx
// storage.ts
import { defineStorage } from 'strata-storage';
import { createStrataHooks } from 'strata-storage/react';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'localStorage'] });
export const { useStorage, useStorageQuery, useStorageTTL } = createStrataHooks(storage);
```

`createStrataHooks(instance)` возвращает три хука:

- `useStorage<T>(key, defaultValue?, options?)` → `[value, setValue, loading]`. `setValue(null)` удаляет ключ. Компонент перерисовывается, когда этот ключ меняется в другой вкладке или где-то ещё.
- `useStorageQuery<T>(condition, options?)` → `{ data, loading, refetch }`.
- `useStorageTTL(key, options?)` → `{ ttl, extendTTL, persist }`, где `ttl` — оставшиеся миллисекунды (или `null`).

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

Операции можно вызывать и на самом экземпляре: он работает сразу, без `initialize()`:

```tsx
import { storage } from './storage';

await storage.set('lastSeen', Date.now());
const lastSeen = await storage.get<number>('lastSeen');
```

## Подключение через провайдер (классическое) {#provider-based-setup-classic}

Вариант с Provider по-прежнему работает. Начиная с `2.5.0` `<StrataProvider>` принимает проп `instance` и может обернуть экземпляр, который вы создали сами; передайте `config`, чтобы он создал его сам. Компоненты затем берут экземпляр из контекста через экспортируемые хуки `useStorage`, `useStorageQuery`, `useStorageTTL` и `useStrata`.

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

Если Provider создан из `config`, он инициализирует экземпляр и закрывает его при размонтировании; чужой экземпляр, переданный через `instance`, он никогда не закрывает. `useStrata()` вне Provider выбрасывает ошибку; для кода без провайдера используйте `createStrataHooks()`.

## Примеры хуков {#hook-examples}

### Хук useStrata {#usestrata-hook}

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

### Хук useStorage {#usestorage-hook}

`useStorage<T>(key, defaultValue?, options?)` возвращает `[value, setValue, loading]`. `value` всегда имеет тип `T | null` (null, пока идёт первое чтение, даже если передан `defaultValue`), поэтому проверяйте `loading` и подставляйте значение по умолчанию в разметке.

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

### Списки и объекты (useStorage) {#lists--objects-usestorage}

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

## Более сложные приёмы {#advanced-patterns}

### Хранилище с шифрованием {#encrypted-storage}

Отдельного хука для шифрования нет. Создайте экземпляр с включённым шифрованием и передавайте пароль в каждом вызове.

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

### Хук запроса {#query-hook}

`useStorageQuery<T>(condition, options?)` возвращает `{ data, loading, refetch }` и сам выполняется заново, когда хранилище меняется. Условие сопоставляется с **декодированным значением** по простым именам полей (без префикса `value.`; ключ в условие не входит).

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

### Синхронизация вкладок {#cross-tab-sync}

Отдельного хука синхронизации нет: `useStorage` и так перерисовывает компонент, когда ключ меняется в другой вкладке. Для веб-адаптеров такие изменения приходят с `source: 'remote'`, и хук сам перечитывает значение.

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

## Сохранение формы {#form-persistence}

Черновик формы сохраняется сам, если хранить весь объект значений под одним ключом через `useStorage`.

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

## Общее состояние между компонентами {#sharing-state-across-components}

Отдельный контекст не нужен: любые компоненты, которые читают один ключ через `useStorage`, остаются согласованными, потому что Strata рассылает изменения всем привязанным хукам.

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

## Оптимизация производительности {#performance-optimization}

Хуков `useStorageMemo`/`useStorageCallback` нет: сочетайте `useStorage` со встроенными в React `useMemo`/`useCallback`.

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

## Тестирование {#testing}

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

## Рекомендации {#best-practices}

1. **Выберите один способ подключения**: `createStrataHooks(instance)` без провайдера (рекомендуется, 2.5.0+) **или** обёртка дерева в `<StrataProvider>`; оба сразу не нужны.
2. **Обрабатывайте загрузку**: до конца первого чтения хуки возвращают `null`; проверяйте `loading` и null, прежде чем использовать значение.
3. **Границы ошибок**: оборачивайте операции с хранилищем в error boundary
4. **Типы**: используйте TypeScript, чтобы типы выводились точнее
5. **Очистка**: хуки, привязанные к провайдеру, отписываются сами; ручные вызовы `subscribe()` снимайте в функции очистки `useEffect`

## См. также {#see-also}

- [Пример хуков React](../react-hooks.md)
- [Примеры для Vue](./vue.md)
- [Примеры для Angular](./angular.md)
- [Простое использование](../basic-usage.md)
