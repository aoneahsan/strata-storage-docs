---
description: "Un guide de la compression Strata Storage : démarrage, configuration, compression automatique ou manuelle, détection, et quand compresser."
---

# Guide de la compression

Comment utiliser la compression de Strata Storage pour gagner de la place.

## Vue d’ensemble {#overview}

Strata Storage intègre une compression LZ-string qui réduit automatiquement la taille des données volumineuses.

## Démarrage rapide {#quick-start}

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

## Configuration {#configuration}

```typescript
interface CompressionConfig {
  enabled?: boolean;      // Enable by default
  algorithm?: 'lz';       // Compression algorithm
  threshold?: number;     // Size threshold in bytes (1024)
}
```

## Exemples d’utilisation {#usage-examples}

### Compression automatique {#automatic-compression}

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

### Compression manuelle {#manual-compression}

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

### Détecter la compression {#compression-detection}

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

## Stratégies de compression {#compression-strategies}

### 1. Compression sélective {#1-selective-compression}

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

### 2. Compression selon le type {#2-type-based-compression}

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

### 3. Compression + chiffrement {#3-compression--encryption}

```typescript
// Compress before encryption for better security
await storage.set('sensitive_data', largeData, {
  compress: true,  // First compress
  encrypt: true    // Then encrypt
});
// Order: Original → Compressed → Encrypted → Stored
```

## Performances {#performance-considerations}

### Le coût de la compression {#compression-overhead}

Le temps de compression dépend de la valeur et de l’appareil. Mesurez votre propre usage ; le codec saute les valeurs sous le seuil configuré et stocke l’original quand la compression n’en réduirait pas la taille.

### Quand utiliser la compression {#when-to-use-compression}

✅ **Convient pour :**
- Les données JSON à structure répétitive
- Le texte (journaux, documents)
- Les données CSV ou en tableau
- Les gros objets de configuration

❌ **À éviter pour :**
- Les données déjà compressées (images, vidéos, zip)
- Les petites données (<1 Ko)
- Les données binaires
- Les données lues souvent (coût en calcul)

## Notes par plateforme {#platform-specific-notes}

### Limites des navigateurs {#web-browser-limits}

```typescript
// Browser storage quotas vary; compression can reduce stored text size.
const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 500 // Lower threshold for web
  }
});
```

### Optimisation mobile {#mobile-optimization}

```typescript
// Balance compression with battery usage
const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 10000 // Higher threshold on mobile
  }
});
```

Enregistrez les adaptateurs Capacitor avant de choisir un stockage natif sur un appareil.

## Suivre la compression {#monitoring-compression}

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

## Bonnes pratiques {#best-practices}

1. **Fixez un seuil adapté** : ne compressez pas de toutes petites données
2. **Testez les taux de compression** : mesurez le gain réel
3. **Pensez à la fréquence d’accès** : accès fréquent = moins de compression
4. **Combinez avec d’autres fonctionnalités** : compression + TTL pour les caches
5. **Surveillez la performance** : suivez le coût de la compression

## Dépannage {#troubleshooting}

### La compression ne fonctionne pas {#compression-not-working}

```typescript
// Debug compression
const storage = defineStorage({
  compression: { enabled: true },
  debug: { enabled: true, verbosity: 'verbose' }
});
```

### Données corrompues {#data-corruption}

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

## Voir aussi {#see-also}

- [Référence de l’API : compression](../../api/features/compression.md)
- [Adaptateurs de stockage](../../api/adapters/README.md)
