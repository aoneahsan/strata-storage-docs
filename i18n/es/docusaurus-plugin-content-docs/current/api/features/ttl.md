---
description: "La API de TTL de Strata Storage: da a un valor un vencimiento relativo, absoluto o deslizante, define valores predeterminados y controla la limpieza."
---

# Gestión del TTL (tiempo de vida)

## Resumen {#overview}

La función de TTL de Strata Storage hace que los elementos guardados venzan automáticamente. Ayuda a controlar el espacio y a que los datos no se queden viejos, porque quita los elementos vencidos.

## Funciones {#features}

- **Vencimiento automático**: los elementos vencen solos tras el tiempo indicado
- **Vencimiento deslizante**: el TTL se puede reiniciar con cada acceso
- **Limpieza por lotes**: quita con eficiencia varios elementos vencidos
- **Configuración flexible**: ajustes de TTL por elemento o globales
- **En todas las plataformas**: funciona en web, iOS y Android

## Uso básico {#basic-usage}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  ttl: {
    defaultTTL: 3600000, // 1 hour default TTL
    cleanupInterval: 60000, // Check every minute
    autoCleanup: true // Enable automatic cleanup
  }
});

// Set with TTL
await storage.set('temporary-data', data, {
  ttl: 300000 // Expires in 5 minutes
});

// Set with sliding expiration
await storage.set('session-data', sessionInfo, {
  ttl: 1800000, // 30 minutes
  sliding: true // Reset TTL on each access
});

// Set to expire at specific time
await storage.set('daily-cache', cache, {
  expireAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
});
```

## Opciones de configuración {#configuration-options}

### Configuración global del TTL {#global-ttl-configuration}

```typescript
interface TTLConfig {
  // Default TTL for all items (milliseconds)
  defaultTTL?: number;
  
  // How often to check for expired items (milliseconds)
  cleanupInterval?: number;
  
  // Automatically remove expired items
  autoCleanup?: boolean;
  
  // Maximum items to check per cleanup cycle
  batchSize?: number;
  
  // Callback invoked with the keys that expired during a cleanup cycle
  onExpire?: (keys: string[]) => void;
}
```

### Opciones de TTL por elemento {#per-item-ttl-options}

```typescript
interface StorageOptions {
  // Time to live in milliseconds
  ttl?: number;
  
  // Reset TTL on access
  sliding?: boolean;
  
  // Expire at specific time
  expireAt?: Date | number;
  
  // Expire after a certain date
  expireAfter?: Date | number;
}
```

## Uso avanzado {#advanced-usage}

### TTL condicional {#conditional-ttl}

```typescript
// Set different TTL based on content type
const ttl = data.type === 'cache' ? 300000 : 3600000;
await storage.set(key, data, { ttl });
```

### Limpieza manual {#manual-cleanup}

```typescript
// Manually trigger a sweep of expired items; resolves with the number removed
const removed = await storage.cleanupExpired();
console.log(`Removed ${removed} expired items`);
```

### TTL con cifrado {#ttl-with-encryption}

```typescript
// Combine TTL with encryption
await storage.set('secure-temp', sensitiveData, {
  ttl: 600000, // 10 minutes
  encrypt: true,
  encryptionPassword: 'secret'
});
```

## Comportamiento en cada plataforma {#platform-specific-behavior}

### Web {#web}
- Usa un intervalo de JavaScript para la limpieza periódica mientras la instancia está activa
- La limitación de pestañas en segundo plano del navegador puede retrasar el barrido
- Los valores vencidos también se quitan al leerlos, incluso después de recargar la página

### iOS y Android {#iosandroid}
- Usa el mismo intervalo de JavaScript en el WebView de Capacitor mientras la app está activa
- La suspensión en segundo plano puede retrasar el barrido
- Los valores vencidos se quitan en la siguiente lectura cuando la app vuelve

## Consideraciones de rendimiento {#performance-considerations}

1. **Tamaño del lote**: ajusta `batchSize` según tu volumen de datos
2. **Intervalo de revisión**: equilibra una limpieza puntual con el rendimiento
3. **Tamaño del almacén**: el barrido lee todos los registros, así que un almacén grande tarda más
4. **Uso de memoria**: los elementos vencidos ocupan memoria hasta que se limpian

## Buenas prácticas {#best-practices}

1. **Usa valores de TTL adecuados**:
   - Caché: 5-30 minutos
   - Sesión: 30 minutos - 2 horas
   - Temporal: 1-24 horas
   - A largo plazo: días o semanas

2. **Activa el vencimiento deslizante en los datos activos**:
   ```typescript
   await storage.set('active-session', data, {
     ttl: 1800000,
     sliding: true
   });
   ```

3. **Combínalo con etiquetas para operaciones en grupo**:
   ```typescript
   await storage.set('cache-item', data, {
     ttl: 300000,
     tags: ['cache', 'api']
   });
   
   // Clear all expired cache items
   await storage.clear({
     tags: ['cache'],
     olderThan: Date.now()
   });
   ```

4. **Sigue la limpieza con la función `onExpire`**:
   ```typescript
   const storage = defineStorage({
     ttl: {
       autoCleanup: true,
       onExpire: (keys) => {
         console.log(`Cleaned ${keys.length} expired items`);
       }
     }
   });
   ```

## Referencia de la API {#api-reference}

### Clase TTLManager {#ttlmanager-class}

```typescript
class TTLManager {
  constructor(config?: TTLConfig);
  
