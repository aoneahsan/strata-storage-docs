---
description: "Ejemplos de compresión en Strata Storage: activa el códec LZ incluido, comprime de forma automática desde un umbral o por llamada y mira cuánto ahorras."
---

# Ejemplos de compresión

El códec LZ incluido en Strata funciona cuando la instancia tiene `compression.enabled: true`. Una opción `compress: true` en una instancia sin configurar no inicializa el compresor.

## Compresión básica {#basic-compression}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ compression: { enabled: true } });
await storage.set('large-dataset', largeData, { compress: true });
const restored = await storage.get('large-dataset');
```

La compresión y la descompresión usan la API asíncrona.

## Compresión automática {#automatic-compression}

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

El umbral configurado decide si los datos son lo bastante grandes para comprimirlos. La compresión no siempre reduce el tamaño de un valor.

## Compresión selectiva {#selective-compression}

```typescript
const storage = defineStorage({ compression: { enabled: true } });

await storage.set('api-response', jsonData, { compress: true });
await storage.set('small-config', { theme: 'dark' }, { compress: false });
```

Para combinar compresión y cifrado, activa ambas funciones en la instancia y proporciona una contraseña de cifrado. Strata comprime antes de cifrar:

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

## Estadísticas de compresión {#compression-stats}

`CompressionManager.compress()` devuelve el resultado de comprimir el valor que le pasas; no informa un total de bytes ahorrados en toda la base de datos. Mide una entrada representativa y el contenido que se guarda de verdad si tu aplicación necesita comparar tamaños.

## Compresión condicional {#conditional-compression}

```typescript
const storage = defineStorage({ compression: { enabled: true } });
const shouldCompress = JSON.stringify(value).length >= 1024;
await storage.set('result', value, { compress: shouldCompress });
```

## Compresión en bloque {#bulk-compression}

Reescribir todas las claves existentes cambia su representación guardada y sus metadatos de vencimiento. Migra un conjunto de claves acotado y conocido solo después de probar leer, escribir y volver a leer, junto con los requisitos de TTL que tengas.

## Ver también {#see-also}

- [Guía de compresión](../guides/features/compression.md)
- [Configuración](./configuration.md)
