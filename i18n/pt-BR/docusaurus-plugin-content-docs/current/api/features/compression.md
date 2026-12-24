---
description: "A API de compressão do Strata Storage: o codec LZ incluído, a compressão global e por chamada, CompressionConfig com seu limite e os métodos que a aplicam."
---

# API de compressão

Compressão automática de dados para ocupar menos espaço de armazenamento.

## Visão geral {#overview}

O Strata Storage inclui uma compressão própria, com uma implementação do algoritmo LZ-string em JavaScript puro. Ela reduz o espaço ocupado por objetos grandes e continua rápida.

## Configuração {#configuration}

### Compressão global {#global-compression}

Ative a compressão para todos os dados:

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

### Compressão por operação {#per-operation-compression}

Comprima valores específicos:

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

A opção por operação controla um compressor já configurado. `compress: true` em uma instância sem `compression.enabled: true` não inicializa nenhum.

## Referência da API {#api-reference}

### CompressionConfig {#compressionconfig}

As opções de configuração da compressão:

```typescript
interface CompressionConfig {
  enabled?: boolean; // Enable/disable compression
  threshold?: number; // Minimum size in bytes to compress (default: 1024)
  algorithm?: 'lz'; // Compression algorithm (only the bundled zero-dependency LZ codec is implemented)
}
```

### SetOptions.compress {#setoptionscompress}

A opção de compressão por operação:

```typescript
interface SetOptions {
  compress?: boolean; // Override global compression setting
  // ... other options
}
```

## Métodos {#methods}

### Compressão e descompressão automáticas {#automatic-compressiondecompression}

Comprimir e descomprimir acontecem automaticamente:

```typescript
// Data is compressed when stored
await storage.set('data', largeObject, { compress: true });

// Data is decompressed when retrieved
const data = await storage.get('data'); // Returns original object
```

### Compressão manual {#manual-compression}

Use diretamente a classe exportada `CompressionManager`. Seus métodos `compress`/`decompress` são assíncronos; `compress()` retorna um objeto `CompressedData`, ou o valor original quando ele está abaixo do limite ou não diminuiria de tamanho:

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

### Examinar os resultados da compressão {#inspect-compression-results}

`CompressionManager` informa se um valor foi comprimido e quanto:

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

## Exemplos {#examples}

### Compressão básica {#basic-compression}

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

### Compressão seletiva {#selective-compression}

```typescript
const storage = defineStorage({ compression: { enabled: true } });

// Skip a small value deliberately.
await storage.set('config', { theme: 'dark', lang: 'en' }, { compress: false });

// Ask the configured compressor to examine larger values.
await storage.set('article', longArticleText, { compress: true });
await storage.set('logs', largeLogArray, { compress: true });
```

O compressor pode manter um valor sem compressão quando comprimir não reduziria o tamanho.

### Compressão com criptografia {#compression-with-encryption}

Quando as duas estão configuradas, a compressão roda antes da criptografia. Forneça a senha em tempo de execução, pela autenticação do seu app ou por um segredo digitado pelo usuário; não a embuta em um bundle de navegador nem a guarde ao lado do valor criptografado.

```typescript
function createPrivateStorage(encryptionPassword: string) {
  return defineStorage({
    compression: { enabled: true, threshold: 512 },
    encryption: { enabled: true, password: encryptionPassword },
  });
}
```

### Escolher um limite {#choosing-a-threshold}

O limite é definido quando a instância é criada. Teste valores representativos nos dispositivos de destino e escolha um limite que evite comprimir gravações pequenas. `navigator.storage.estimate()` informa o espaço estimado de uma origem; não determina uma capacidade confiável do `localStorage` nem um limite ideal de compressão.

### Medir a compressão {#compression-measurement}

Meça um valor representativo com o gerenciador exportado. Ele mostra o resultado do codec para aquela amostra; não mede a gravação completa do adaptador nem todos os valores armazenados por uma instância.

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

## Considerações de desempenho {#performance-considerations}

### Quando usar compressão {#when-to-use-compression}

**✅ Bons candidatos à compressão:**
- Conteúdo de texto (artigos, logs, strings JSON)
- Dados repetitivos
- Arrays grandes com itens parecidos
- Dados codificados em Base64

**❌ Maus candidatos à compressão:**
- Dados já comprimidos (imagens, vídeos)
- Dados criptografados (sem padrões para comprimir)
- Dados muito pequenos (<1KB, não vale o custo)
- Dados muito aleatórios

### Efeito da compressão {#compression-impact}

A taxa e o tempo de compressão dependem dos dados e do dispositivo. Meça com os seus valores reais nas plataformas que você atende. Texto repetitivo costuma comprimir bem; imagens já comprimidas e bytes aleatórios, em geral, não. O compressor incluído não promete uma redução nem uma latência fixas.

## Boas práticas {#best-practices}

### 1. Definir um limite adequado {#1-set-appropriate-threshold}

Defina um limite para o tamanho dos valores que você realmente grava. Um limite muito baixo gasta tempo examinando valores pequenos, mesmo quando o compressor decide deixá-los como estão.

```typescript
const storage = defineStorage({
  compression: { enabled: true, threshold: 1024 }
});
```

### 2. Combinar com o adaptador certo {#2-combine-with-right-storage-adapter}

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

### 3. Não comprimir dados já comprimidos {#3-dont-compress-already-compressed-data}

```typescript
// ❌ BAD - Double compression
const imageBase64 = '...'; // Already compressed
await storage.set('image', imageBase64, { compress: true });

// ✅ GOOD - Skip compression
await storage.set('image', imageBase64, { compress: false });
```

## Tratamento de erros {#error-handling}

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

## Veja também {#see-also}

- [API de criptografia](./encryption.md)
- [API de TTL](./ttl.md)
- [Adaptadores de armazenamento](../adapters/README.md)
