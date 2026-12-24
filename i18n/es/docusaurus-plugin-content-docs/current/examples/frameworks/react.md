---
description: "Usa Strata Storage en React: hooks sin provider con createStrataHooks(), el provider clásico, useStorage para listas y objetos y valores cifrados."
---

# Ejemplos con React

Ejemplos de uso de Strata Storage en aplicaciones React.

## Instalación {#installation}

```bash
yarn add strata-storage
```

`react` es una dependencia peer opcional (`>= 19.2.3`); instálala como siempre.

## Uso sin provider (recomendado, 2.5.0+) {#provider-free-usage-recommended-250}

El patrón más simple no necesita `<StrataProvider>`. Crea una instancia con `defineStorage()`, conéctale los hooks con `createStrataHooks()` en el nivel del módulo y úsalos donde quieras.

```tsx
// storage.ts
import { defineStorage } from 'strata-storage';
import { createStrataHooks } from 'strata-storage/react';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'localStorage'] });
export const { useStorage, useStorageQuery, useStorageTTL } = createStrataHooks(storage);
```

`createStrataHooks(instance)` devuelve tres hooks:

- `useStorage<T>(key, defaultValue?, options?)` → `[value, setValue, loading]`. `setValue(null)` quita la clave. Vuelve a renderizar cuando esa clave cambia en otra pestaña o en otro lugar.
- `useStorageQuery<T>(condition, options?)` → `{ data, loading, refetch }`.
- `useStorageTTL(key, options?)` → `{ ttl, extendTTL, persist }`, donde `ttl` son los milisegundos restantes (o `null`).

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

También puedes llamar a las operaciones en la instancia directamente: funciona de inmediato, sin `initialize()`:

```tsx
import { storage } from './storage';

await storage.set('lastSeen', Date.now());
const lastSeen = await storage.get<number>('lastSeen');
```

## Preparación con provider (clásica) {#provider-based-setup-classic}

El estilo con Provider sigue funcionando. Desde `2.5.0`, `<StrataProvider>` acepta una prop `instance` para envolver una instancia que creaste tú; pasa `config` en su lugar para que él la cree. Los componentes leen entonces la instancia del contexto con los hooks exportados `useStorage`, `useStorageQuery`, `useStorageTTL` y `useStrata`.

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

Cuando se crea con `config`, el Provider inicializa la instancia y la cierra al desmontarse; cuando recibe una `instance`, nunca cierra una instancia que es tuya. `useStrata()` lanza un error si se llama fuera de un Provider; para código sin provider, usa `createStrataHooks()`.

## Ejemplos de hooks {#hook-examples}

### Hook useStrata {#usestrata-hook}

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

### Hook useStorage {#usestorage-hook}

`useStorage<T>(key, defaultValue?, options?)` devuelve `[value, setValue, loading]`. `value` siempre es `T | null` (null mientras se resuelve la primera lectura, incluso si pasas un `defaultValue`), así que comprueba `loading` y usa el valor predeterminado en el marcado.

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

### Listas y objetos (useStorage) {#lists--objects-usestorage}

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

## Patrones avanzados {#advanced-patterns}

### Almacenamiento cifrado {#encrypted-storage}

No hay un hook dedicado al cifrado. Crea una instancia con el cifrado activado y pasa la contraseña en cada llamada.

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

### Hook de consulta {#query-hook}

`useStorageQuery<T>(condition, options?)` devuelve `{ data, loading, refetch }` y se vuelve a ejecutar solo cuando cambia el almacenamiento. La condición se compara con el **valor decodificado** usando nombres de campo simples (sin el prefijo `value.`; la clave no forma parte de la condición).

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

### Sincronización entre pestañas {#cross-tab-sync}

No hay un hook de sincronización aparte: `useStorage` ya vuelve a renderizar cuando la clave cambia en otra pestaña. Los cambios de otras pestañas en los adaptadores web llegan como `source: 'remote'` y el hook vuelve a leer solo.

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

## Persistencia de formularios {#form-persistence}

Un formulario con borrador se conserva solo si guardas el objeto completo de valores bajo una sola clave con `useStorage`.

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

## Compartir estado entre componentes {#sharing-state-across-components}

No necesitas un contexto aparte: todos los componentes que leen la misma clave con `useStorage` se mantienen al día, porque Strata difunde los cambios a cada hook conectado.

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

## Optimización del rendimiento {#performance-optimization}

No existen los hooks `useStorageMemo`/`useStorageCallback`: combina `useStorage` con los `useMemo`/`useCallback` propios de React.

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

## Pruebas {#testing}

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

## Buenas prácticas {#best-practices}

1. **Elige un solo estilo de conexión**: `createStrataHooks(instance)` sin provider (recomendado, 2.5.0+) **o** envuelve tu árbol en `<StrataProvider>`; no necesitas ambos.
2. **Trata los estados de carga**: los hooks devuelven `null` hasta que se resuelve la primera lectura; comprueba `loading` y si el valor es null antes de usarlo.
3. **Error Boundaries**: envuelve las operaciones de almacenamiento en error boundaries
4. **Seguridad de tipos**: usa TypeScript para inferir mejor los tipos
5. **Limpieza**: los hooks conectados al Provider cancelan su suscripción solos; limpia tus llamadas manuales a `subscribe()` en la función de limpieza de `useEffect`

## Ver también {#see-also}

- [Ejemplo de hooks de React](../react-hooks.md)
- [Ejemplos de Vue](./vue.md)
- [Ejemplos de Angular](./angular.md)
- [Uso básico](../basic-usage.md)
