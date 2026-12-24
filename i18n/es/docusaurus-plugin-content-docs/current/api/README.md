---
description: "La referencia de la API de Strata Storage: la clase Strata, los tipos y los errores, cada adaptador web y de Capacitor, y los módulos de funciones opcionales."
---

# Referencia de la API

Documentación completa de la API de Strata Storage.

## API principal {#core-api}

### [Clase Strata](./core/strata.md) {#strata-class}
La clase principal para trabajar con el almacenamiento. Ofrece los métodos de todas las operaciones.

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage(config);
```

### [Definiciones de tipos](./core/types.md) {#type-definitions}
Interfaces y tipos de TypeScript que usa la biblioteca.

### [Clases de error](./core/errors.md) {#error-classes}
Clases de error propias para manejar y depurar mejor los fallos.

## Adaptadores de almacenamiento {#storage-adapters}

### [Resumen de adaptadores](./adapters/README.md) {#adapter-overview}
Conoce los adaptadores disponibles y lo que puede hacer cada uno.

### Adaptadores web {#web-adapters}
- [Adaptador Memory](./adapters/web/memory.md) - Almacenamiento en memoria
- [Adaptador LocalStorage](./adapters/web/localstorage.md) - Almacenamiento persistente del navegador
- [Adaptador SessionStorage](./adapters/web/sessionstorage.md) - Almacenamiento por sesión
- [Adaptador IndexedDB](./adapters/web/indexeddb.md) - Almacenamiento en base de datos para más volumen
- [Adaptador Cookie](./adapters/web/cookies.md) - Almacenamiento en cookies HTTP
- [Adaptador Cache](./adapters/web/cache.md) - Almacenamiento en la caché de Service Worker

### Adaptadores de Capacitor {#capacitor-adapters}
- [Adaptador Preferences](./adapters/capacitor/preferences.md) - Preferencias nativas
- [Adaptador SQLite](./adapters/capacitor/sqlite.md) - Almacenamiento en base de datos SQL
- [Adaptador Secure](./adapters/capacitor/secure.md) - Almacenamiento seguro cifrado
- [Adaptador Filesystem](./adapters/capacitor/filesystem.md) - Almacenamiento en archivos

## Funciones {#features}

### [Cifrado](./features/encryption.md) {#encryption}
Cifrado AES-GCM para guardar datos de forma segura.

```typescript
const encrypted = await encryptionManager.encrypt(data, password);
const decrypted = await encryptionManager.decrypt(encrypted, password);
```

### [Compresión](./features/compression.md) {#compression}
Compresión basada en LZ para aprovechar mejor el espacio.

```typescript
const compressed = await compressionManager.compress(data);
const decompressed = await compressionManager.decompress(compressed);
```

### [Sincronización](./features/sync.md) {#synchronization}
Sincronización entre pestañas y ventanas.

```typescript
storage.subscribe((change) => {
  console.log('Storage changed:', change);
});
```

### [Gestión del TTL](./features/ttl.md) {#ttl-management}
Tiempo de vida con vencimiento automático.

```typescript
await storage.set('temp', data, { ttl: 60000 }); // Expires in 1 minute
```

### [Motor de consultas](./features/query.md) {#query-engine}
Consultas avanzadas sobre los datos guardados.

```typescript
const results = await storage.query({
  tags: { $in: ['important'] },
  created: { $gt: new Date('2024-01-01') }
});
```

### [Utilidades de migración](./features/migration.md) {#migration-utilities}
Herramientas para migrar datos entre versiones de un esquema.

> **Experimental:** `MigrationManager` se exporta desde `strata-storage`, pero es una utilidad independiente que trabaja en el nivel del adaptador: **no** se configura con `StrataConfig` (no existe una opción `migrations` en `new Strata(...)`). Actúa directamente sobre un adaptador de almacenamiento ya inicializado.

```typescript
import { MigrationManager, LocalStorageAdapter } from 'strata-storage';

const adapter = new LocalStorageAdapter();
await adapter.initialize();

const migrator = new MigrationManager();
migrator.register({
  version: 1,
  up: async (a) => { /* transform stored data via a.get/a.set/... */ },
});
await migrator.migrate(adapter, 1);
```

## Referencia rápida {#quick-reference}

### Operaciones básicas {#basic-operations}

```typescript
// Register standard web adapters; operations initialize lazily.
const storage = defineStorage();

// Set data
await storage.set(key, value, options?);

// Get data
const value = await storage.get(key, options?);

// Remove data
await storage.remove(key, options?);

// Check existence
const exists = await storage.has(key, options?);

// Clear storage
await storage.clear(options?);

// Get all keys
const keys = await storage.keys(pattern?, options?);

// Get size info
const size = await storage.size(detailed?);
```

### Operaciones avanzadas {#advanced-operations}

```typescript
// Query data
const results = await storage.query(condition, options?);

// Subscribe to changes
const unsubscribe = storage.subscribe(callback, options?);

// Export data
const exported = await storage.export(options?);

// Import data
await storage.import(data, options?);

// Get TTL
const ttl = await storage.getTTL(key, options?);

// Extend TTL
await storage.extendTTL(key, extension, options?);

// Make persistent
await storage.persist(key, options?);
```

### Funciones de utilidad {#utility-functions}

```typescript
// Generate secure password
const password = storage.generatePassword(length?);

// Hash data
const hash = await storage.hash(data);

// Get available storage types
const types = storage.getAvailableStorageTypes();

// Get adapter capabilities
const capabilities = storage.getCapabilities(storage?);
```

## Integración con frameworks {#framework-integration}

- [Hooks de React](../examples/frameworks/react.md)
- [Composables de Vue](../examples/frameworks/vue.md)
- [Servicios de Angular](../examples/frameworks/angular.md)

## Siguientes pasos {#next-steps}

- Lee la documentación de la [API de la clase Strata](./core/strata.md)
- Explora los [adaptadores de almacenamiento](./adapters/README.md)
- Conoce las [funciones avanzadas](./features/encryption.md)
