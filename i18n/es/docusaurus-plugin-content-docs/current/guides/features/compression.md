---
description: "Una guía de la compresión en Strata Storage: inicio rápido, configuración, compresión automática y manual, detección de valores comprimidos y cuándo usarla."
---

# Guía de compresión

Cómo usar la compresión de Strata Storage para ahorrar espacio de almacenamiento.

## Resumen {#overview}

Strata Storage incluye compresión LZ-string para reducir automáticamente lo que ocupan los datos grandes.

## Inicio rápido {#quick-start}

```typescript
import { defineStorage } from 'strata-storage';

// Enable compression globally
const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 1024 // Compress data > 1KB
  }
});

// Or per operation
await storage.set('large_data', data, {
  compress: true
});
```

## Configuración {#configuration}

```typescript
interface CompressionConfig {
  enabled?: boolean;      // Enable by default
  algorithm?: 'lz';       // Compression algorithm
  threshold?: number;     // Size threshold in bytes (1024)
}
```

## Ejemplos de uso {#usage-examples}

### Compresión automática {#automatic-compression}

```typescript
// Automatically compress large data
const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 5000 // 5KB
  }
});

// This will be compressed if > 5KB
await storage.set('dataset', largeDataset);
```

### Compresión manual {#manual-compression}

```typescript
// Force compression regardless of size
await storage.set('data', smallData, {
  compress: true
});

// Disable compression for specific data
await storage.set('already_compressed', zipFile, {
  compress: false
});
```

### Detectar la compresión {#compression-detection}

```typescript
import { CompressionManager } from 'strata-storage';

// Measure how a value compresses with the CompressionManager
const compression = new CompressionManager({ threshold: 1024 });
const result = await compression.compress(value);

if (compression.isCompressedData(result)) {
  console.log('Original size:', result.originalSize);
  console.log('Compressed size:', result.compressedSize);
  console.log('Savings %:', compression.getSavingsPercentage(result));
}
```

## Estrategias de compresión {#compression-strategies}

### 1. Compresión selectiva {#1-selective-compression}

```typescript
class SmartCompression {
  async store(key: string, value: unknown) {
    const serialized = JSON.stringify(value);
    const shouldCompress = this.shouldCompress(serialized);
    
    await storage.set(key, value, {
      compress: shouldCompress
    });
  }
  
  shouldCompress(data: string): boolean {
    // Don't compress already compressed formats
    if (this.isCompressed(data)) return false;
    
    // Check compression ratio
    const ratio = this.estimateCompressionRatio(data);
    return ratio > 0.3; // 30% reduction
  }
}
```

### 2. Compresión según el tipo {#2-type-based-compression}

```typescript
// Compress specific data types
async function storeWithCompression(key: string, value: unknown) {
  const options: StorageOptions = {};
  
  if (typeof value === 'string' && value.length > 1000) {
    options.compress = true;
  } else if (Array.isArray(value) && value.length > 100) {
    options.compress = true;
  } else if (value instanceof ArrayBuffer) {
    options.compress = false; // Binary data
  }
  
  await storage.set(key, value, options);
}
```

### 3. Compresión + cifrado {#3-compression--encryption}

```typescript
// Compress before encryption for better security
await storage.set('sensitive_data', largeData, {
  compress: true,  // First compress
  encrypt: true    // Then encrypt
});
// Order: Original → Compressed → Encrypted → Stored
```

## Consideraciones de rendimiento {#performance-considerations}

### Costo de la compresión {#compression-overhead}

El tiempo de compresión depende del valor y del dispositivo. Mide tu propia carga de trabajo; el códec omite los valores por debajo del umbral configurado y guarda el original cuando comprimir no reduciría su tamaño.

### Cuándo usar la compresión {#when-to-use-compression}

✅ **Buena para:**
- Datos JSON con estructura repetitiva
- Contenido de texto (registros, documentos)
- Datos CSV o en tablas
- Objetos de configuración grandes

❌ **Evítala con:**
- Datos ya comprimidos (imágenes, videos, zip)
- Datos pequeños (<1KB)
- Datos binarios
- Datos de acceso frecuente (costo de CPU)

## Notas de cada plataforma {#platform-specific-notes}

### Límites de los navegadores web {#web-browser-limits}

```typescript
// Browser storage quotas vary; compression can reduce stored text size.
const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 500 // Lower threshold for web
  }
});
```

### Optimización en móviles {#mobile-optimization}

```typescript
// Balance compression with battery usage
const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 10000 // Higher threshold on mobile
  }
});
```

Registra los adaptadores de Capacitor antes de elegir el almacenamiento nativo en un dispositivo.

## Vigilar la compresión {#monitoring-compression}

```typescript
import { CompressionManager } from 'strata-storage';

class CompressionMonitor {
  private compression = new CompressionManager({ threshold: 1024 });

  async getCompressionStats() {
    const keys = await storage.keys();
    let totalOriginal = 0;
    let totalCompressed = 0;
    
    for (const key of keys) {
      const value = await storage.get(key);
      const result = await this.compression.compress(value);
      if (this.compression.isCompressedData(result)) {
        totalOriginal += result.originalSize;
        totalCompressed += result.compressedSize;
      }
    }
    
    return {
      totalOriginal,
      totalCompressed,
      ratio: totalCompressed / totalOriginal,
      saved: totalOriginal - totalCompressed
    };
  }
}
```

## Buenas prácticas {#best-practices}

1. **Define umbrales adecuados**: no comprimas datos diminutos
2. **Prueba la proporción de compresión**: mide el ahorro real
3. **Ten en cuenta el patrón de acceso**: acceso frecuente = menos compresión
4. **Combínala con otras funciones**: compresión + TTL para cachés
5. **Vigila el rendimiento**: sigue el costo de la compresión

## Solución de problemas {#troubleshooting}

### La compresión no funciona {#compression-not-working}

```typescript
// Debug compression
const storage = defineStorage({
  compression: { enabled: true },
  debug: { enabled: true, verbosity: 'verbose' }
});
```

### Datos dañados {#data-corruption}

```typescript
import { CompressionError } from 'strata-storage';

// Handle compression/decompression errors
try {
  const data = await storage.get('compressed_key');
} catch (error) {
  if (error instanceof CompressionError) {
    console.error('Failed to decompress value:', error.message);
    // Remove or re-write the corrupted entry as needed
    await storage.remove('compressed_key');
  }
}
```

## Ver también {#see-also}

- [Referencia de la API: compresión](../../api/features/compression.md)
- [Adaptadores de almacenamiento](../../api/adapters/README.md)
