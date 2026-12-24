---
description: "استخدام Strata Storage في React: خطافات بلا Provider من createStrataHooks()‎، والـ Provider التقليدي، وuseStorage للقوائم والكائنات، وقيم مشفّرة."
---

# أمثلة إطار React

أمثلة على استخدام Strata Storage مع تطبيقات React.

## التثبيت {#installation}

```bash
yarn add strata-storage
```

`react` اعتمادية نظيرة اختيارية (`>= 19.2.3`)؛ تُثبَّت بالطريقة المعتادة.

## الاستخدام بلا Provider (موصى به، 2.5.0+) {#provider-free-usage-recommended-250}

لا يحتاج أبسط نمط إلى `<StrataProvider>`. يُنشأ مثيل واحد بـ `defineStorage()` وتُربط به الخطافات عبر `createStrataHooks()` على مستوى الوحدة، ثم تُستخدم في أي مكان.

```tsx
// storage.ts
import { defineStorage } from 'strata-storage';
import { createStrataHooks } from 'strata-storage/react';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'localStorage'] });
export const { useStorage, useStorageQuery, useStorageTTL } = createStrataHooks(storage);
```

تعيد `createStrataHooks(instance)` ثلاثة خطافات:

- `useStorage<T>(key, defaultValue?, options?)` → `[value, setValue, loading]`. تزيل `setValue(null)` المفتاح. ويُعاد التصيير عند تغيّر ذلك المفتاح من علامة تبويب أخرى أو من أي مكان آخر.
- `useStorageQuery<T>(condition, options?)` → `{ data, loading, refetch }`.
- `useStorageTTL(key, options?)` → `{ ttl, extendTTL, persist }` حيث `ttl` هي المللي ثانية المتبقية (أو `null`).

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

يمكن أيضًا استدعاء العمليات على المثيل مباشرة؛ فهو يعمل فورًا بلا حاجة إلى `initialize()`:

```tsx
import { storage } from './storage';

await storage.set('lastSeen', Date.now());
const lastSeen = await storage.get<number>('lastSeen');
```

## إعداد قائم على Provider (تقليدي) {#provider-based-setup-classic}

لا يزال أسلوب Provider يعمل. ومنذ `2.5.0` يقبل `<StrataProvider>` الخاصية `instance` ليغلّف مثيلًا منشأ مسبقًا؛ أو يُمرر `config` ليبني المثيل بنفسه. ثم تقرأ المكونات المثيل من السياق عبر الخطافات المصدَّرة `useStorage` و`useStorageQuery` و`useStorageTTL` و`useStrata`.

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

عند إنشائه من `config`، يهيئ Provider المثيل ويغلقه عند إزالة المكوّن؛ وعند تمرير `instance`، لا يغلق أبدًا مثيلًا يملكه المستدعي. ترمي `useStrata()` خطأ إذا استُدعيت خارج Provider؛ وللشيفرة بلا Provider تُستخدم `createStrataHooks()` بدلًا منها.

## أمثلة الخطافات {#hook-examples}

### خطاف useStrata {#usestrata-hook}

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

### خطاف useStorage {#usestorage-hook}

تعيد `useStorage<T>(key, defaultValue?, options?)` ‏`[value, setValue, loading]`. و`value` هي دائمًا `T | null` (تكون null حتى تنتهي القراءة الأولى، ولو مُررت `defaultValue`)، فينبغي فحص `loading` واستخدام القيمة الافتراضية في شيفرة العرض.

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

### القوائم والكائنات (useStorage) {#lists--objects-usestorage}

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

## أنماط متقدمة {#advanced-patterns}

### تخزين مشفّر {#encrypted-storage}

لا يوجد خطاف مخصص للتشفير. يُنشأ مثيل مع تفعيل التشفير، ثم تُمرر كلمة المرور لكل استدعاء.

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

### خطاف الاستعلام {#query-hook}

تعيد `useStorageQuery<T>(condition, options?)` ‏`{ data, loading, refetch }` وتعمل من جديد تلقائيًا عند تغيّر التخزين. يطابق الشرط **القيمة بعد فك ترميزها** بأسماء الحقول المجردة (بلا بادئة `value.`؛ والمفتاح ليس جزءًا من الشرط).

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

### المزامنة بين علامات التبويب {#cross-tab-sync}

لا يوجد خطاف منفصل للمزامنة؛ فـ `useStorage` يعيد التصيير أصلًا عند تغيّر المفتاح في علامة تبويب أخرى. وتصل التحديثات بين علامات التبويب لمحوّلات الويب بصيغة `source: 'remote'` ويعيد الخطاف القراءة تلقائيًا.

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

## حفظ النماذج {#form-persistence}

يُحفظ نموذج المسودة تلقائيًا بتخزين كائن القيم كله تحت مفتاح واحد عبر `useStorage`.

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

## مشاركة الحالة بين المكونات {#sharing-state-across-components}

لا حاجة إلى سياق منفصل؛ فكل المكونات التي تقرأ المفتاح نفسه بـ `useStorage` تبقى متزامنة، لأن Strata يبث التغييرات إلى كل خطاف مرتبط.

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

## تحسين الأداء {#performance-optimization}

لا يوجد خطافان باسم `useStorageMemo`/`useStorageCallback`؛ يُجمع `useStorage` مع `useMemo`/`useCallback` المدمجين في React.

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

## الاختبار {#testing}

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

## أفضل الممارسات {#best-practices}

1. **اختيار أسلوب ربط واحد**: ‏`createStrataHooks(instance)` بلا Provider (موصى به، 2.5.0+) **أو** تغليف الشجرة بـ `<StrataProvider>`؛ لا حاجة إلى الاثنين.
2. **معالجة حالات التحميل**: تعيد الخطافات `null` حتى تنتهي القراءة الأولى؛ فينبغي فحص `loading` والتحقق من null قبل الاستخدام.
3. **حدود الأخطاء**: تغليف عمليات التخزين بمكونات error boundary
4. **أمان الأنواع**: استخدام TypeScript لاستنتاج أفضل للأنواع
5. **التنظيف**: تلغي الخطافات المرتبطة بـ Provider اشتراكها تلقائيًا؛ وأي استدعاء `subscribe()` يدوي يُنظَّف في دالة تنظيف `useEffect`

## انظر أيضًا {#see-also}

- [مثال خطافات React](../react-hooks.md)
- [أمثلة Vue](./vue.md)
- [أمثلة Angular](./angular.md)
- [الاستخدام الأساسي](../basic-usage.md)
