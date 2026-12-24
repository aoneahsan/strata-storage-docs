---
sidebar_position: 8
description: "Configura Strata Storage: plataforma, orden de los almacenes, opciones de IndexedDB, web storage, cookies y SQLite, además de cifrado, compresión y TTL."
---

# Configuración

Strata Storage ofrece muchas opciones de configuración para ajustar su comportamiento a lo que necesitas.

## Resumen de la configuración {#configuration-overview}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  // Platform detection (auto-detected by default)
  platform: 'web', // 'web' | 'ios' | 'android' | 'node'
  
  // Default storage types in order of preference
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
  
  // Storage adapter specific configurations
  adapters: {
    indexedDB: {
      dbName: 'MyAppDB',
      version: 1
    },
    localStorage: {
      prefix: 'myapp_'
    },
    cookies: {
      secure: true,
      sameSite: 'strict'
    }
  },
  
  // Encryption settings
  encryption: {
    enabled: false,
    password: 'your-secure-password',
    algorithm: 'AES-GCM',
    keyLength: 256,
    keyDerivation: 'PBKDF2'
  },
  
  // Compression settings
  compression: {
    enabled: false,
    algorithm: 'lz', // the only supported algorithm
    threshold: 1024  // bytes
  },
  
  // Synchronization settings
  sync: {
    enabled: false,
    storages: ['localStorage'],
    conflictResolution: 'latest'
  },
  
  // Time-to-live settings
  ttl: {
    defaultTTL: 3600000, // 1 hour (ms)
    cleanupInterval: 60000, // 1 minute
    autoCleanup: true
  }
});
```

## Opciones de configuración {#configuration-options}

### Platform {#platform}

Strata detecta la plataforma automáticamente, pero puedes indicar otra:

```typescript
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  platform: 'ios' // Force iOS behavior
});
await registerCapacitorAdapters(storage);
```

`platform` por sí solo no registra los adaptadores nativos. Ejecuta esto en una app de Capacitor en un dispositivo.

**Opciones:**
- `'web'` - Entorno del navegador
- `'ios'` - iOS nativo (Capacitor)
- `'android'` - Android nativo (Capacitor)
- `'node'` - Entorno de Node.js

### Almacenes predeterminados {#default-storages}

Indica el orden de preferencia. Strata usará el primero disponible:

```typescript
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: ['sqlite', 'preferences', 'memory']
});
await registerCapacitorAdapters(storage);
```

Registra los adaptadores nativos antes de leer o escribir en `sqlite` o `preferences` en un dispositivo.

**Opciones web:**
- `'memory'` - Almacenamiento en memoria
- `'localStorage'` - localStorage del navegador
- `'sessionStorage'` - sessionStorage del navegador
- `'indexedDB'` - Base de datos IndexedDB
- `'cookies'` - Cookies HTTP
- `'cache'` - API Cache

**Opciones móviles:**
- `'preferences'` - Preferencias nativas (UserDefaults/SharedPreferences)
- `'sqlite'` - Base de datos SQLite
- `'secure'` - Keychain (iOS) / cifrado con Android Keystore
- `'filesystem'` - Almacenamiento en el sistema de archivos

### Configuración de los adaptadores {#adapter-configuration}

#### IndexedDB {#indexeddb}

```typescript
adapters: {
  indexedDB: {
    dbName: 'MyDatabase',    // Database name
    version: 1               // Database version
  }
}
```

#### LocalStorage/SessionStorage {#localstoragesessionstorage}

```typescript
adapters: {
  localStorage: {
    prefix: 'app_'           // Key prefix
  }
}
```

#### Cookies {#cookies}

```typescript
adapters: {
  cookies: {
    secure: true,            // HTTPS only
    sameSite: 'lax'          // 'strict' | 'lax' | 'none'
  }
}
```

#### SQLite (móvil) {#sqlite-mobile}

```typescript
adapters: {
  sqlite: {
    filename: 'app.db'       // Database file name
  }
}
```

> El almacén SQLite nativo también acepta las opciones `database` / `table` en cada llamada (a `get`/`set`/etc.) para usar varios almacenes físicos; consulta la referencia del adaptador SQLite.

### Configuración del cifrado {#encryption-configuration}

```typescript
encryption: {
  enabled: true,             // Enable/disable encryption
  password: 'secret',        // Encryption password
  algorithm: 'AES-GCM',      // 'AES-GCM' | 'AES-CBC'
  keyLength: 256,            // 128 | 192 | 256
  keyDerivation: 'PBKDF2',   // PBKDF2
  iterations: 600000,        // PBKDF2 iterations (default: 600000, OWASP)
  saltLength: 16             // Salt length in bytes
}
```

### Configuración de la compresión {#compression-configuration}

```typescript
compression: {
  enabled: true,            // Enable/disable compression
  algorithm: 'lz',          // only the bundled zero-dependency LZ codec is supported
  threshold: 1024           // Min size to compress (bytes)
}
```

### Configuración de la sincronización {#sync-configuration}

```typescript
sync: {
  enabled: true,                // Enable cross-tab sync
  storages: ['localStorage'],   // Storages to sync (cross-tab fallback is localStorage-only)
  interval: 5000,               // Optional periodic sync interval (ms)
  conflictResolution: 'latest'  // 'latest' | 'merge' | custom function
}
```

> La sincronización entre pestañas usa `BroadcastChannel` cuando está disponible y recurre a los eventos `storage`. Los navegadores solo emiten eventos `storage` entre pestañas para `localStorage`; `sessionStorage` se limita a la pestaña y nunca se propaga a otras.

### Configuración del TTL {#ttl-configuration}

```typescript
ttl: {
  defaultTTL: 3600000,      // Default TTL in ms (1 hour)
  cleanupInterval: 60000,   // Cleanup sweep interval (ms)
  autoCleanup: true,        // Auto-remove expired items
  batchSize: 100,           // Max items removed per cleanup cycle
  slidingTTL: false,        // Reset TTL on access (instance default)
  onExpire: (keys) => {}    // Callback invoked with expired keys
}
```

## Configuración según el entorno {#environment-specific-configuration}

### Desarrollo {#development}

```typescript
const devConfig = {
  encryption: { enabled: false }, // Disable for debugging
  compression: { enabled: false },
  sync: {
    enabled: true,
    interval: 0 // 0 = event-driven (no polling)
  }
};
```

### Producción {#production}

```typescript
const prodConfig = {
  encryption: { 
    enabled: true,
    password: process.env.STORAGE_KEY 
  },
  compression: { 
    enabled: true,
    threshold: 512 // Aggressive compression
  },
  ttl: {
    autoCleanup: true,
    cleanupInterval: 300000 // 5 minutes
  }
};
```

## Elección del almacén {#storage-selection}

Strata no usa "estrategias" con nombre. En su lugar, enumera en `defaultStorages` los almacenes que quieres, por orden de preferencia, y Strata usa el primero disponible en la plataforma actual:

```typescript
const storage = defineStorage({
  // Try persistent stores first, fall back to memory as a last resort
  defaultStorages: ['indexedDB', 'localStorage', 'memory']
});
```

### `allowInsecureFallback` {#allowinsecurefallback}

`boolean | 'web'`, predeterminado `false`. Indica si una instancia que incluye `secure` puede usar un almacén sin cifrar cuando falta el cifrado. Con el valor predeterminado, lanza un error. `'web'` permite ese respaldo solo en navegadores.

```typescript
defineStorage({
  defaultStorages: ['secure', 'localStorage'],
  allowInsecureFallback: 'web',
});
```

:::danger `defaultStorages` no es una lista de registro
Es el orden de preferencia para elegir el adaptador **predeterminado**, y el orden de respaldo cuando uno no se puede usar. `keys()`, `clear()` y `size()` sin un `storage` explícito abarcan todos los adaptadores registrados; `subscribe()` escucha a los adaptadores registrados que admiten eventos de cambio. Poner aquí un solo almacén no impide que los demás se registren o se recorran.

Para dejar fuera un adaptador por completo, indícalo:

```typescript
const storage = defineStorage({
  defaultStorages: ['localStorage'],
  adapters: { sessionStorage: false, indexedDB: false, cookies: false, cache: false },
});
```

Desde 2.9.0, `adapters: { <name>: false }` omite el **registro**, no solo la inicialización. (Antes de 2.9.0 solo omitía la inicialización, así que el adaptador seguía registrado y se seguía recorriendo, y por eso `defaultStorages` parecía una lista de registro que nadie respetaba.)
:::

## Prefijo de clave y la migración de 3.0.0 {#key-prefix}

Desde **3.0.0**, las claves de `localStorage` y `sessionStorage` se escriben con **`strata:`** (`DEFAULT_WEB_KEY_PREFIX`, exportado). Los datos existentes se migran solos al leerlos.

```typescript
const storage = defineStorage();                              // keys at `strata:<key>`
const legacy  = defineStorage({ keyPrefix: false });          // pre-3.0, bare keys
const custom  = defineStorage({ keyPrefix: 'myapp:' });       // your own
const noMove  = defineStorage({ migrateLegacyKeys: false });  // don't adopt 2.x entries
```

:::danger Usa `keyPrefix: false` cuando algo fuera de esta biblioteca lee una clave física
Un script de tema que se ejecuta antes del primer pintado, antes de que cargue ningún módulo, o un logger que lee su propio nivel, conocen el nombre exacto de la clave, y un prefijo se la cambia sin avisar. La migración mantiene los *datos* accesibles a través de esta biblioteca; no puede arreglar un lector con la clave escrita a mano.
:::

**Cómo funciona la migración.** Si no hay nada en `strata:<key>`, se busca en `<key>` sin prefijo; si el valor es uno de los nuestros, se mueve bajo el prefijo y se devuelve. Ocurre **clave por clave, al leer**, nunca en un barrido masivo, que adoptaría todos los sobres sin prefijo del origen, incluidas las claves de una instancia que renunció al prefijo o de una app vecina que sigue en 2.x. **Nunca adopta algo que no sea un sobre** y **nunca sobrescribe** un valor que ya está en la clave con prefijo. `keys()` incluye las entradas aún sin migrar para que la enumeración esté completa, pero enumerar nunca mueve nada.

Sin cambios: `cookies` (ya usa `strata_`), `indexedDB` y `cache` (almacenes con nombre), `memory` (su propio Map), `url` (ya pone prefijo a sus parámetros). `namespace` es un mecanismo aparte: la clave física es `<keyPrefix><namespace>:<key>`.

## Áreas de almacenamiento compartidas y a quién pertenece una clave {#key-ownership}

`localStorage`, `sessionStorage` y las cookies se comparten con todos los demás scripts del origen, y `localStorage` y `sessionStorage` usan el prefijo `strata:` de forma predeterminada desde 3.0.0. **Desde 2.9.0, un adaptador reconoce sus propios datos por su forma**: una clave es suya solo cuando el valor guardado es un sobre `StorageValue`, así que `keys()`, el barrido del TTL y `clear()` nunca tocan datos que esta biblioteca no escribió.

Consecuencias que conviene conocer:

- Una clave que otra cosa escribió en la misma área es invisible para `keys()` **a propósito**.
- Un valor que no podemos leer se omite y se informa en nivel `debug`, no como error: es señal de que la clave pertenece a alguien más, que es lo habitual en un área compartida.
- `setLogLevel('debug')` (exportado) nombra cada clave omitida y el motivo.

Definir `namespace` o un `prefix` por adaptador sigue valiendo la pena para tener un espacio de claves ordenado. Ya no es lo que mantiene a esta biblioteca lejos de las claves de otras aplicaciones.


## Patrones de configuración propios {#custom-configuration-patterns}

### Configuración con varias instancias {#multi-instance-configuration}

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

// User data storage
const userStorage = defineStorage({
  defaultStorages: ['secure', 'preferences']
});

// Cache storage
const cacheStorage = defineStorage({
  defaultStorages: ['cache', 'indexedDB'],
  ttl: { defaultTTL: 300000 } // 5 minutes
});

// Temporary storage
const tempStorage = defineStorage({
  defaultStorages: ['memory', 'sessionStorage'],
  ttl: { defaultTTL: 60000 } // 1 minute
});

// In a Capacitor app, before using userStorage on a device:
await registerCapacitorAdapters(userStorage);
```

Si además activas el cifrado, proporciona una contraseña desde una fuente segura en tiempo de ejecución.

### Funciones opcionales {#optional-features}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 1024
  },
  sync: {
    enabled: typeof BroadcastChannel !== 'undefined'
  }
});
```

El cifrado necesita una contraseña de una fuente segura en tiempo de ejecución cuando lo activas; consulta la [guía de cifrado](./guides/features/encryption.md).

## Validación {#validation}

La inicialización elige en `defaultStorages` el primer adaptador registrado y disponible. El cifrado se puede activar sin una contraseña en la instancia cuando cada operación cifrada proporciona `encryptionPassword`:

```typescript
try {
  const storage = defineStorage({ encryption: { enabled: true } });
  await storage.initialize();
  await storage.set('private-draft', draft, {
    encryptionPassword: password,
  });
} catch (error) {
  // Show a setup or write failure in the application UI.
}
```

## Siguientes pasos {#next-steps}

- Explora los [adaptadores de almacenamiento](./api/adapters/README.md)
- Aprende sobre el [cifrado](./guides/features/encryption.md)
- Lee sobre los [patrones de caché](./guides/patterns/caching.md)
