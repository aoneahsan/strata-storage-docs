---
description: "L’adaptateur sessionStorage de Strata Storage garde les valeurs d’un onglet jusqu’à sa fermeture : mise en place, options, isolation des onglets et nettoyage."
---

# Adaptateur SessionStorage

Stockage du navigateur limité à la session, avec l’API sessionStorage.

## Vue d’ensemble {#overview}

L’adaptateur SessionStorage offre un stockage temporaire qui dure le temps de la session de l’onglet ou de la fenêtre. Les données sont effacées à la fermeture de l’onglet.

### Capacités {#capabilities}

| Fonctionnalité | Prise en charge |
|---------|----------|
| Persistance | 🔄 Session seulement |
| Synchrone | ✅ Oui |
| Observable | ✅ Oui (changements du même onglet ; pas de synchronisation entre onglets) |
| Recherche | ✅ Oui |
| Itérable | ✅ Oui |
| Capacité | Variable selon le navigateur et l’espace disponible sur l’appareil |
| Performance | 🚀 Rapide |
| Prise en charge du TTL | ✅ Oui (manuel) |
| Opérations par lot | ✅ Oui |
| Transactions | ❌ Non |

:::info Zone de stockage partagée : à qui appartiennent les clés
Cette zone est partagée avec tous les autres scripts de l’origine. Depuis 3.0.0, l’adaptateur préfixe les clés avec `strata:` par défaut. Depuis 2.9.0, il vérifie aussi l’enveloppe `StorageValue` stockée : `keys()`, le balayage du TTL et `clear()` ne touchent donc jamais des données que cette bibliothèque n’a pas écrites. Une clé écrite ici par autre chose est volontairement invisible pour `keys()` ; `setLogLevel('debug')` montre ce qui est ignoré. Explication complète : [Configuration ▸ à qui appartiennent les clés](../../../configuration.md#key-ownership).
:::

## Utilisation {#usage}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();

// Explicitly use sessionStorage
await storage.set('sessionData', data, { storage: 'sessionStorage' });
```

## Configuration {#configuration}

```typescript
const storage = defineStorage({
  adapters: {
    sessionStorage: {
      prefix: 'session_'
    }
  }
});
```

### Options de configuration {#configuration-options}

- `prefix` (string) : le préfixe des clés physiques. La valeur par défaut de l’instance est `strata:` ; cette option d’adaptateur la remplace. Les fonctions de sérialisation ne font pas partie de `StrataConfig`.

## Fonctionnalités {#features}

### Isolation des onglets {#tab-isolation}

```typescript
// Each tab has its own sessionStorage
// Tab 1
await storage.set('tabId', 'tab1', { storage: 'sessionStorage' });

// Tab 2 (different tab)
const tabId = await storage.get('tabId', { storage: 'sessionStorage' });
console.log(tabId); // null - different session
```

### Persistance de la session {#session-persistence}

```typescript
// Data survives page refresh within the same tab
await storage.set('formProgress', { step: 3 }, { 
  storage: 'sessionStorage' 
});

// After page refresh (same tab)
const progress = await storage.get('formProgress', { 
  storage: 'sessionStorage' 
});
console.log(progress); // { step: 3 }
```

### Nettoyage automatique {#automatic-cleanup}

```typescript
// No manual cleanup needed - cleared when tab closes
await storage.set('tempData', data, { storage: 'sessionStorage' });
// Automatically cleared when user closes the tab
```

## Cas d’usage {#use-cases}

### 1. Formulaires en plusieurs étapes {#1-multi-step-forms}

```typescript
class FormWizard {
  private currentStep = 1;
  private formKey = 'wizard_data';
  
  async saveStep(stepData: unknown) {
    const existing = await this.getFormData();
    const updated = {
      ...existing,
      [`step${this.currentStep}`]: stepData,
      currentStep: this.currentStep,
      lastUpdated: Date.now()
    };
    
    await storage.set(this.formKey, updated, {
      storage: 'sessionStorage'
    });
  }
  
  async getFormData() {
    return await storage.get(this.formKey, {
      storage: 'sessionStorage'
    }) || {};
  }
  
  async nextStep() {
    this.currentStep++;
    await this.saveStep({ step: this.currentStep });
  }
  
  async submitForm() {
    const formData = await this.getFormData();
    await api.submitForm(formData);
    
    // Clear after submission
    await storage.remove(this.formKey, {
      storage: 'sessionStorage'
    });
  }
}
```

### 2. Session d’achat {#2-shopping-session}

```typescript
class SessionCart {
  async addItem(item: CartItem) {
    const cart = await this.getCart();
    cart.items.push(item);
    cart.sessionId = cart.sessionId || generateSessionId();
    
    await storage.set('session_cart', cart, {
      storage: 'sessionStorage'
    });
  }
  
  async getCart() {
    return await storage.get('session_cart', {
      storage: 'sessionStorage'
    }) || { items: [], sessionId: null };
  }
  
  async convertToUser(userId: string) {
    const sessionCart = await this.getCart();
    
    // Move to persistent storage
    await storage.set(`cart:${userId}`, sessionCart, {
      storage: 'localStorage'
    });
    
    // Clear session cart
    await storage.remove('session_cart', {
      storage: 'sessionStorage'
    });
  }
}
```

### 3. État temporaire d’une page connectée {#3-temporary-signed-in-page-state}

Ne gardez ici qu’un état d’interface que l’on peut recréer, comme l’onglet choisi ou une recherche inachevée. Laissez votre système d’authentification gérer les identifiants ; une valeur dans `sessionStorage` est lisible par les scripts de la page et ne prouve pas qu’un utilisateur est connecté.

### 4. Gérer l’état d’une page {#4-page-state-management}

```typescript
class PageStateManager {
  async saveScrollPosition(page: string) {
    await storage.set(`scroll:${page}`, {
      x: window.scrollX,
      y: window.scrollY,
      timestamp: Date.now()
    }, {
      storage: 'sessionStorage'
    });
  }
  
  async restoreScrollPosition(page: string) {
    const position = await storage.get(`scroll:${page}`, {
      storage: 'sessionStorage'
    });
    
    if (position) {
      window.scrollTo(position.x, position.y);
    }
  }
  
  async saveFilters(filters: FilterOptions) {
    await storage.set('page_filters', filters, {
      storage: 'sessionStorage'
    });
  }
  
  async getFilters() {
    return await storage.get('page_filters', {
      storage: 'sessionStorage'
    });
  }
}
```

## Comportement du stockage {#storage-behavior}

### Duplication d’un onglet {#tab-duplication}

```typescript
// When duplicating a tab, sessionStorage is copied
// Original tab
await storage.set('data', { value: 1 }, { 
  storage: 'sessionStorage' 
});

// Duplicated tab starts with same data
const data = await storage.get('data', { 
  storage: 'sessionStorage' 
});
console.log(data); // { value: 1 }

// But changes are independent
await storage.set('data', { value: 2 }, { 
  storage: 'sessionStorage' 
});
// Original tab still has { value: 1 }
```

### Comportement à la navigation {#navigation-behavior}

```typescript
// SessionStorage persists across:
// - Page refresh (F5)
// - Navigation within same origin
// - History back/forward

// SessionStorage is cleared when:
// - Tab is closed
// - Browser is closed
// - New tab is opened (even to same URL)
```

## Bonnes pratiques {#best-practices}

### 1. Pour un état temporaire {#1-use-for-temporary-state}

```typescript
// Good: Temporary form data
await storage.set('formDraft', draft, { 
  storage: 'sessionStorage' 
});

// Bad: User preferences (use localStorage)
await storage.set('theme', 'dark', { 
  storage: 'localStorage' // Better choice
});
```

### 2. Prévoir la récupération {#2-implement-recovery}

```typescript
class SessionManager {
  async getOrCreate(key: string, factory: () => Promise<unknown>) {
    let value = await storage.get(key, { 
      storage: 'sessionStorage' 
    });
    
    if (!value) {
      value = await factory();
      await storage.set(key, value, { 
        storage: 'sessionStorage' 
      });
    }
    
    return value;
  }
}

// Usage
const sessionId = await sessionManager.getOrCreate(
  'sessionId',
  async () => generateSessionId()
);
```

### 3. Effacer les données sensibles {#3-clean-up-sensitive-data}

```typescript
// Clear recreatable session data explicitly on sign-out.
class SecureSession {
  async logout() {
    await storage.clear({ storage: 'sessionStorage', prefix: 'session_' });
  }
}
```

### 4. Gérer la communication entre onglets {#4-handle-tab-communication}

```typescript
// Since sessionStorage doesn't sync between tabs,
// use localStorage or BroadcastChannel for tab communication

class TabCoordinator {
  async setLeaderTab() {
    const tabId = generateTabId();
    
    // Store in session
    await storage.set('tabId', tabId, {
      storage: 'sessionStorage'
    });
    
    // Announce to other tabs via localStorage
    await storage.set('activeTab', tabId, {
      storage: 'localStorage',
      ttl: 5000 // 5 second heartbeat
    });
  }
}
```

## Optimiser la performance {#performance-optimization}

### 1. Réduire la taille stockée {#1-minimize-storage-size}

```typescript
// SessionStorage has same size limits as localStorage
// Keep data compact

interface CompactSession {
  id: string;
  s: number; // start time
  u: number; // last update
  d: unknown; // data
}

// Use short keys for frequently accessed data
await storage.set('s', compactSession, {
  storage: 'sessionStorage'
});
```

### 2. Regrouper les opérations {#2-batch-operations}

```typescript
// Batch multiple operations
const updates = [
  { key: 'view1', value: data1 },
  { key: 'view2', value: data2 },
  { key: 'view3', value: data3 }
];

for (const { key, value } of updates) {
  await storage.set(key, value, { 
    storage: 'sessionStorage' 
  });
}
```

## Sécurité {#security-considerations}

### 1. Jetons de session {#1-session-tokens}

Ne prenez pas un user agent, une origine ou un champ d’expiration stockés dans le navigateur pour la preuve d’une connexion valide. Le serveur doit valider sa propre session ou son jeton d’accès à chaque requête protégée. Évitez de mettre des identifiants réutilisables dans le stockage du navigateur.

### 2. Sensibilité des données {#2-data-sensitivity}

```typescript
// Be cautious with sensitive data
// SessionStorage is accessible via JavaScript

// Encryption requires a password supplied separately from browser storage.
await storage.set('sensitiveData', data, {
  storage: 'sessionStorage',
  encrypt: true,
  encryptionPassword: sessionKey
});
```

## Comparaison avec LocalStorage {#comparison-with-localstorage}

| Fonctionnalité | SessionStorage | LocalStorage |
|---------|---------------|---------------|
| Persistance | Session de l’onglet | Permanente |
| Partage | Propre à l’onglet | Tout le domaine |
| Capacité | Selon le navigateur | Selon le navigateur |
| Cas d’usage | État temporaire | Préférences de l’utilisateur |
| Nettoyage automatique | Oui (fermeture de l’onglet) | Non |

## Stratégie de migration {#migration-strategy}

```typescript
// Graceful fallback when sessionStorage unavailable
const sessionFallback = ['sessionStorage', 'memory'];

await storage.set('data', value, {
  storage: sessionFallback
});

// Detect private browsing mode
function hasSessionStorage() {
  try {
    const test = '__test__';
    sessionStorage.setItem(test, test);
    sessionStorage.removeItem(test);
    return true;
  } catch {
    return false;
  }
}
```

## Voir aussi {#see-also}

- [Vue d’ensemble des adaptateurs](../README.md)
- [Adaptateur LocalStorage](./localstorage.md) - Stockage persistant
- [Adaptateur Memory](./memory.md) - Une option non persistante
