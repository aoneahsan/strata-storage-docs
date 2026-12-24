---
description: "El adaptador sessionStorage de Strata Storage guarda valores de una pestaña hasta que se cierra: opciones, aislamiento entre pestañas y limpieza."
---

# Adaptador SessionStorage

Almacenamiento del navegador limitado a la sesión, con la API sessionStorage.

## Resumen {#overview}

El adaptador SessionStorage ofrece un almacenamiento temporal que dura lo que dura la sesión de la pestaña o ventana. Los datos se borran al cerrar la pestaña.

### Capacidades {#capabilities}

| Función | Compatibilidad |
|---------|----------|
| Persistencia | 🔄 Solo durante la sesión |
| Síncrono | ✅ Sí |
| Observable | ✅ Sí (cambios en la misma pestaña; sin sincronización entre pestañas) |
| Permite búsquedas | ✅ Sí |
| Iterable | ✅ Sí |
| Capacidad | Varía según el navegador y el espacio disponible en el dispositivo |
| Rendimiento | 🚀 Rápido |
| Compatibilidad con TTL | ✅ Sí (manual) |
| Operaciones por lotes | ✅ Sí |
| Transacciones | ❌ No |

:::info Área de almacenamiento compartida: a quién pertenece una clave
Esta área se comparte con todos los demás scripts del origen. Desde 3.0.0, el adaptador pone `strata:` delante de las claves de forma predeterminada. Desde 2.9.0 también comprueba el sobre `StorageValue` guardado, así que `keys()`, el barrido del TTL y `clear()` nunca tocan datos que esta biblioteca no escribió. Una clave que otro código escribió aquí es invisible para `keys()` a propósito; `setLogLevel('debug')` muestra lo que se omite. La explicación completa: [Configuración ▸ a quién pertenece una clave](../../../configuration.md#key-ownership).
:::

## Uso {#usage}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();

// Explicitly use sessionStorage
await storage.set('sessionData', data, { storage: 'sessionStorage' });
```

## Configuración {#configuration}

```typescript
const storage = defineStorage({
  adapters: {
    sessionStorage: {
      prefix: 'session_'
    }
  }
});
```

### Opciones de configuración {#configuration-options}

- `prefix` (string): prefijo de la clave física. El valor predeterminado de la instancia es `strata:`; esta opción del adaptador tiene prioridad. Los callbacks de serialización no forman parte de `StrataConfig`.

## Funciones {#features}

### Aislamiento entre pestañas {#tab-isolation}

```typescript
// Each tab has its own sessionStorage
// Tab 1
await storage.set('tabId', 'tab1', { storage: 'sessionStorage' });

// Tab 2 (different tab)
const tabId = await storage.get('tabId', { storage: 'sessionStorage' });
console.log(tabId); // null - different session
```

### Persistencia de la sesión {#session-persistence}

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

### Limpieza automática {#automatic-cleanup}

```typescript
// No manual cleanup needed - cleared when tab closes
await storage.set('tempData', data, { storage: 'sessionStorage' });
// Automatically cleared when user closes the tab
```

## Casos de uso {#use-cases}

### 1. Formularios de varios pasos {#1-multi-step-forms}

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

### 2. Sesión de compra {#2-shopping-session}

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

### 3. Estado temporal de una página con sesión iniciada {#3-temporary-signed-in-page-state}

Guarda aquí solo estado de interfaz que se pueda recrear, como la pestaña elegida o una búsqueda sin terminar. Deja las credenciales a tu sistema de autenticación: los scripts de la página pueden leer un valor de `sessionStorage`, y ese valor no demuestra que un usuario haya iniciado sesión.

### 4. Gestión del estado de la página {#4-page-state-management}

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

## Comportamiento del almacenamiento {#storage-behavior}

### Duplicar una pestaña {#tab-duplication}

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

### Comportamiento al navegar {#navigation-behavior}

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

## Buenas prácticas {#best-practices}

### 1. Úsalo para estado temporal {#1-use-for-temporary-state}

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

### 2. Implementa la recuperación {#2-implement-recovery}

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

### 3. Limpia los datos sensibles {#3-clean-up-sensitive-data}

```typescript
// Clear recreatable session data explicitly on sign-out.
class SecureSession {
  async logout() {
    await storage.clear({ storage: 'sessionStorage', prefix: 'session_' });
  }
}
```

### 4. Gestiona la comunicación entre pestañas {#4-handle-tab-communication}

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

## Optimización del rendimiento {#performance-optimization}

### 1. Reduce el tamaño guardado {#1-minimize-storage-size}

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

### 2. Agrupa las operaciones {#2-batch-operations}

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

## Consideraciones de seguridad {#security-considerations}

### 1. Tokens de sesión {#1-session-tokens}

No tomes un user agent, un origen o un campo de vencimiento guardados en el navegador como prueba de una sesión válida. El servidor debe validar su propia sesión o token de acceso en cada petición protegida. Evita poner credenciales reutilizables en el almacenamiento del navegador.

### 2. Sensibilidad de los datos {#2-data-sensitivity}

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

## Comparación con LocalStorage {#comparison-with-localstorage}

| Función | SessionStorage | LocalStorage |
|---------|---------------|---------------|
| Persistencia | Sesión de la pestaña | Permanente |
| Alcance | Solo la pestaña | Todo el dominio |
| Capacidad | Depende del navegador | Depende del navegador |
| Caso de uso | Estado temporal | Preferencias del usuario |
| Limpieza automática | Sí (al cerrar la pestaña) | No |

## Estrategia de migración {#migration-strategy}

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

## Ver también {#see-also}

- [Resumen de los adaptadores de almacenamiento](../README.md)
- [Adaptador LocalStorage](./localstorage.md) - Almacenamiento persistente
- [Adaptador Memory](./memory.md) - Alternativa no persistente
