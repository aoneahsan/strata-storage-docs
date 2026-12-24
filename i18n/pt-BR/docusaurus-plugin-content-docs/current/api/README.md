---
description: "A referência da API do Strata Storage: a classe Strata, os tipos e as classes de erro, cada adaptador web e Capacitor e os módulos de recursos opcionais."
---

# Referência da API

A documentação completa da API do Strata Storage.

## API principal {#core-api}

### [Classe Strata](./core/strata.md) {#strata-class}
A classe principal para trabalhar com o armazenamento. Tem métodos para todas as operações.

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage(config);
```

### [Definições de tipos](./core/types.md) {#type-definitions}
As interfaces TypeScript e as definições de tipos usadas em toda a biblioteca.

### [Classes de erro](./core/errors.md) {#error-classes}
Classes de erro próprias, para tratar e depurar melhor as falhas.

## Adaptadores de armazenamento {#storage-adapters}

### [Visão geral dos adaptadores](./adapters/README.md) {#adapter-overview}
Os adaptadores de armazenamento disponíveis e o que cada um sabe fazer.

### Adaptadores web {#web-adapters}
- [Adaptador Memory](./adapters/web/memory.md) - Armazenamento em memória
- [Adaptador LocalStorage](./adapters/web/localstorage.md) - Armazenamento persistente do navegador
- [Adaptador SessionStorage](./adapters/web/sessionstorage.md) - Armazenamento por sessão
- [Adaptador IndexedDB](./adapters/web/indexeddb.md) - Armazenamento em banco de dados para volumes maiores
- [Adaptador Cookie](./adapters/web/cookies.md) - Armazenamento em cookies HTTP
- [Adaptador Cache](./adapters/web/cache.md) - Armazenamento em cache do Service Worker

### Adaptadores Capacitor {#capacitor-adapters}
- [Adaptador Preferences](./adapters/capacitor/preferences.md) - Preferências nativas
- [Adaptador SQLite](./adapters/capacitor/sqlite.md) - Armazenamento em banco de dados SQL
- [Adaptador Secure](./adapters/capacitor/secure.md) - Armazenamento seguro criptografado
- [Adaptador Filesystem](./adapters/capacitor/filesystem.md) - Armazenamento em arquivos

## Recursos {#features}

### [Criptografia](./features/encryption.md) {#encryption}
Criptografia AES-GCM para guardar dados com segurança.

```typescript
const encrypted = await encryptionManager.encrypt(data, password);
const decrypted = await encryptionManager.decrypt(encrypted, password);
```

### [Compressão](./features/compression.md) {#compression}
Compressão LZ para ocupar menos espaço.

```typescript
const compressed = await compressionManager.compress(data);
const decompressed = await compressionManager.decompress(compressed);
```

### [Sincronização](./features/sync.md) {#synchronization}
Sincronização entre abas e janelas.

```typescript
storage.subscribe((change) => {
  console.log('Storage changed:', change);
});
```

### [Gestão de TTL](./features/ttl.md) {#ttl-management}
Tempo de vida com expiração automática.

```typescript
await storage.set('temp', data, { ttl: 60000 }); // Expires in 1 minute
```

### [Motor de consultas](./features/query.md) {#query-engine}
Consultas avançadas sobre os dados armazenados.

```typescript
const results = await storage.query({
  tags: { $in: ['important'] },
  created: { $gt: new Date('2024-01-01') }
});
```

### [Utilitários de migração](./features/migration.md) {#migration-utilities}
Ferramentas para migrar dados entre versões de esquema.

> **Experimental:** `MigrationManager` é exportado por `strata-storage`, mas é um utilitário independente, no nível do adaptador; ele **não** se configura por `StrataConfig` (não existe opção `migrations` em `new Strata(...)`). Trabalha direto sobre um adaptador já inicializado.

```typescript
import { MigrationManager, LocalStorageAdapter } from 'strata-storage';

const adapter = new LocalStorageAdapter();
await adapter.initialize();

const migrator = new MigrationManager();
migrator.register({
  version: 1,
  up: async (a) => { /* transform stored data via a.get/a.set/... */ },
});
await migrator.migrate(adapter, 1);
```

## Referência rápida {#quick-reference}

### Operações básicas {#basic-operations}

```typescript
// Register standard web adapters; operations initialize lazily.
const storage = defineStorage();

// Set data
await storage.set(key, value, options?);

// Get data
const value = await storage.get(key, options?);

// Remove data
await storage.remove(key, options?);

// Check existence
const exists = await storage.has(key, options?);

// Clear storage
await storage.clear(options?);

// Get all keys
const keys = await storage.keys(pattern?, options?);

// Get size info
const size = await storage.size(detailed?);
```

### Operações avançadas {#advanced-operations}

```typescript
// Query data
const results = await storage.query(condition, options?);

// Subscribe to changes
const unsubscribe = storage.subscribe(callback, options?);

// Export data
const exported = await storage.export(options?);

// Import data
await storage.import(data, options?);

// Get TTL
const ttl = await storage.getTTL(key, options?);

// Extend TTL
await storage.extendTTL(key, extension, options?);

// Make persistent
await storage.persist(key, options?);
```

### Funções utilitárias {#utility-functions}

```typescript
// Generate secure password
const password = storage.generatePassword(length?);

// Hash data
const hash = await storage.hash(data);

// Get available storage types
const types = storage.getAvailableStorageTypes();

// Get adapter capabilities
const capabilities = storage.getCapabilities(storage?);
```

## Integração com frameworks {#framework-integration}

- [Hooks do React](../examples/frameworks/react.md)
- [Composables do Vue](../examples/frameworks/vue.md)
- [Serviços do Angular](../examples/frameworks/angular.md)

## Próximos passos {#next-steps}

- Leia a documentação da [API da classe Strata](./core/strata.md)
- Conheça os [adaptadores de armazenamento](./adapters/README.md)
- Veja os [recursos avançados](./features/encryption.md)
