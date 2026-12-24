---
description: "L’API de compression de Strata Storage : le codec LZ inclus, la compression globale ou par appel, CompressionConfig, son seuil et les méthodes concernées."
---

# API de compression

Une compression automatique des données, pour réduire la place prise et améliorer les performances.

## Vue d’ensemble {#overview}

Strata Storage inclut une compression en pur JavaScript, basée sur l’algorithme LZ-string. Elle réduit la place des gros objets tout en restant rapide.

## Configuration {#configuration}

### Compression globale {#global-compression}

Activez la compression pour toutes les données :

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

### Compression par opération {#per-operation-compression}

Compressez des valeurs précises :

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

L’option par opération commande un compresseur déjà configuré. `compress: true` sur une instance sans `compression.enabled: true` n’en crée pas un.

## Référence de l’API {#api-reference}

### CompressionConfig {#compressionconfig}

Les options de configuration de la compression :

```typescript
interface CompressionConfig {
  enabled?: boolean; // Enable/disable compression
  threshold?: number; // Minimum size in bytes to compress (default: 1024)
  algorithm?: 'lz'; // Compression algorithm (only the bundled zero-dependency LZ codec is implemented)
}
```

### SetOptions.compress {#setoptionscompress}

L’option de compression par opération :

```typescript
interface SetOptions {
  compress?: boolean; // Override global compression setting
  // ... other options
}
```

## Méthodes {#methods}

### Compression et décompression automatiques {#automatic-compressiondecompression}

La compression et la décompression se font toutes seules :

```typescript
// Data is compressed when stored
await storage.set('data', largeObject, { compress: true });

// Data is decompressed when retrieved
const data = await storage.get('data'); // Returns original object
```

### Compression manuelle {#manual-compression}

Utilisez directement la classe `CompressionManager` exportée. Ses méthodes `compress`/`decompress` sont asynchrones ; `compress()` renvoie un objet `CompressedData`, ou la valeur d’origine si elle est sous le seuil ou ne deviendrait pas plus petite :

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

### Examiner le résultat de la compression {#inspect-compression-results}

`CompressionManager` indique si une valeur a été compressée et de combien :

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

## Exemples {#examples}

### Compression simple {#basic-compression}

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

### Compression sélective {#selective-compression}

```typescript
const storage = defineStorage({ compression: { enabled: true } });

// Skip a small value deliberately.
await storage.set('config', { theme: 'dark', lang: 'en' }, { compress: false });

// Ask the configured compressor to examine larger values.
await storage.set('article', longArticleText, { compress: true });
await storage.set('logs', largeLogArray, { compress: true });
```

Le compresseur peut laisser une entrée non compressée quand la compression ne réduirait pas sa taille.

### Compression avec chiffrement {#compression-with-encryption}

La compression passe avant le chiffrement quand les deux sont configurés. Fournissez le mot de passe à l’exécution, depuis l’authentification de votre application ou un secret saisi par l’utilisateur ; ne l’incluez pas dans un bundle de navigateur et ne le stockez pas à côté de la valeur chiffrée.

```typescript
function createPrivateStorage(encryptionPassword: string) {
  return defineStorage({
    compression: { enabled: true, threshold: 512 },
    encryption: { enabled: true, password: encryptionPassword },
  });
}
```

### Choisir un seuil {#choosing-a-threshold}

Le seuil est choisi à la création de l’instance de stockage. Testez des valeurs représentatives sur vos appareils cibles et fixez un seuil qui évite de compresser les petites écritures. `navigator.storage.estimate()` indique le budget de stockage estimé d’une origine ; il n’établit ni une capacité fiable de `localStorage` ni un seuil de compression idéal.

### Mesurer la compression {#compression-measurement}

Mesurez une valeur représentative avec la classe exportée. Vous obtenez le résultat du codec pour cet échantillon ; ce n’est pas une mesure de l’écriture complète de l’adaptateur ni de toutes les valeurs d’une instance.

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

## Performances {#performance-considerations}

### Quand utiliser la compression {#when-to-use-compression}

**✅ Bons candidats :**
- Du texte (articles, journaux, chaînes JSON)
- Des données répétitives
- De grands tableaux d’éléments semblables
- Des données encodées en Base64

**❌ Mauvais candidats :**
- Des données déjà compressées (images, vidéos)
- Des données chiffrées (aucun motif à compresser)
- De très petites données (<1 Ko, le surcoût n’en vaut pas la peine)
- Des données très aléatoires

### Effet de la compression {#compression-impact}

Le taux et la durée dépendent de l’entrée et de l’appareil. Mesurez avec vos vraies valeurs sur les plateformes que vous prenez en charge. Un texte répétitif se compresse souvent bien ; des images déjà compressées ou des octets aléatoires, rarement. Le compresseur inclus ne promet ni réduction ni latence fixes.

## Bonnes pratiques {#best-practices}

### 1. Fixer un seuil adapté {#1-set-appropriate-threshold}

Fixez un seuil selon la taille des valeurs que vous écrivez vraiment. Un seuil très bas passe du temps à examiner de petites valeurs, même quand le compresseur décide de les laisser telles quelles.

```typescript
const storage = defineStorage({
  compression: { enabled: true, threshold: 1024 }
});
```

### 2. L’associer au bon adaptateur de stockage {#2-combine-with-right-storage-adapter}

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

### 3. Ne pas recompresser des données déjà compressées {#3-dont-compress-already-compressed-data}

```typescript
// ❌ BAD - Double compression
const imageBase64 = '...'; // Already compressed
await storage.set('image', imageBase64, { compress: true });

// ✅ GOOD - Skip compression
await storage.set('image', imageBase64, { compress: false });
```

## Traitement des erreurs {#error-handling}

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

## Voir aussi {#see-also}

- [API de chiffrement](./encryption.md)
- [API du TTL](./ttl.md)
- [Adaptateurs de stockage](../adapters/README.md)
