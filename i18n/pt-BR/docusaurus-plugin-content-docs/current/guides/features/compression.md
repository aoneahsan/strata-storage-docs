---
description: "Um guia da compressão do Strata Storage: início rápido, configuração, compressão automática e manual, detecção de valores comprimidos e quando comprimir."
---

# Guia de compressão

Como usar os recursos de compressão do Strata Storage para economizar espaço.

## Visão geral {#overview}

O Strata Storage inclui compressão LZ-string para reduzir automaticamente o espaço ocupado por dados grandes.

## Início rápido {#quick-start}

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

## Configuração {#configuration}

```typescript
interface CompressionConfig {
  enabled?: boolean;      // Enable by default
  algorithm?: 'lz';       // Compression algorithm
  threshold?: number;     // Size threshold in bytes (1024)
}
```

## Exemplos de uso {#usage-examples}

### Compressão automática {#automatic-compression}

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

### Compressão manual {#manual-compression}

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

### Detecção da compressão {#compression-detection}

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

## Estratégias de compressão {#compression-strategies}

### 1. Compressão seletiva {#1-selective-compression}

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

### 2. Compressão por tipo {#2-type-based-compression}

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

### 3. Compressão + criptografia {#3-compression--encryption}

```typescript
// Compress before encryption for better security
await storage.set('sensitive_data', largeData, {
  compress: true,  // First compress
  encrypt: true    // Then encrypt
});
// Order: Original → Compressed → Encrypted → Stored
```

## Considerações de desempenho {#performance-considerations}

### Custo da compressão {#compression-overhead}

O tempo de compressão depende do valor e do dispositivo. Meça a sua própria carga; o codec pula valores abaixo do limite configurado e guarda o original quando a compressão não reduziria o tamanho.

### Quando usar compressão {#when-to-use-compression}

✅ **Bom para:**
- Dados JSON com estrutura repetitiva
- Conteúdo de texto (logs, documentos)
- Dados CSV ou tabulares
- Objetos de configuração grandes

❌ **Evite para:**
- Dados já comprimidos (imagens, vídeos, zip)
- Dados pequenos (<1KB)
- Dados binários
- Dados acessados com frequência (custo de CPU)

## Notas por plataforma {#platform-specific-notes}

### Limites do navegador {#web-browser-limits}

```typescript
// Browser storage quotas vary; compression can reduce stored text size.
const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 500 // Lower threshold for web
  }
});
```

### Otimização em celulares {#mobile-optimization}

```typescript
// Balance compression with battery usage
const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 10000 // Higher threshold on mobile
  }
});
```

Registre os adaptadores Capacitor antes de escolher um armazenamento nativo em um dispositivo.

## Acompanhar a compressão {#monitoring-compression}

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

## Boas práticas {#best-practices}

1. **Defina limites adequados**: não comprima dados minúsculos
2. **Teste as taxas de compressão**: meça o ganho real
3. **Considere o padrão de acesso**: acesso frequente = menos compressão
4. **Combine com outros recursos**: compressão + TTL para caches
5. **Acompanhe o desempenho**: observe o custo da compressão

## Solução de problemas {#troubleshooting}

### A compressão não funciona {#compression-not-working}

```typescript
// Debug compression
const storage = defineStorage({
  compression: { enabled: true },
  debug: { enabled: true, verbosity: 'verbose' }
});
```

### Dados corrompidos {#data-corruption}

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

## Veja também {#see-also}

- [Referência da API: compressão](../../api/features/compression.md)
- [Adaptadores de armazenamento](../../api/adapters/README.md)
