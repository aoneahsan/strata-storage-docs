---
description: "Создание, чтение, обновление и удаление в Strata Storage: простые значения, объекты и массивы с опциями, чтение обратно, обновление на месте и удаление."
---

# Основные операции CRUD

Как создавать, читать, обновлять и удалять данные со Strata Storage.

## Содержание {#table-of-contents}

- [Подготовка](#setup)
- [Создание (Set)](#create-set)
- [Чтение (Get)](#read-get)
- [Обновление](#update)
- [Удаление (Remove)](#delete-remove)
- [Операции со списком](#list-operations)
- [Несколько элементов](#multiple-items)
- [Обработка ошибок](#error-handling)

## Подключение {#setup}

Сначала создайте экземпляр для веба. Он инициализируется при первой операции:

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
```

## Создание (Set) {#create-set}

### Простые значения {#store-simple-values}

```typescript
// String
await storage.set('username', 'john_doe');

// Number
await storage.set('age', 25);

// Boolean
await storage.set('isActive', true);

// Null
await storage.set('optionalValue', null);
```

### Объекты {#store-objects}

```typescript
await storage.set('user', {
  id: 123,
  name: 'John Doe',
  email: 'john@example.com',
  age: 25
});
```

### Массивы {#store-arrays}

```typescript
await storage.set('favoriteColors', ['red', 'blue', 'green']);

await storage.set('users', [
  { id: 1, name: 'John' },
  { id: 2, name: 'Jane' }
]);
```

### Сохранение с опциями {#store-with-options}

```typescript
// Specify storage adapter
await storage.set('largeData', bigObject, {
  storage: 'indexedDB'
});

// With TTL (expires in 1 hour)
await storage.set('sessionData', data, {
  ttl: 60 * 60 * 1000
});

// Enable encryption on a separate instance before asking it to encrypt.
const encryptedStorage = defineStorage({ encryption: { enabled: true } });
await encryptedStorage.set('sensitiveData', secret, {
  encryptionPassword: password
});

// Compression also needs instance configuration.
const compressedStorage = defineStorage({ compression: { enabled: true } });
await compressedStorage.set('hugeData', massiveObject);

// With tags for querying
await storage.set('document', content, {
  tags: ['work', 'important', '2024']
});
```

## Чтение (Get) {#read-get}

### Чтение простых значений {#retrieve-simple-values}

```typescript
const username = await storage.get('username');
console.log(username); // 'john_doe'

const age = await storage.get('age');
console.log(age); // 25

const isActive = await storage.get('isActive');
console.log(isActive); // true
```

### Чтение объектов {#retrieve-objects}

```typescript
const user = await storage.get('user');
console.log(user);
// { id: 123, name: 'John Doe', email: 'john@example.com', age: 25 }

// Access properties
console.log(user.name); // 'John Doe'
console.log(user.email); // 'john@example.com'
```

### Чтение массивов {#retrieve-arrays}

```typescript
const colors = await storage.get('favoriteColors');
console.log(colors); // ['red', 'blue', 'green']

const users = await storage.get('users');
console.log(users);
// [{ id: 1, name: 'John' }, { id: 2, name: 'Jane' }]
```

### Чтение со значением по умолчанию {#get-with-default-value}

```typescript
// If key doesn't exist, returns null
const theme = await storage.get('theme');
console.log(theme); // null

// Use || for default value
const themeWithDefault = await storage.get('theme') || 'light';
console.log(themeWithDefault); // 'light'

// Use ?? for null coalescing
const language = await storage.get('language') ?? 'en';
console.log(language); // 'en'
```

### Чтение с проверкой типов (TypeScript) {#type-safe-retrieval-typescript}

```typescript
interface User {
  id: number;
  name: string;
  email: string;
}

const user = await storage.get<User>('user');

if (user) {
  // TypeScript knows user is User
  console.log(user.name); // Type-safe
}
```

### Чтение из конкретного адаптера {#get-from-specific-adapter}

```typescript
// Get from specific storage
const data = await storage.get('key', { storage: 'indexedDB' });
```

## Обновление {#update}

### Замена всего значения {#update-entire-value}

```typescript
// Original
await storage.set('user', { id: 1, name: 'John', age: 25 });

// Update (replaces entire object)
await storage.set('user', { id: 1, name: 'John Doe', age: 26 });
```

### Изменение свойства объекта {#update-object-property}

```typescript
// Get current value
const user = await storage.get('user');

// Modify
user.age = 27;
user.email = 'newemail@example.com';

// Save back
await storage.set('user', user);
```

### Обновление через оператор spread {#update-with-spread-operator}

```typescript
const user = await storage.get('user');

// Update specific properties
await storage.set('user', {
  ...user,
  age: 28,
  lastUpdated: new Date()
});
```

### Изменение массива {#update-array}

```typescript
// Add item to array
const colors = await storage.get('favoriteColors') || [];
colors.push('yellow');
await storage.set('favoriteColors', colors);

// Remove item from array
const users = await storage.get('users') || [];
const filteredUsers = users.filter(u => u.id !== 2);
await storage.set('users', filteredUsers);

// Update array item
const items = await storage.get('items') || [];
const updatedItems = items.map(item =>
  item.id === 3 ? { ...item, status: 'completed' } : item
);
await storage.set('items', updatedItems);
```

### Увеличение и уменьшение {#incrementdecrement}

```typescript
// Increment counter
const count = await storage.get('counter') || 0;
await storage.set('counter', count + 1);

// Decrement
const score = await storage.get('score') || 100;
await storage.set('score', score - 10);
```

## Удаление (Remove) {#delete-remove}

### Удаление одного элемента {#remove-single-item}

```typescript
await storage.remove('username');

// Verify deletion
const username = await storage.get('username');
console.log(username); // null
```

### Удаление нескольких элементов {#remove-multiple-items}

```typescript
await storage.remove('username');
await storage.remove('age');
await storage.remove('isActive');

// For a list of keys, wait for every removal
await Promise.all(['username', 'age', 'isActive'].map((key) => storage.remove(key)));
```

### Очистка всех данных {#clear-all-data}

```typescript
// Remove everything
await storage.clear();

// Verify
const keys = await storage.keys();
console.log(keys); // []
```

### Очистка конкретного адаптера {#clear-specific-adapter}

```typescript
// Clear only localStorage
await storage.clear({ storage: 'localStorage' });

// Clear only indexedDB
await storage.clear({ storage: 'indexedDB' });
```

### Удаление по условию {#conditional-removal}

```typescript
// Remove items matching condition
const allKeys = await storage.keys();

for (const key of allKeys) {
  if (key.startsWith('temp_')) {
    await storage.remove(key);
  }
}
```

## Операции со списком {#list-operations}

### Все ключи {#get-all-keys}

```typescript
const keys = await storage.keys();
console.log(keys); // ['username', 'user', 'settings', ...]
```

### Все данные {#get-all-data}

```typescript
const keys = await storage.keys();
const allData = Object.fromEntries(await Promise.all(
  keys.map(async (key) => [key, await storage.get(key)])
));
console.log(allData);
// {
//   username: 'john_doe',
//   user: { id: 123, name: 'John' },
//   settings: { theme: 'dark' }
// }
```

### Проверка наличия ключа {#check-if-key-exists}

```typescript
const hasUsername = await storage.has('username');
console.log(hasUsername); // true

const hasUnknown = await storage.has('nonexistent');
console.log(hasUnknown); // false
```

### Размер хранилища {#get-storage-size}

```typescript
const size = await storage.size();
console.log(`Storage contains ${size.count} items`);
console.log(`Storage uses approximately ${size.total} bytes`);
```

## Несколько элементов {#multiple-items}

Эти вызовы независимы. Если один не удался, более ранние записи уже могли пройти.

### Запись нескольких элементов {#set-multiple-items}

```typescript
await Promise.all([
  storage.set('username', 'john_doe'),
  storage.set('email', 'john@example.com'),
  storage.set('age', 25)
]);
```

### Чтение нескольких элементов {#get-multiple-items}

```typescript
const keys = ['username', 'email', 'age'];
const values = Object.fromEntries(await Promise.all(
  keys.map(async (key) => [key, await storage.get(key)])
));
console.log(values);
// {
//   username: 'john_doe',
//   email: 'john@example.com',
//   age: 25
// }
```

### Удаление нескольких элементов {#remove-multiple-items-1}

```typescript
await Promise.all(['username', 'email', 'age'].map((key) => storage.remove(key)));
```

### Опции для каждого элемента {#per-item-options}

```typescript
await storage.set('user1', data1, { storage: 'indexedDB' });
await storage.set('user2', data2, { encrypt: true, encryptionPassword: password });
await storage.set('user3', data3, { ttl: 3600000 });
```

## Обработка ошибок {#error-handling}

### Приём try-catch {#try-catch-pattern}

```typescript
try {
  await storage.set('key', 'value');
} catch (error) {
  console.error('Failed to set value:', error);
}
```

### Обработка конкретных ошибок {#handle-specific-errors}

```typescript
import {
  StorageError,
  QuotaExceededError,
  StorageNotAvailableError
} from 'strata-storage';

try {
  await storage.set('largeData', hugeObject);
} catch (error) {
  if (error instanceof QuotaExceededError) {
    console.error('Storage quota exceeded');
    // Clear old data or use different adapter
    await storage.clear();
  } else if (error instanceof StorageNotAvailableError) {
    console.error('Storage not available');
    // Use fallback
    await storage.set('largeData', hugeObject, { storage: 'memory' });
  } else if (error instanceof StorageError) {
    console.error('Storage error:', error.message);
  }
}
```

### Безопасные операции {#safe-operations}

```typescript
// Safely get with default
async function safeGet(key: string, defaultValue: any) {
  try {
    const value = await storage.get(key);
    return value ?? defaultValue;
  } catch (error) {
    console.error(`Failed to get ${key}:`, error);
    return defaultValue;
  }
}

// Safely set
async function safeSet(key: string, value: any) {
  try {
    await storage.set(key, value);
    return true;
  } catch (error) {
    console.error(`Failed to set ${key}:`, error);
    return false;
  }
}

// Usage
const theme = await safeGet('theme', 'light');
const success = await safeSet('theme', 'dark');
```

## Полный пример {#complete-example}

Полный пример, в котором есть все операции CRUD:

```typescript
import { defineStorage } from 'strata-storage';

async function crudExample() {
  // Setup
  const storage = defineStorage();

  // CREATE
  await storage.set('user', {
    id: 1,
    name: 'John Doe',
    email: 'john@example.com',
    preferences: {
      theme: 'dark',
      language: 'en'
    }
  });

  console.log('User created');

  // READ
  const user = await storage.get('user');
  console.log('User data:', user);

  // UPDATE
  const updatedUser = {
    ...user,
    name: 'John Smith',
    preferences: {
      ...user.preferences,
      theme: 'light'
    }
  };
  await storage.set('user', updatedUser);
  console.log('User updated');

  // READ AGAIN
  const currentUser = await storage.get('user');
  console.log('Updated user:', currentUser);

  // LIST
  const allKeys = await storage.keys();
  console.log('All keys:', allKeys);

  const allData = Object.fromEntries(await Promise.all(
    allKeys.map(async (key) => [key, await storage.get(key)])
  ));
  console.log('All data:', allData);

  // DELETE
  await storage.remove('user');
  console.log('User deleted');

  // VERIFY
  const deletedUser = await storage.get('user');
  console.log('User after deletion:', deletedUser); // null
}

// Run the example
crudExample();
```

## Что дальше {#next-steps}

- Узнайте о [дополнительных возможностях](../../guides/features/encryption.md)
- Посмотрите [примеры из практики](../README.md)
- Посмотрите [адаптеры хранилищ](../../api/adapters/README.md)
