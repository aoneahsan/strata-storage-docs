---
description: "L’adaptateur localStorage de Strata Storage : stockage persistant sous le préfixe strata:, zones partagées, événements entre onglets et options de réglage."
---

# Adaptateur LocalStorage

Stockage persistant du navigateur avec l’API localStorage.

## Vue d’ensemble {#overview}

L’adaptateur LocalStorage offre un stockage simple, synchrone et persistant dans les navigateurs web. Les données survivent aux sessions du navigateur et aux rechargements de page.

### Capacités {#capabilities}

| Fonctionnalité | Prise en charge |
|---------|----------|
| Persistance | ✅ Oui |
| Synchrone | ✅ Oui |
| Observable | ✅ Oui (même origine) |
| Recherche | ✅ Oui |
| Itérable | ✅ Oui |
| Capacité | Variable selon le navigateur et l’espace disponible sur l’appareil |
| Performance | 🚀 Rapide |
| Prise en charge du TTL | ✅ Oui (manuel) |
| Opérations par lot | ✅ Oui |
| Transactions | ❌ Non |

## Zones de stockage partagées {#shared-storage-areas}

`localStorage` est partagé avec tous les autres scripts de l’origine. Depuis 3.0.0, cet adaptateur préfixe les clés avec `strata:` par défaut. N’utilisez `keyPrefix: false` que si un autre script doit lire la clé physique exacte ; les anciennes clés sans préfixe peuvent migrer à la lecture.

**Depuis 2.9.0, l’adaptateur reconnaît ses propres données à leur forme** : une clé n’est considérée comme sienne que si la valeur stockée se désérialise en une enveloppe `StorageValue`. Tout le reste est ignoré.

En pratique :

- `keys()` ne renvoie que les clés écrites par cette bibliothèque. Une clé placée dans `localStorage` par autre chose lui est invisible, **et c’est voulu**.
- Le balayage du TTL et `clear()` ne lisent, ne suppriment et ne journalisent jamais les données d’une autre application.
- Une valeur qui n’est pas la nôtre **n’est pas une erreur** : elle montre que la clé appartient à quelqu’un d’autre. Elle est ignorée et signalée au niveau `debug`. `logger.error` est réservé à une clé qui porte notre propre enveloppe et échoue quand même, et à une vraie panne d’accès au stockage, comme une origine bloquée.

```typescript
import { setLogLevel } from 'strata-storage';
setLogLevel('debug');   // names every skipped key and why
```

:::note Avant 2.9.0
Un préfixe vide faisait revendiquer à l’adaptateur toutes les clés de l’origine. Il journalisait `Failed to get key <foreign-key> from localStorage: SyntaxError…` à chaque balayage du TTL, renvoyait des clés étrangères dans `keys()` et pouvait supprimer une clé étrangère dont le JSON contenait par hasard un `expires` dépassé. Définir un préfixe ou un espace de noms reste une bonne pratique pour garder des clés propres ; ce n’est plus ce qui tient la bibliothèque à l’écart des clés des autres.
:::

## Utilisation {#usage}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();

// Explicitly use localStorage
await storage.set('preference', value, { storage: 'localStorage' });
```

## Configuration {#configuration}

```typescript
const storage = defineStorage({
  adapters: {
    localStorage: {
      prefix: 'myapp_'
    }
  }
});
```

### Options de configuration {#configuration-options}

- `prefix` (string) : le préfixe des clés physiques de cet adaptateur. Le `keyPrefix` de l’instance vaut `strata:` par défaut et peut être mis à `false` pour un lecteur externe connu ; un préfixe d’adaptateur le remplace. L’adaptateur reconnaît toujours ses propres valeurs à la forme de leur enveloppe.

## Fonctionnalités {#features}

### Synchronisation entre onglets {#cross-tab-synchronization}

```typescript
// Changes are synchronized across tabs
storage.subscribe((change) => {
  if (change.source === 'remote') {
    console.log(`Tab updated ${change.key}`);
  }
}, { storage: 'localStorage' });
```

### Persistance par domaine {#domain-persistence}

```typescript
// Data persists for the domain
await storage.set('userData', user, { storage: 'localStorage' });
// Available after browser restart
```

### Opérations synchrones {#synchronous-operations}

```typescript
// LocalStorage operations are synchronous under the hood
// But Strata wraps them in promises for consistency
const value = await storage.get('key', { storage: 'localStorage' });
```

## Cas d’usage {#use-cases}

### 1. Préférences de l’utilisateur {#1-user-preferences}

```typescript
class PreferenceManager {
  async saveTheme(theme: 'light' | 'dark') {
    await storage.set('theme', theme, { 
      storage: 'localStorage' 
    });
  }
  
