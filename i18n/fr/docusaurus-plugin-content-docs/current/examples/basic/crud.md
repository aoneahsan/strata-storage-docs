---
description: "Créer, lire, mettre à jour et supprimer avec Strata Storage : stocker valeurs, objets et tableaux avec des options, les relire, les modifier, les supprimer."
---

# Opérations CRUD de base

Apprenez à créer, lire, mettre à jour et supprimer avec Strata Storage.

## Sommaire {#table-of-contents}

- [Mise en place](#setup)
- [Créer (set)](#create-set)
- [Lire (get)](#read-get)
- [Mettre à jour](#update)
- [Supprimer (remove)](#delete-remove)
- [Lister](#list-operations)
- [Plusieurs éléments](#multiple-items)
- [Traitement des erreurs](#error-handling)

## Mise en place {#setup}

Créez d’abord une instance prête pour le web. Elle s’initialise à la première opération :

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
```

## Créer (set) {#create-set}

### Stocker des valeurs simples {#store-simple-values}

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

### Stocker des objets {#store-objects}

```typescript
await storage.set('user', {
  id: 123,
  name: 'John Doe',
  email: 'john@example.com',
  age: 25
});
```

### Stocker des tableaux {#store-arrays}

```typescript
await storage.set('favoriteColors', ['red', 'blue', 'green']);

await storage.set('users', [
  { id: 1, name: 'John' },
  { id: 2, name: 'Jane' }
]);
```

### Stocker avec des options {#store-with-options}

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

## Lire (get) {#read-get}

### Récupérer des valeurs simples {#retrieve-simple-values}

```typescript
const username = await storage.get('username');
console.log(username); // 'john_doe'

const age = await storage.get('age');
console.log(age); // 25

const isActive = await storage.get('isActive');
console.log(isActive); // true
```

### Récupérer des objets {#retrieve-objects}

```typescript
const user = await storage.get('user');
console.log(user);
// { id: 123, name: 'John Doe', email: 'john@example.com', age: 25 }

// Access properties
console.log(user.name); // 'John Doe'
console.log(user.email); // 'john@example.com'
```

### Récupérer des tableaux {#retrieve-arrays}

```typescript
const colors = await storage.get('favoriteColors');
console.log(colors); // ['red', 'blue', 'green']

const users = await storage.get('users');
console.log(users);
// [{ id: 1, name: 'John' }, { id: 2, name: 'Jane' }]
```

### Lire avec une valeur par défaut {#get-with-default-value}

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

### Lire avec des types sûrs (TypeScript) {#type-safe-retrieval-typescript}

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

### Lire depuis un adaptateur précis {#get-from-specific-adapter}

```typescript
// Get from specific storage
const data = await storage.get('key', { storage: 'indexedDB' });
```

## Mettre à jour {#update}

### Remplacer toute la valeur {#update-entire-value}

```typescript
// Original
await storage.set('user', { id: 1, name: 'John', age: 25 });

// Update (replaces entire object)
await storage.set('user', { id: 1, name: 'John Doe', age: 26 });
```

### Modifier une propriété d’objet {#update-object-property}

```typescript
// Get current value
const user = await storage.get('user');

// Modify
user.age = 27;
user.email = 'newemail@example.com';

// Save back
await storage.set('user', user);
```

### Mettre à jour avec l’opérateur de décomposition {#update-with-spread-operator}

```typescript
const user = await storage.get('user');

// Update specific properties
await storage.set('user', {
  ...user,
  age: 28,
  lastUpdated: new Date()
});
```

### Modifier un tableau {#update-array}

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

### Augmenter ou diminuer {#incrementdecrement}

```typescript
// Increment counter
const count = await storage.get('counter') || 0;
await storage.set('counter', count + 1);

// Decrement
const score = await storage.get('score') || 100;
await storage.set('score', score - 10);
```

## Supprimer (remove) {#delete-remove}

### Supprimer un élément {#remove-single-item}

```typescript
await storage.remove('username');

// Verify deletion
const username = await storage.get('username');
console.log(username); // null
```

### Supprimer plusieurs éléments {#remove-multiple-items}

```typescript
await storage.remove('username');
await storage.remove('age');
await storage.remove('isActive');

// For a list of keys, wait for every removal
await Promise.all(['username', 'age', 'isActive'].map((key) => storage.remove(key)));
```

### Effacer toutes les données {#clear-all-data}

```typescript
// Remove everything
await storage.clear();

// Verify
const keys = await storage.keys();
console.log(keys); // []
```

### Effacer un adaptateur précis {#clear-specific-adapter}

```typescript
// Clear only localStorage
await storage.clear({ storage: 'localStorage' });

// Clear only indexedDB
await storage.clear({ storage: 'indexedDB' });
```

### Supprimer sous condition {#conditional-removal}

```typescript
// Remove items matching condition
const allKeys = await storage.keys();

for (const key of allKeys) {
  if (key.startsWith('temp_')) {
    await storage.remove(key);
  }
}
```

## Lister {#list-operations}

### Obtenir toutes les clés {#get-all-keys}

```typescript
const keys = await storage.keys();
console.log(keys); // ['username', 'user', 'settings', ...]
```

### Obtenir toutes les données {#get-all-data}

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

### Vérifier si une clé existe {#check-if-key-exists}

```typescript
const hasUsername = await storage.has('username');
console.log(hasUsername); // true

const hasUnknown = await storage.has('nonexistent');
console.log(hasUnknown); // false
```

### Obtenir la taille du stockage {#get-storage-size}

```typescript
const size = await storage.size();
console.log(`Storage contains ${size.count} items`);
console.log(`Storage uses approximately ${size.total} bytes`);
```

## Plusieurs éléments {#multiple-items}

Ces appels sont indépendants. Si l’un échoue, des écritures précédentes peuvent déjà avoir réussi.

### Écrire plusieurs éléments {#set-multiple-items}

```typescript
await Promise.all([
  storage.set('username', 'john_doe'),
  storage.set('email', 'john@example.com'),
  storage.set('age', 25)
]);
```

### Lire plusieurs éléments {#get-multiple-items}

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

### Supprimer plusieurs éléments {#remove-multiple-items-1}

```typescript
await Promise.all(['username', 'email', 'age'].map((key) => storage.remove(key)));
```

### Options par élément {#per-item-options}

```typescript
await storage.set('user1', data1, { storage: 'indexedDB' });
await storage.set('user2', data2, { encrypt: true, encryptionPassword: password });
await storage.set('user3', data3, { ttl: 3600000 });
```

## Traitement des erreurs {#error-handling}

### Le modèle try-catch {#try-catch-pattern}

```typescript
try {
  await storage.set('key', 'value');
} catch (error) {
  console.error('Failed to set value:', error);
}
```

### Traiter des erreurs précises {#handle-specific-errors}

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

### Opérations sûres {#safe-operations}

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

## Exemple complet {#complete-example}

Voici un exemple complet avec toutes les opérations CRUD :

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

## Étapes suivantes {#next-steps}

- Découvrez les [fonctionnalités avancées](../../guides/features/encryption.md)
- Voir des [exemples concrets](../README.md)
- Parcourez les [adaptateurs de stockage](../../api/adapters/README.md)
