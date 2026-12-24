---
description: "El adaptador localStorage de Strata Storage: almacenamiento persistente con el prefijo strata:, áreas compartidas, eventos entre pestañas y sus opciones."
---

# Adaptador LocalStorage

Almacenamiento persistente del navegador con la API localStorage.

## Resumen {#overview}

El adaptador LocalStorage ofrece un almacenamiento simple, síncrono y persistente en los navegadores. Los datos se conservan entre sesiones y al recargar la página.

### Capacidades {#capabilities}

| Función | Compatibilidad |
|---------|----------|
| Persistencia | ✅ Sí |
| Síncrono | ✅ Sí |
| Observable | ✅ Sí (mismo origen) |
| Permite búsquedas | ✅ Sí |
| Iterable | ✅ Sí |
| Capacidad | Varía según el navegador y el espacio disponible en el dispositivo |
| Rendimiento | 🚀 Rápido |
| Compatibilidad con TTL | ✅ Sí (manual) |
| Operaciones por lotes | ✅ Sí |
| Transacciones | ❌ No |

## Áreas de almacenamiento compartidas {#shared-storage-areas}

`localStorage` se comparte con todos los demás scripts del origen. Desde 3.0.0, este adaptador pone `strata:` delante de las claves de forma predeterminada. Usa `keyPrefix: false` solo cuando otro script deba leer la clave física exacta; las claves antiguas sin prefijo pueden migrar al leerse.

**Desde 2.9.0 el adaptador reconoce sus propios datos por su forma**: una clave cuenta como suya solo cuando el valor guardado se deserializa en un sobre `StorageValue`. Todo lo demás se omite.

Qué significa en la práctica:

- `keys()` devuelve solo las claves que escribió esta biblioteca. Una clave que otro código puso en `localStorage` le resulta invisible, **a propósito**.
- El barrido del TTL y `clear()` nunca leen, eliminan ni registran los datos de otra aplicación.
- Un valor que no es nuestro **no es un error**: es una señal de que la clave pertenece a otro. Se omite y se informa en el nivel `debug`. `logger.error` se reserva para una clave que lleva nuestro propio sobre y aun así falla, y para un fallo real de acceso al almacenamiento, como un origen bloqueado.

```typescript
import { setLogLevel } from 'strata-storage';
setLogLevel('debug');   // names every skipped key and why
```

:::note Antes de 2.9.0
Un prefijo vacío hacía que el adaptador reclamara todas las claves del origen. Registraba `Failed to get key <foreign-key> from localStorage: SyntaxError…` en cada barrido del TTL, devolvía claves ajenas en `keys()` y podía eliminar una clave ajena cuyo JSON llevara por casualidad un `expires` vencido. Definir un prefijo o un espacio de nombres sigue siendo buena práctica para mantener ordenadas las claves, pero ya no es lo que mantiene a la biblioteca lejos de las claves de los demás.
:::

## Uso {#usage}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();

// Explicitly use localStorage
await storage.set('preference', value, { storage: 'localStorage' });
```

## Configuración {#configuration}

```typescript
const storage = defineStorage({
  adapters: {
    localStorage: {
      prefix: 'myapp_'
    }
  }
});
```

### Opciones de configuración {#configuration-options}

- `prefix` (string): el prefijo de clave física de este adaptador. El `keyPrefix` de la instancia es `strata:` de forma predeterminada y puede ponerse en `false` para un lector externo conocido; el prefijo del adaptador tiene prioridad. El adaptador sigue reconociendo sus propios valores por la forma del sobre.

## Funciones {#features}

### Sincronización entre pestañas {#cross-tab-synchronization}

```typescript
// Changes are synchronized across tabs
storage.subscribe((change) => {
  if (change.source === 'remote') {
    console.log(`Tab updated ${change.key}`);
  }
}, { storage: 'localStorage' });
```

### Persistencia por dominio {#domain-persistence}

```typescript
// Data persists for the domain
await storage.set('userData', user, { storage: 'localStorage' });
// Available after browser restart
```

### Operaciones síncronas {#synchronous-operations}

```typescript
// LocalStorage operations are synchronous under the hood
// But Strata wraps them in promises for consistency
const value = await storage.get('key', { storage: 'localStorage' });
```

## Casos de uso {#use-cases}

### 1. Preferencias del usuario {#1-user-preferences}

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

### 2. Guardar borradores de formularios {#2-form-draft-saving}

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

### 3. Carrito de compras {#3-shopping-cart}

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

### 4. Cola sin conexión {#4-offline-queue}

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

## Límites de almacenamiento {#storage-limits}

Los límites varían según el navegador, el dispositivo, el origen, el modo de navegación privada y el espacio libre en disco. Trata un error de cuota como un resultado posible de cualquier escritura; no diseñes a partir de una capacidad fija por navegador.

### Manejar errores de cuota {#handling-quota-errors}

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

## Limitaciones entre orígenes {#cross-origin-limitations}

```typescript
// LocalStorage is bound to origin (protocol + domain + port)
// https://example.com cannot access http://example.com localStorage
// example.com:3000 cannot access example.com:3001 localStorage

// Use a consistent origin or implement cross-origin communication
if (window.location.origin === 'https://app.example.com') {
  await storage.set('data', value, { storage: 'localStorage' });
}
```

## Buenas prácticas {#best-practices}

### 1. Usa prefijos {#1-use-prefixes}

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

### 2. Implementa versiones {#2-implement-versioning}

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

### 3. Maneja los eventos de almacenamiento {#3-handle-storage-events}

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

### 4. Comprime los datos grandes {#4-compress-large-data}

```typescript
import { defineStorage } from 'strata-storage';

const compressedStorage = defineStorage({ compression: { enabled: true } });
await compressedStorage.set('largeData', data, {
  storage: 'localStorage',
  compress: true,
});
```

La compresión solo se ejecuta cuando la instancia tiene `compression.enabled: true`; una opción por escritura no crea el compresor por sí sola. Puede dejar un valor sin comprimir cuando no ocuparía menos.

## Consideraciones de rendimiento {#performance-considerations}

### 1. Operaciones que bloquean {#1-blocking-operations}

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

### 2. Serialización JSON {#2-json-serialization}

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

## Consideraciones de seguridad {#security-considerations}

### 1. Nada de datos sensibles {#1-no-sensitive-data}

No guardes contraseñas de cuentas en ningún adaptador del lado del cliente. Los scripts del origen pueden leer el `localStorage` del navegador. Una app de Capacitor puede registrar el adaptador nativo `secure` para una credencial guardada en el dispositivo, pero eso no es una sesión de autenticación del servidor ni una alternativa de respaldo para el navegador.

### 2. Vulnerabilidades XSS {#2-xss-vulnerabilities}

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

## Migración y alternativas {#migration-and-fallbacks}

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

## Depuración {#debugging}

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

## Ver también {#see-also}

- [Resumen de los adaptadores de almacenamiento](../README.md)
- [Adaptador SessionStorage](./sessionstorage.md) - Almacenamiento limitado a la sesión
- [Adaptador IndexedDB](./indexeddb.md) - Almacenamiento para más volumen
- [Guía de sincronización entre pestañas](../../../guides/features/sync.md)