  async getTheme() {
    return await storage.get<'light' | 'dark'>('theme', { 
      storage: 'localStorage' 
    }) || 'light';
  }
  
  async saveLanguage(lang: string) {
    await storage.set('language', lang, { 
      storage: 'localStorage' 
    });
  }
}
```

### 2. Enregistrer le brouillon d’un formulaire {#2-form-draft-saving}

```typescript
// Auto-save form drafts
function setupFormAutosave(formId: string) {
  const form = document.getElementById(formId);
  
  form?.addEventListener('input', async (e) => {
    const formData = new FormData(form as HTMLFormElement);
    const data = Object.fromEntries(formData);
    
    await storage.set(`draft:${formId}`, data, {
      storage: 'localStorage',
      ttl: 604800000 // 7 days
    });
  });
  
  // Restore draft on load
  const draft = await storage.get(`draft:${formId}`, {
    storage: 'localStorage'
  });
  
  if (draft) {
    // Restore form fields
  }
}
```

### 3. Panier d’achat {#3-shopping-cart}

```typescript
class CartManager {
  private cartKey = 'shopping_cart';
  
  async addItem(item: CartItem) {
    const cart = await this.getCart();
    cart.items.push(item);
    cart.updatedAt = Date.now();
    
    await storage.set(this.cartKey, cart, {
      storage: 'localStorage'
    });
  }
  
  async getCart(): Promise<Cart> {
    const cart = await storage.get<Cart>(this.cartKey, {
      storage: 'localStorage'
    });
    
    return cart || { items: [], updatedAt: Date.now() };
  }
  
  async clearCart() {
    await storage.remove(this.cartKey, {
      storage: 'localStorage'
    });
  }
}
```

### 4. File d’attente hors ligne {#4-offline-queue}

```typescript
// Queue actions for offline processing
class OfflineQueue {
  async addAction(action: Action) {
    const queue = await this.getQueue();
    queue.push({
      ...action,
      timestamp: Date.now()
    });
    
    await storage.set('offline_queue', queue, {
      storage: 'localStorage'
    });
  }
  
  async processQueue() {
    const queue = await this.getQueue();
    
    for (const action of queue) {
      try {
        await this.processAction(action);
        // Remove processed action
      } catch (error) {
        // Keep in queue for retry
      }
    }
  }
  
  private async getQueue() {
    return await storage.get('offline_queue', {
      storage: 'localStorage'
    }) || [];
  }
}
```

## Limites de stockage {#storage-limits}

Les limites de stockage varient selon le navigateur, l’appareil, l’origine, la navigation privée et l’espace disque du moment. Considérez une erreur de quota comme un résultat possible de l’écriture ; ne concevez rien autour d’une capacité fixe par navigateur.

### Traiter les erreurs de quota {#handling-quota-errors}

```typescript
import { QuotaExceededError } from 'strata-storage';

try {
  await storage.set('data', largeData, { storage: 'localStorage' });
} catch (error) {
  if (error instanceof QuotaExceededError) {
    // Only remove data that your application can recreate.
    await storage.clear({
      storage: 'localStorage',
      prefix: 'cache:',
    });
    await storage.set('data', largeData, { storage: 'localStorage' });
  } else {
    throw error;
  }
}
```

## Limites entre origines {#cross-origin-limitations}

```typescript
// LocalStorage is bound to origin (protocol + domain + port)
// https://example.com cannot access http://example.com localStorage
// example.com:3000 cannot access example.com:3001 localStorage

// Use a consistent origin or implement cross-origin communication
if (window.location.origin === 'https://app.example.com') {
  await storage.set('data', value, { storage: 'localStorage' });
}
```

## Bonnes pratiques {#best-practices}

### 1. Utiliser des préfixes {#1-use-prefixes}

```typescript
// Namespace your keys to avoid conflicts
const storage = defineStorage({
  adapters: {
    localStorage: {
      prefix: 'myapp_v1_'
    }
  }
});
```

### 2. Gérer les versions {#2-implement-versioning}

```typescript
// Version your storage schema
const STORAGE_VERSION = 2;

