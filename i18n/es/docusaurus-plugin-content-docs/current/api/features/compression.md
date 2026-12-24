---
description: "La API de compresión de Strata Storage: el códec LZ incluido, la compresión global y por llamada, CompressionConfig y su umbral, y los métodos que la usan."
---

# API de compresión

Compresión automática de datos para reducir el espacio que ocupan.

## Resumen {#overview}

Strata Storage incluye compresión con una implementación en JavaScript puro del algoritmo LZ-string. Reduce lo que ocupan en el almacenamiento los objetos grandes.

## Configuración {#configuration}

### Compresión global {#global-compression}

Activa la compresión para todos los datos:

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 1024 // Only compress data larger than 1KB
  }
});

// All large objects are now automatically compressed
await storage.set('largeData', bigObject);
```

### Compresión por operación {#per-operation-compression}

Comprime valores concretos:

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ compression: { enabled: true } });

// Skip compression for a specific value.
await storage.set('small', 'value', { compress: false });

// Allow compression for a specific value when it reduces size.
await storage.set('large', bigObject, {
  compress: true
});
```

El indicador por operación controla un compresor ya configurado. `compress: true` en una instancia sin `compression.enabled: true` no inicializa ninguno.

## Referencia de la API {#api-reference}

### CompressionConfig {#compressionconfig}

Opciones de configuración de la compresión:

```typescript
interface CompressionConfig {
  enabled?: boolean; // Enable/disable compression
  threshold?: number; // Minimum size in bytes to compress (default: 1024)
  algorithm?: 'lz'; // Compression algorithm (only the bundled zero-dependency LZ codec is implemented)
}
```

### SetOptions.compress {#setoptionscompress}

Indicador de compresión por operación:

```typescript
interface SetOptions {
  compress?: boolean; // Override global compression setting
  // ... other options
}
```

## Métodos {#methods}

### Compresión y descompresión automáticas {#automatic-compressiondecompression}

La compresión y la descompresión ocurren solas:

```typescript
// Data is compressed when stored
await storage.set('data', largeObject, { compress: true });

// Data is decompressed when retrieved
const data = await storage.get('data'); // Returns original object
```

### Compresión manual {#manual-compression}

Usa directamente la clase exportada `CompressionManager`. Sus métodos `compress`/`decompress` son asíncronos; `compress()` devuelve un objeto `CompressedData`, o el valor original cuando está por debajo del umbral o no se haría más pequeño:

```typescript
import { CompressionManager } from 'strata-storage';

const manager = new CompressionManager({ threshold: 1024 });
const data = 'Large string data...'.repeat(1000);

// Compress -> CompressedData | original value
const compressed = await manager.compress(data);

if (manager.isCompressedData(compressed)) {
  console.log(`Original: ${compressed.originalSize} bytes`);
  console.log(`Compressed: ${compressed.compressedSize} bytes`);

  // Decompress -> original value
  const decompressed = await manager.decompress(compressed);
  console.log(decompressed === data); // true
}
```

### Ver el resultado de la compresión {#inspect-compression-results}

`CompressionManager` informa si un valor se comprimió y cuánto:

```typescript
import { CompressionManager } from 'strata-storage';

const manager = new CompressionManager({ threshold: 1024 });
const result = await manager.compress(largeObject);

if (manager.isCompressedData(result)) {
  console.log(result.originalSize); // Size before compression (bytes)
  console.log(result.compressedSize); // Size after compression (bytes)
  console.log(manager.getCompressionRatio(result)); // e.g. 0.3
  console.log(manager.getSavingsPercentage(result)); // e.g. 70
}
```

## Ejemplos {#examples}

### Compresión básica {#basic-compression}

```typescript
const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 1024 // Compress data > 1KB
  }
});

// Small data - not compressed
await storage.set('small', 'Hello'); // 5 bytes, not compressed

// Large data - compressed
await storage.set('large', 'x'.repeat(2000), {
  compress: true
}); // 2000 bytes, compressed
```

### Compresión selectiva {#selective-compression}

```typescript
const storage = defineStorage({ compression: { enabled: true } });

// Skip a small value deliberately.
await storage.set('config', { theme: 'dark', lang: 'en' }, { compress: false });

// Ask the configured compressor to examine larger values.
await storage.set('article', longArticleText, { compress: true });
await storage.set('logs', largeLogArray, { compress: true });
```

