---
description: "Exemplos de configuração do Strata Storage: chamadas básica e completa de defineStorage(), ajustes por ambiente e plataforma e várias instâncias."
---

# Exemplos de configuração

Use `defineStorage()` para uma instância pronta para a web. Ela registra os adaptadores web padrão e se inicializa na primeira operação.

## Configuração básica {#basic-configuration}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  namespace: 'my-app',
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
  debug: { enabled: true, verbosity: 'normal' },
});

await storage.set('theme', 'dark');
```

## Configuração completa {#full-configuration}

```typescript
const storage = defineStorage({
  namespace: 'my-app',
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
  adapters: {
    indexedDB: { dbName: 'MyAppDB', version: 1 },
    localStorage: { prefix: 'myapp:' },
  },
  compression: { enabled: true, threshold: 1024, algorithm: 'lz' },
  ttl: { cleanupInterval: 60_000, defaultTTL: 3_600_000 },
  sync: { enabled: true, storages: ['localStorage', 'indexedDB'], conflictResolution: 'latest' },
  debug: { enabled: true, verbosity: 'normal' },
});
```

`debug` recebe um objeto. `StrataConfig` não tem callback `onLog`. Hoje a compressão aceita o algoritmo `'lz'` incluído.

## Configuração conforme o ambiente {#environment-based-configuration}

```typescript
const isDevelopment = import.meta.env.DEV;
const storage = defineStorage({
  namespace: isDevelopment ? 'app-dev' : 'app',
  defaultStorages: isDevelopment
    ? ['memory', 'localStorage']
    : ['indexedDB', 'localStorage', 'memory'],
  debug: { enabled: isDevelopment },
});
```

Mantenha as senhas de criptografia fora do código-fonte e dos arquivos de configuração. Passe à operação uma senha fornecida pelo usuário quando precisar de criptografia:

```typescript
const encryptedStorage = defineStorage({ encryption: { enabled: true } });
await encryptedStorage.set('private-draft', draft, {
  encrypt: true,
  encryptionPassword: password,
});
```

## Configuração por plataforma {#platform-specific-configuration}

```typescript
import { Capacitor } from '@capacitor/core';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const native = Capacitor.isNativePlatform();
const storage = defineStorage({
  namespace: 'cross-platform-app',
  defaultStorages: native
    ? ['sqlite', 'preferences', 'memory']
    : ['indexedDB', 'localStorage', 'memory'],
});
if (native) await registerCapacitorAdapters(storage);
```

Os adaptadores nativos são registrados à parte. `adapters.sqlite` aceita `filename`; o construtor de baixo nível `SqliteAdapter` aceita `database` e `table` para armazenamentos separados. `adapters.secure` e `adapters.preferences` aceitam booleanos, não opções de biometria, iCloud ou App Group.

## Configuração por feature flags {#feature-flags-configuration}

```typescript
const storage = defineStorage({
  compression: enableCompression ? { enabled: true, threshold: 1024 } : undefined,
  ttl: enableExpiry ? { defaultTTL: 3_600_000 } : undefined,
});
```

## Configuração com várias instâncias {#multi-instance-configuration}

```typescript
const userStorage = defineStorage({ namespace: 'user-data' });
const cacheStorage = defineStorage({
  namespace: 'cache',
  defaultStorages: ['memory', 'localStorage'],
  ttl: { defaultTTL: 300_000 },
});
```

Os namespaces isolam chaves lógicas. Não criam object stores separados no IndexedDB nem tabelas SQLite.

## Veja também {#see-also}

- [Guia de configuração](../configuration.md)
- [Referência da API](../api/core/strata.md)
- [Guia da plataforma web](../guides/platforms/web.md)