async function migrateStorage() {
  const version = await storage.get('_version', { 
    storage: 'localStorage' 
  });
  
  if (!version || version < STORAGE_VERSION) {
    // Run migrations
    if (version === 1) {
      await migrateV1ToV2();
    }
    
    await storage.set('_version', STORAGE_VERSION, { 
      storage: 'localStorage' 
    });
  }
}
```

### 3. Traiter les événements de stockage {#3-handle-storage-events}

```typescript
// Listen for changes from other tabs
window.addEventListener('storage', (e) => {
  if (e.key?.startsWith('myapp_')) {
    console.log('Storage changed:', e.key, e.newValue);
  }
});

// Or use Strata's subscription
const unsubscribe = storage.subscribe((change) => {
  console.log('Change detected:', change);
}, { storage: 'localStorage' });
```

### 4. Compresser les grosses données {#4-compress-large-data}

```typescript
import { defineStorage } from 'strata-storage';

const compressedStorage = defineStorage({ compression: { enabled: true } });
await compressedStorage.set('largeData', data, {
  storage: 'localStorage',
  compress: true,
});
```

La compression ne fonctionne que si l’instance a `compression.enabled: true` ; une option sur une seule écriture ne crée pas le compresseur. Une valeur peut rester non compressée si la compression ne la rendait pas plus petite.

## Performances {#performance-considerations}

### 1. Opérations bloquantes {#1-blocking-operations}

```typescript
// localStorage is synchronous and can block the main thread
// For large operations, consider batching

const batch = [];
for (let i = 0; i < 1000; i++) {
  batch.push({ key: `item_${i}`, value: data[i] });
}

// Batch write
for (const { key, value } of batch) {
  await storage.set(key, value, { storage: 'localStorage' });
}
```

### 2. Sérialisation JSON {#2-json-serialization}

```typescript
// Avoid storing non-serializable values
const good = {
  name: 'John',
  age: 30,
  tags: ['user', 'active']
};

const bad = {
  date: new Date(), // Loses type
  func: () => {}, // Cannot serialize
  regex: /pattern/ // Loses type
};

// Adapter-level serialize/deserialize callbacks are not part of StrataConfig.
// Convert a custom value to a supported data shape before calling set().
```

## Sécurité {#security-considerations}

### 1. Pas de données sensibles {#1-no-sensitive-data}

Ne stockez pas de mots de passe de compte dans un adaptateur côté client. Le `localStorage` du navigateur est lisible par les scripts de l’origine. Une application Capacitor peut enregistrer l’adaptateur natif `secure` pour un identifiant gardé sur l’appareil, mais cela ne remplace pas une session d’authentification côté serveur et ne sert pas de repli dans le navigateur.

### 2. Failles XSS {#2-xss-vulnerabilities}

```typescript
// Validate data before storing
function sanitizeUserInput(input: string): string {
  // Remove potential XSS vectors
  return input.replace(/<script[^>]*>.*?<\/script>/gi, '');
}

await storage.set('userContent', sanitizeUserInput(content), {
  storage: 'localStorage'
});
```

## Migration et solutions de repli {#migration-and-fallbacks}

```typescript
// Fallback chain when localStorage is not available
await storage.set('data', value, {
  storage: ['localStorage', 'sessionStorage', 'memory']
});

// Check availability
if (storage.getAvailableStorageTypes().includes('localStorage')) {
  // Use localStorage
} else {
  // Use alternative
}
```

## Débogage {#debugging}

```typescript
// Debug localStorage contents
const allKeys = await storage.keys(undefined, { storage: 'localStorage' });
for (const key of allKeys) {
  const value = await storage.get(key, { storage: 'localStorage' });
  console.log(key, value);
}

// Get size information
const size = await storage.size(true);
console.log('LocalStorage usage:', size.byStorage?.localStorage);
```

## Voir aussi {#see-also}

- [Vue d’ensemble des adaptateurs](../README.md)
- [Adaptateur SessionStorage](./sessionstorage.md) - Stockage limité à la session
- [Adaptateur IndexedDB](./indexeddb.md) - Stockage de gros volumes
- [Guide de la synchronisation entre onglets](../../../guides/features/sync.md)