El compresor puede dejar un valor sin comprimir cuando la compresión no reduciría su tamaño.

### Compresión con cifrado {#compression-with-encryption}

Cuando ambos están configurados, la compresión se ejecuta antes que el cifrado. Proporciona la contraseña en tiempo de ejecución, desde la autenticación de tu aplicación o un secreto que escriba la persona; no la incluyas en un bundle de navegador ni la guardes junto al valor cifrado.

```typescript
function createPrivateStorage(encryptionPassword: string) {
  return defineStorage({
    compression: { enabled: true, threshold: 512 },
    encryption: { enabled: true, password: encryptionPassword },
  });
}
```

### Elegir un umbral {#choosing-a-threshold}

El umbral se elige al crear la instancia de almacenamiento. Prueba valores representativos en tus dispositivos de destino y define un umbral que evite comprimir escrituras pequeñas. `navigator.storage.estimate()` informa del espacio estimado de un origen; no establece una capacidad fiable de `localStorage` ni un umbral de compresión ideal.

### Medir la compresión {#compression-measurement}

Mide un valor representativo con el gestor exportado. Esto informa del resultado del códec con esa muestra; no mide la escritura completa del adaptador ni todos los valores que guarda una instancia.

```typescript
import { CompressionManager } from 'strata-storage';

const sample = { entries: Array.from({ length: 100 }, () => 'repeated text') };
const compressor = new CompressionManager({ threshold: 1024 });
const start = performance.now();
const result = await compressor.compress(sample);
const elapsedMs = performance.now() - start;

if (compressor.isCompressedData(result)) {
  console.log({
    originalBytes: result.originalSize,
    compressedBytes: result.compressedSize,
    elapsedMs,
  });
} else {
  console.log({ compressed: false, elapsedMs });
}
```

## Consideraciones de rendimiento {#performance-considerations}

### Cuándo usar la compresión {#when-to-use-compression}

**✅ Buenos candidatos para comprimir:**
- Contenido de texto (artículos, registros, cadenas JSON)
- Datos repetitivos
- Arreglos grandes con elementos parecidos
- Datos codificados en Base64

**❌ Malos candidatos para comprimir:**
- Datos ya comprimidos (imágenes, videos)
- Datos cifrados (sin patrones que comprimir)
- Datos muy pequeños (<1KB, no compensa)
- Datos muy aleatorios

### Efecto de la compresión {#compression-impact}

La proporción y el tiempo de compresión dependen de los datos y del dispositivo. Mide con tus valores reales en las plataformas que admites. El texto repetitivo suele comprimirse bien; las imágenes ya comprimidas y los bytes aleatorios, no. El compresor incluido no promete una reducción ni una latencia fijas.

## Buenas prácticas {#best-practices}

### 1. Define un umbral adecuado {#1-set-appropriate-threshold}

Define un umbral para los tamaños de valor que escribes de verdad. Un umbral muy bajo gasta tiempo en revisar valores pequeños aunque el compresor decida dejarlos como están.

```typescript
const storage = defineStorage({
  compression: { enabled: true, threshold: 1024 }
});
```

### 2. Combínala con el adaptador adecuado {#2-combine-with-right-storage-adapter}

```typescript
// Skip compression when the value is already small enough for your use case.
await storage.set('largeData', data, {
  storage: 'indexedDB',
  compress: false
});

// Compression can reduce repetitive values before a browser storage write.
await storage.set('largeData', data, {
  storage: 'localStorage',
  compress: true
});
```

### 3. No comprimas datos ya comprimidos {#3-dont-compress-already-compressed-data}

```typescript
// ❌ BAD - Double compression
const imageBase64 = '...'; // Already compressed
await storage.set('image', imageBase64, { compress: true });

// ✅ GOOD - Skip compression
await storage.set('image', imageBase64, { compress: false });
```

## Manejo de errores {#error-handling}

```typescript
import { CompressionError } from 'strata-storage';

try {
  await storage.set('data', largeData, { compress: true });
} catch (error) {
  if (error instanceof CompressionError) {
    console.error('Compression failed:', error.message);
    // Fallback: Store without compression
    await storage.set('data', largeData, { compress: false });
  }
}
```

## Ver también {#see-also}

- [API de cifrado](./encryption.md)
- [API de TTL](./ttl.md)
- [Adaptadores de almacenamiento](../adapters/README.md)