  // Calculate expiration timestamp
  calculateExpiration(options?: StorageOptions): number | undefined;
  
  // Check if value is expired
  isExpired(value: StorageValue): boolean;
  
  // Start automatic cleanup
  startAutoCleanup(
    getKeys: () => Promise<string[]>,
    getItem: (key: string) => Promise<StorageValue | null>,
    removeItem: (key: string) => Promise<void>
  ): void;
  
  // Stop automatic cleanup
  stopAutoCleanup(): void;
  
  // Perform a cleanup sweep of expired items; resolves with the removed items
  cleanup(
    getKeys: () => Promise<string[]>,
    getItem: (key: string) => Promise<StorageValue | null>,
    removeItem: (key: string) => Promise<void>
  ): Promise<ExpiredItem[]>;
}
```

## Ejemplos {#examples}

### Carrito de compras con TTL {#shopping-cart-with-ttl}

```typescript
// Cart expires after 1 hour of inactivity
await storage.set('shopping-cart', cartItems, {
  ttl: 3600000,
  sliding: true,
  tags: ['cart', 'user-123']
});
```

### Caché de respuestas de una API {#api-response-caching}

```typescript
// Cache API responses with different TTLs
await storage.set(`api-${endpoint}`, response, {
  ttl: endpoint.includes('/static') ? 86400000 : 300000
});
```

### Gestión de sesiones {#session-management}

```typescript
// Session with absolute expiration
const sessionEnd = Date.now() + (8 * 3600000); // 8 hours
await storage.set('user-session', session, {
  expireAt: sessionEnd,
  encrypt: true
});
```

## Solución de problemas {#troubleshooting}

### Los elementos no vencen {#items-not-expiring}

1. Comprueba que la limpieza automática esté activada
2. Verifica que los valores de TTL estén en milisegundos
3. Usa un intervalo de limpieza razonable
4. Lee la clave: un valor vencido devuelve `null` aunque el barrido no se haya ejecutado

### Problemas de rendimiento {#performance-issues}

1. Aumenta el intervalo de limpieza
2. Reduce el tamaño del lote
3. Guarda los datos grandes y de corta vida en su propia instancia

### Uso de memoria {#memory-usage}

1. Reduce el intervalo de limpieza
2. Reduce los valores de TTL
3. Ejecuta la limpieza a mano
4. Vigila el tamaño del almacenamiento

## Funciones relacionadas {#related-features}

- [Cifrado](./encryption.md): almacenamiento seguro con cifrado
- [Compresión](./compression.md): reduce el tamaño guardado
- [Sincronización](./sync.md): sincronización entre pestañas
- [Consultas](./query.md): consulta los datos guardados
