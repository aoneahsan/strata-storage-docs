---
description: "Exemplos de compressão do Strata Storage: ative o codec LZ incluído na instância, comprima acima de um limite ou por chamada e veja quanto você economiza."
---

# Exemplos de compressão

O codec LZ incluído no Strata roda quando a instância tem `compression.enabled: true`. Uma opção `compress: true` em uma instância não configurada não inicializa o compressor.

## Compressão básica {#basic-compression}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ compression: { enabled: true } });
await storage.set('large-dataset', largeData, { compress: true });
const restored = await storage.get('large-dataset');
```

Compressão e descompressão usam a API assíncrona.

## Compressão automática {#automatic-compression}

```typescript
const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 1024,
    algorithm: 'lz',
  },
});

await storage.set('user-list', largeUserArray);
await storage.set('small-config', { theme: 'dark' });
```

O limite configurado decide se os dados são grandes o bastante para comprimir. A compressão pode não reduzir o tamanho de todos os valores.

## Compressão seletiva {#selective-compression}

```typescript
const storage = defineStorage({ compression: { enabled: true } });

await storage.set('api-response', jsonData, { compress: true });
await storage.set('small-config', { theme: 'dark' }, { compress: false });
```

Para combinar compressão e criptografia, ative os dois recursos na instância e forneça uma senha de criptografia. O Strata comprime antes de criptografar:

```typescript
const storage = defineStorage({
  compression: { enabled: true },
  encryption: { enabled: true },
});

await storage.set('private-draft', draft, {
  compress: true,
  encrypt: true,
  encryptionPassword: password,
});
```

## Estatísticas de compressão {#compression-stats}

`CompressionManager.compress()` retorna o resultado da compressão do valor que você passa; não informa um total de bytes economizados em todo o banco. Meça uma entrada representativa e o conteúdo realmente armazenado se o seu app precisar comparar tamanhos.

## Compressão condicional {#conditional-compression}

```typescript
const storage = defineStorage({ compression: { enabled: true } });
const shouldCompress = JSON.stringify(value).length >= 1024;
await storage.set('result', value, { compress: shouldCompress });
```

## Compressão em massa {#bulk-compression}

Regravar todas as chaves existentes muda a representação armazenada e os metadados de expiração. Migre um conjunto limitado e conhecido de chaves só depois de testar leitura, gravação e nova leitura, além das exigências de TTL.

## Veja também {#see-also}

- [Guia de compressão](../guides/features/compression.md)
- [Configuração](./configuration.md)
