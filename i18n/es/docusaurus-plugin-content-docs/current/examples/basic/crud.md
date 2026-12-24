---
description: "Crear, leer, actualizar y borrar con Strata Storage: guarda valores simples, objetos y arreglos con opciones, vuelve a leerlos, actualízalos y quítalos."
---

# Operaciones CRUD básicas

Aprende a crear, leer, actualizar y borrar con Strata Storage.

## Contenido {#table-of-contents}

- [Preparación](#setup)
- [Crear (set)](#create-set)
- [Leer (get)](#read-get)
- [Actualizar](#update)
- [Borrar (remove)](#delete-remove)
- [Operaciones de lista](#list-operations)
- [Varios elementos](#multiple-items)
- [Manejo de errores](#error-handling)

## Preparación {#setup}

Primero, crea una instancia lista para la web. Se inicializa en la primera operación:

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
```

## Crear (set) {#create-set}

### Guardar valores simples {#store-simple-values}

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

### Guardar objetos {#store-objects}

```typescript
await storage.set('user', {
  id: 123,
  name: 'John Doe',
  email: 'john@example.com',
  age: 25
});
```

### Guardar arreglos {#store-arrays}

```typescript
await storage.set('favoriteColors', ['red', 'blue', 'green']);

await storage.set('users', [
  { id: 1, name: 'John' },
  { id: 2, name: 'Jane' }
]);
```

### Guardar con opciones {#store-with-options}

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

## Leer (get) {#read-get}

### Leer valores simples {#retrieve-simple-values}

```typescript
const username = await storage.get('username');
console.log(username); // 'john_doe'

const age = await storage.get('age');
console.log(age); // 25

const isActive = await storage.get('isActive');
console.log(isActive); // true
```

### Leer objetos {#retrieve-objects}

```typescript
const user = await storage.get('user');
console.log(user);
// { id: 123, name: 'John Doe', email: 'john@example.com', age: 25 }

// Access properties
console.log(user.name); // 'John Doe'
console.log(user.email); // 'john@example.com'
```

### Leer arreglos {#retrieve-arrays}

```typescript
const colors = await storage.get('favoriteColors');
console.log(colors); // ['red', 'blue', 'green']

const users = await storage.get('users');
console.log(users);
// [{ id: 1, name: 'John' }, { id: 2, name: 'Jane' }]
```

### Leer con un valor predeterminado {#get-with-default-value}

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

### Lectura con tipos seguros (TypeScript) {#type-safe-retrieval-typescript}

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

### Leer de un adaptador concreto {#get-from-specific-adapter}

```typescript
// Get from specific storage
const data = await storage.get('key', { storage: 'indexedDB' });
```

## Actualizar {#update}

### Actualizar el valor completo {#update-entire-value}

```typescript
// Original
await storage.set('user', { id: 1, name: 'John', age: 25 });

// Update (replaces entire object)
await storage.set('user', { id: 1, name: 'John Doe', age: 26 });
```

### Actualizar una propiedad de un objeto {#update-object-property}

```typescript
// Get current value
const user = await storage.get('user');

// Modify
user.age = 27;
user.email = 'newemail@example.com';

// Save back
await storage.set('user', user);
```

### Actualizar con el operador de propagación {#update-with-spread-operator}

```typescript
const user = await storage.get('user');

// Update specific properties
await storage.set('user', {
  ...user,
  age: 28,
  lastUpdated: new Date()
});
```

### Actualizar un arreglo {#update-array}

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

### Sumar y restar {#incrementdecrement}

```typescript
// Increment counter
const count = await storage.get('counter') || 0;
await storage.set('counter', count + 1);

// Decrement
const score = await storage.get('score') || 100;
await storage.set('score', score - 10);
```

## Borrar (remove) {#delete-remove}

### Quitar un elemento {#remove-single-item}

```typescript
await storage.remove('username');

// Verify deletion
const username = await storage.get('username');
console.log(username); // null
```

### Quitar varios elementos {#remove-multiple-items}

```typescript
await storage.remove('username');
await storage.remove('age');
await storage.remove('isActive');

// For a list of keys, wait for every removal
await Promise.all(['username', 'age', 'isActive'].map((key) => storage.remove(key)));
```

### Borrar todos los datos {#clear-all-data}

```typescript
// Remove everything
await storage.clear();

// Verify
const keys = await storage.keys();
console.log(keys); // []
```

### Borrar un adaptador concreto {#clear-specific-adapter}

```typescript
// Clear only localStorage
await storage.clear({ storage: 'localStorage' });

// Clear only indexedDB
await storage.clear({ storage: 'indexedDB' });
```

### Quitar según una condición {#conditional-removal}

```typescript
// Remove items matching condition
const allKeys = await storage.keys();

for (const key of allKeys) {
  if (key.startsWith('temp_')) {
    await storage.remove(key);
  }
}
```

## Operaciones de lista {#list-operations}

### Obtener todas las claves {#get-all-keys}

```typescript
const keys = await storage.keys();
console.log(keys); // ['username', 'user', 'settings', ...]
```

### Obtener todos los datos {#get-all-data}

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

### Comprobar si una clave existe {#check-if-key-exists}

```typescript
const hasUsername = await storage.has('username');
console.log(hasUsername); // true

const hasUnknown = await storage.has('nonexistent');
console.log(hasUnknown); // false
```

### Obtener el tamaño del almacenamiento {#get-storage-size}

```typescript
const size = await storage.size();
console.log(`Storage contains ${size.count} items`);
console.log(`Storage uses approximately ${size.total} bytes`);
```

## Varios elementos {#multiple-items}

Estas llamadas se ejecutan de forma independiente. Si una falla, es posible que las escrituras anteriores ya se hayan hecho.

### Guardar varios elementos {#set-multiple-items}

```typescript
await Promise.all([
  storage.set('username', 'john_doe'),
  storage.set('email', 'john@example.com'),
  storage.set('age', 25)
]);
```

### Leer varios elementos {#get-multiple-items}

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

### Quitar varios elementos {#remove-multiple-items-1}

```typescript
await Promise.all(['username', 'email', 'age'].map((key) => storage.remove(key)));
```

### Opciones por elemento {#per-item-options}

```typescript
await storage.set('user1', data1, { storage: 'indexedDB' });
await storage.set('user2', data2, { encrypt: true, encryptionPassword: password });
await storage.set('user3', data3, { ttl: 3600000 });
```

## Manejo de errores {#error-handling}

### Patrón try-catch {#try-catch-pattern}

```typescript
try {
  await storage.set('key', 'value');
} catch (error) {
  console.error('Failed to set value:', error);
}
```

### Tratar errores específicos {#handle-specific-errors}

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

### Operaciones seguras {#safe-operations}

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

## Ejemplo completo {#complete-example}

Este es un ejemplo completo con todas las operaciones CRUD:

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

## Siguientes pasos {#next-steps}

- Aprende sobre las [funciones avanzadas](../../guides/features/encryption.md)
- Mira los [ejemplos de casos reales](../README.md)
- Explora los [adaptadores de almacenamiento](../../api/adapters/README.md)
