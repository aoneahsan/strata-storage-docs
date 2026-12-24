---
sidebar_position: 8
description: "Configure o Strata Storage: plataforma, ordem dos armazenamentos, opções de cada adaptador (IndexedDB, web, cookies e SQLite), criptografia, compressão e TTL."
---

# Configuração

O Strata Storage oferece muitas opções de configuração para se ajustar ao que você precisa.

## Visão geral da configuração {#configuration-overview}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  // Platform detection (auto-detected by default)
  platform: 'web', // 'web' | 'ios' | 'android' | 'node'
  
  // Default storage types in order of preference
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
  
  // Storage adapter specific configurations
  adapters: {
    indexedDB: {
      dbName: 'MyAppDB',
      version: 1
    },
    localStorage: {
      prefix: 'myapp_'
    },
    cookies: {
      secure: true,
      sameSite: 'strict'
    }
  },
  
  // Encryption settings
  encryption: {
    enabled: false,
    password: 'your-secure-password',
    algorithm: 'AES-GCM',
    keyLength: 256,
    keyDerivation: 'PBKDF2'
  },
  
  // Compression settings
  compression: {
    enabled: false,
    algorithm: 'lz', // the only supported algorithm
    threshold: 1024  // bytes
  },
  
  // Synchronization settings
  sync: {
    enabled: false,
    storages: ['localStorage'],
    conflictResolution: 'latest'
  },
  
  // Time-to-live settings
  ttl: {
    defaultTTL: 3600000, // 1 hour (ms)
    cleanupInterval: 60000, // 1 minute
    autoCleanup: true
  }
});
```

## Opções de configuração {#configuration-options}

### Platform {#platform}

O Strata detecta a plataforma automaticamente, mas você pode definir outra:

```typescript
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  platform: 'ios' // Force iOS behavior
});
await registerCapacitorAdapters(storage);
```

`platform`, sozinho, não registra os adaptadores nativos. Rode isto em um app Capacitor, em um dispositivo.

**Opções:**
- `'web'` - Ambiente de navegador
- `'ios'` - iOS nativo (Capacitor)
- `'android'` - Android nativo (Capacitor)
- `'node'` - Ambiente Node.js

### Armazenamentos padrão {#default-storages}

Indique a ordem de preferência dos armazenamentos. O Strata usa o primeiro disponível:

```typescript
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: ['sqlite', 'preferences', 'memory']
});
await registerCapacitorAdapters(storage);
```

Registre os adaptadores nativos antes de ler ou gravar em `sqlite` ou `preferences` em um dispositivo.

**Opções web:**
- `'memory'` - Armazenamento em memória
- `'localStorage'` - localStorage do navegador
- `'sessionStorage'` - sessionStorage do navegador
- `'indexedDB'` - Banco de dados IndexedDB
- `'cookies'` - Cookies HTTP
- `'cache'` - Cache API

**Opções móveis:**
- `'preferences'` - Preferências nativas (UserDefaults/SharedPreferences)
- `'sqlite'` - Banco de dados SQLite
- `'secure'` - Keychain (iOS) / criptografia do Android Keystore
- `'filesystem'` - Armazenamento no sistema de arquivos

### Configuração dos adaptadores {#adapter-configuration}

#### IndexedDB {#indexeddb}

```typescript
adapters: {
  indexedDB: {
    dbName: 'MyDatabase',    // Database name
    version: 1               // Database version
  }
}
```

#### LocalStorage/SessionStorage {#localstoragesessionstorage}

```typescript
adapters: {
  localStorage: {
    prefix: 'app_'           // Key prefix
  }
}
```

#### Cookies {#cookies}

```typescript
adapters: {
  cookies: {
    secure: true,            // HTTPS only
    sameSite: 'lax'          // 'strict' | 'lax' | 'none'
  }
}
```

#### SQLite (móvel) {#sqlite-mobile}

```typescript
adapters: {
  sqlite: {
    filename: 'app.db'       // Database file name
  }
}
```

> O SQLite nativo também aceita as opções por chamada `database` / `table` (passadas a `get`/`set`/etc.) para usar vários armazenamentos físicos; veja a referência do adaptador SQLite.

### Configuração da criptografia {#encryption-configuration}

```typescript
encryption: {
  enabled: true,             // Enable/disable encryption
  password: 'secret',        // Encryption password
  algorithm: 'AES-GCM',      // 'AES-GCM' | 'AES-CBC'
  keyLength: 256,            // 128 | 192 | 256
  keyDerivation: 'PBKDF2',   // PBKDF2
  iterations: 600000,        // PBKDF2 iterations (default: 600000, OWASP)
  saltLength: 16             // Salt length in bytes
}
```

### Configuração da compressão {#compression-configuration}

```typescript
compression: {
  enabled: true,            // Enable/disable compression
  algorithm: 'lz',          // only the bundled zero-dependency LZ codec is supported
  threshold: 1024           // Min size to compress (bytes)
}
```

### Configuração da sincronização {#sync-configuration}

```typescript
sync: {
  enabled: true,                // Enable cross-tab sync
  storages: ['localStorage'],   // Storages to sync (cross-tab fallback is localStorage-only)
  conflictResolution: 'latest'  // 'latest' | 'merge' | custom function
}
```

> A sincronização entre abas usa `BroadcastChannel` quando disponível e recorre aos eventos `storage`. Os navegadores só disparam eventos `storage` entre abas para o `localStorage`; o `sessionStorage` é próprio da aba e nunca passa de uma para outra.

### Configuração do TTL {#ttl-configuration}

```typescript
ttl: {
  defaultTTL: 3600000,      // Default TTL in ms (1 hour)
  cleanupInterval: 60000,   // Cleanup sweep interval (ms)
  autoCleanup: true,        // Auto-remove expired items
  batchSize: 100,           // Max items removed per cleanup cycle
  slidingTTL: false,        // Reset TTL on access (instance default)
  onExpire: (keys) => {}    // Callback invoked with expired keys
}
```

## Configuração por ambiente {#environment-specific-configuration}

### Desenvolvimento {#development}

```typescript
const devConfig = {
  encryption: { enabled: false }, // Disable for debugging
  compression: { enabled: false },
  sync: {
    enabled: true
  }
};
```

### Produção {#production}

```typescript
const prodConfig = {
  encryption: { 
    enabled: true,
    password: process.env.STORAGE_KEY 
  },
  compression: { 
    enabled: true,
    threshold: 512 // Aggressive compression
  },
  ttl: {
    autoCleanup: true,
    cleanupInterval: 300000 // 5 minutes
  }
};
```

## Escolha do armazenamento {#storage-selection}

O Strata não usa "estratégias" com nome. Em vez disso, liste em `defaultStorages` os armazenamentos que você quer, por ordem de preferência; o Strata usa o primeiro disponível na plataforma atual:

```typescript
const storage = defineStorage({
  // Try persistent stores first, fall back to memory as a last resort
  defaultStorages: ['indexedDB', 'localStorage', 'memory']
});
```

### `allowInsecureFallback` {#allowinsecurefallback}

`boolean | 'web'`, padrão `false`. Indica se uma instância que lista `secure` pode usar um armazenamento sem criptografia quando o criptografado falta. Com o valor padrão, ela lança um erro. `'web'` permite essa alternativa só nos navegadores.

```typescript
defineStorage({
  defaultStorages: ['secure', 'localStorage'],
  allowInsecureFallback: 'web',
});
```

:::danger `defaultStorages` não é uma lista de registro
É a ordem de preferência para escolher o adaptador **padrão** e a ordem das alternativas quando um deles não pode ser usado. `keys()`, `clear()` e `size()` sem `storage` explícito abrangem todos os adaptadores registrados; `subscribe()` escuta os adaptadores registrados que emitem eventos de mudança. Listar um armazenamento aqui não impede que os outros sejam registrados ou varridos.

Para deixar um adaptador totalmente de fora, diga isso:

```typescript
const storage = defineStorage({
  defaultStorages: ['localStorage'],
  adapters: { sessionStorage: false, indexedDB: false, cookies: false, cache: false },
});
```

Desde a 2.9.0, `adapters: { <name>: false }` pula o **registro**, não só a inicialização. (Antes da 2.9.0, pulava só a inicialização; o adaptador continuava registrado e varrido, e por isso `defaultStorages` parecia uma lista de registro que era ignorada.)
:::

## O prefixo das chaves e a migração da 3.0.0 {#key-prefix}

Desde a **3.0.0**, as chaves de `localStorage` e `sessionStorage` são gravadas sob **`strata:`** (`DEFAULT_WEB_KEY_PREFIX`, exportado). Os dados existentes migram sozinhos na leitura.

```typescript
const storage = defineStorage();                              // keys at `strata:<key>`
const legacy  = defineStorage({ keyPrefix: false });          // pre-3.0, bare keys
const custom  = defineStorage({ keyPrefix: 'myapp:' });       // your own
const noMove  = defineStorage({ migrateLegacyKeys: false });  // don't adopt 2.x entries
```

:::danger Use `keyPrefix: false` quando algo fora desta biblioteca lê uma chave física
Um script de tema que roda antes da primeira exibição, antes de qualquer módulo, ou um log que lê o próprio nível conhece o nome exato da chave, e um prefixo muda esse nome sem avisar. A migração mantém os *dados* acessíveis por esta biblioteca; não consegue corrigir um leitor com o nome fixo no código.
:::

**Como a migração funciona.** Uma ausência em `strata:<key>` recorre à chave pura `<key>`; se o valor é um dos nossos, ele é movido para baixo do prefixo e retornado. Isso acontece **chave por chave, na leitura**, nunca em uma varredura geral, que adotaria todos os envelopes sem prefixo da origem, inclusive chaves de uma instância que recusou o prefixo ou de um app vizinho ainda na 2.x. Ela **nunca adota algo que não seja um envelope** e **nunca sobrescreve** um valor já presente na chave com prefixo. `keys()` lista as entradas ainda não migradas, para que a enumeração continue completa, mas listar nunca move nada.

Sem mudanças: `cookies` (já com `strata_`), `indexedDB` e `cache` (armazenamentos com nome), `memory` (o próprio Map), `url` (já põe prefixo nos parâmetros). `namespace` é um mecanismo separado; a chave física é `<keyPrefix><namespace>:<key>`.

## Áreas compartilhadas e de quem são as chaves {#key-ownership}

`localStorage`, `sessionStorage` e cookies são compartilhados com todos os outros scripts da origem, e `localStorage` e `sessionStorage` usam o prefixo `strata:` por padrão desde a 3.0.0. **Desde a 2.9.0, um adaptador reconhece os próprios dados pela forma**: uma chave só é dele quando o valor armazenado é um envelope `StorageValue`. Por isso `keys()`, a varredura de TTL e `clear()` nunca tocam em dados que esta biblioteca não gravou.

Consequências que vale conhecer:

- Uma chave gravada na mesma área por qualquer outra coisa é invisível para `keys()`, **de propósito**.
- Um valor que não conseguimos ler é ignorado e informado no nível `debug`, não como erro: é sinal de que a chave pertence a outra pessoa, o caso comum em uma área compartilhada.
- `setLogLevel('debug')` (exportado) mostra cada chave ignorada e o motivo.

Definir `namespace` ou um `prefix` por adaptador continua valendo a pena para manter as chaves organizadas. Já não é o que mantém esta biblioteca longe das chaves de outras aplicações.


## Padrões de configuração próprios {#custom-configuration-patterns}

### Configuração com várias instâncias {#multi-instance-configuration}

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

// User data storage
const userStorage = defineStorage({
  defaultStorages: ['secure', 'preferences']
});

// Cache storage
const cacheStorage = defineStorage({
  defaultStorages: ['cache', 'indexedDB'],
  ttl: { defaultTTL: 300000 } // 5 minutes
});

// Temporary storage
const tempStorage = defineStorage({
  defaultStorages: ['memory', 'sessionStorage'],
  ttl: { defaultTTL: 60000 } // 1 minute
});

// In a Capacitor app, before using userStorage on a device:
await registerCapacitorAdapters(userStorage);
```

Se você também ativar a criptografia, forneça uma senha de uma fonte segura em tempo de execução.

### Recursos opcionais {#optional-features}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 1024
  },
  sync: {
    enabled: typeof BroadcastChannel !== 'undefined'
  }
});
```

Ao ser ativada, a criptografia precisa de uma senha de uma fonte segura em tempo de execução; veja o [guia de criptografia](./guides/features/encryption.md).

## Validação {#validation}

A inicialização escolhe em `defaultStorages` o primeiro adaptador registrado e disponível. A criptografia pode ser ativada sem senha na instância quando cada operação criptografada fornece `encryptionPassword`:

```typescript
try {
  const storage = defineStorage({ encryption: { enabled: true } });
  await storage.initialize();
  await storage.set('private-draft', draft, {
    encryptionPassword: password,
  });
} catch (error) {
  // Show a setup or write failure in the application UI.
}
```

## Próximos passos {#next-steps}

- Conheça os [adaptadores de armazenamento](./api/adapters/README.md)
- Saiba mais sobre a [criptografia](./guides/features/encryption.md)
- Leia sobre os [padrões de cache](./guides/patterns/caching.md)
