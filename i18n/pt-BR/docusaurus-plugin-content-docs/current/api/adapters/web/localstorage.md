---
description: "O adaptador localStorage do Strata Storage: armazenamento persistente sob o prefixo strata:, áreas compartilhadas, eventos entre abas e as opções dele."
---

# Adaptador LocalStorage

Armazenamento persistente do navegador com a API localStorage.

## Visão geral {#overview}

O adaptador LocalStorage oferece um armazenamento simples, síncrono e persistente nos navegadores. Os dados continuam lá entre sessões do navegador e recarregamentos da página.

### Capacidades {#capabilities}

| Recurso | Suporte |
|---------|----------|
| Persistência | ✅ Sim |
| Síncrono | ✅ Sim |
| Observável | ✅ Sim (mesma origem) |
| Pesquisável | ✅ Sim |
| Iterável | ✅ Sim |
| Capacidade | Varia conforme o navegador e o espaço disponível no dispositivo |
| Desempenho | 🚀 Rápido |
| Suporte a TTL | ✅ Sim (manual) |
| Suporte a lotes | ✅ Sim |
| Suporte a transações | ❌ Não |

## Áreas de armazenamento compartilhadas {#shared-storage-areas}

O `localStorage` é compartilhado com todos os outros scripts da origem. Desde a 3.0.0, este adaptador usa por padrão o prefixo de chave `strata:`. Defina `keyPrefix: false` só quando outro script precisar ler a chave física exata; chaves antigas sem prefixo podem migrar na leitura.

**Desde a 2.9.0, o adaptador reconhece os próprios dados pela forma**: uma chave só é dele quando o valor armazenado se desserializa em um envelope `StorageValue`. Todo o resto é ignorado.

Na prática, isso significa:

- `keys()` retorna só as chaves que esta biblioteca gravou. Uma chave colocada no `localStorage` por qualquer outra coisa é invisível para ela, **de propósito**.
- A varredura de TTL e `clear()` nunca leem, excluem nem registram em log os dados de outra aplicação.
- Um valor que não é nosso **não é um erro**; é sinal de que a chave pertence a outra pessoa. Ela é ignorada e informada no nível `debug`. `logger.error` fica reservado para uma chave com o nosso próprio envelope que mesmo assim falha e para uma falha real de acesso ao armazenamento, como uma origem bloqueada.

```typescript
import { setLogLevel } from 'strata-storage';
setLogLevel('debug');   // names every skipped key and why
```

:::note Antes da 2.9.0
Com o prefixo vazio, o adaptador tomava como suas todas as chaves da origem. Ele registrava `Failed to get key <foreign-key> from localStorage: SyntaxError…` a cada varredura de TTL, retornava chaves alheias em `keys()` e podia excluir uma chave alheia cujo JSON trouxesse, por acaso, um `expires` vencido. Definir um prefixo ou um namespace continua sendo uma boa prática para manter as chaves organizadas, mas já não é o que mantém a biblioteca longe das chaves dos outros.
:::

## Uso {#usage}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();

// Explicitly use localStorage
await storage.set('preference', value, { storage: 'localStorage' });
```

## Configuração {#configuration}

```typescript
const storage = defineStorage({
  adapters: {
    localStorage: {
      prefix: 'myapp_'
    }
  }
});
```

### Opções de configuração {#configuration-options}

- `prefix` (string): o prefixo das chaves físicas deste adaptador. O `keyPrefix` da instância é `strata:` por padrão e pode ser `false` para um leitor externo conhecido; um prefixo no adaptador prevalece sobre ele. O adaptador continua reconhecendo os próprios valores pela forma do envelope.

## Recursos {#features}

### Sincronização entre abas {#cross-tab-synchronization}

```typescript
// Changes are synchronized across tabs
storage.subscribe((change) => {
  if (change.source === 'remote') {
    console.log(`Tab updated ${change.key}`);
  }
}, { storage: 'localStorage' });
```

### Persistência por domínio {#domain-persistence}

```typescript
// Data persists for the domain
await storage.set('userData', user, { storage: 'localStorage' });
// Available after browser restart
```

### Operações síncronas {#synchronous-operations}

```typescript
// LocalStorage operations are synchronous under the hood
// But Strata wraps them in promises for consistency
const value = await storage.get('key', { storage: 'localStorage' });
```

## Casos de uso {#use-cases}

### 1. Preferências do usuário {#1-user-preferences}

```typescript
class PreferenceManager {
  async saveTheme(theme: 'light' | 'dark') {
    await storage.set('theme', theme, { 
      storage: 'localStorage' 
    });
  }
  
  async getTheme() {
    return await storage.get<'light' | 'dark'>('theme', { 
      storage: 'localStorage' 
    }) || 'light';
  }
  
  async saveLanguage(lang: string) {
    await storage.set('language', lang, { 
      storage: 'localStorage' 
    });
  }
}
```

### 2. Salvar o rascunho de um formulário {#2-form-draft-saving}

```typescript
// Auto-save form drafts
function setupFormAutosave(formId: string) {
  const form = document.getElementById(formId);
  
  form?.addEventListener('input', async (e) => {
    const formData = new FormData(form as HTMLFormElement);
    const data = Object.fromEntries(formData);
    
    await storage.set(`draft:${formId}`, data, {
      storage: 'localStorage',
      ttl: 604800000 // 7 days
    });
  });
  
  // Restore draft on load
  const draft = await storage.get(`draft:${formId}`, {
    storage: 'localStorage'
  });
  
  if (draft) {
    // Restore form fields
  }
}
```

### 3. Carrinho de compras {#3-shopping-cart}

```typescript
class CartManager {
  private cartKey = 'shopping_cart';
  
  async addItem(item: CartItem) {
    const cart = await this.getCart();
    cart.items.push(item);
    cart.updatedAt = Date.now();
    
    await storage.set(this.cartKey, cart, {
      storage: 'localStorage'
    });
  }
  
  async getCart(): Promise<Cart> {
    const cart = await storage.get<Cart>(this.cartKey, {
      storage: 'localStorage'
    });
    
    return cart || { items: [], updatedAt: Date.now() };
  }
  
  async clearCart() {
    await storage.remove(this.cartKey, {
      storage: 'localStorage'
    });
  }
}
```

### 4. Fila off-line {#4-offline-queue}

```typescript
// Queue actions for offline processing
class OfflineQueue {
  async addAction(action: Action) {
    const queue = await this.getQueue();
    queue.push({
      ...action,
      timestamp: Date.now()
    });
    
    await storage.set('offline_queue', queue, {
      storage: 'localStorage'
    });
  }
  
  async processQueue() {
    const queue = await this.getQueue();
    
    for (const action of queue) {
      try {
        await this.processAction(action);
        // Remove processed action
      } catch (error) {
        // Keep in queue for retry
      }
    }
  }
  
  private async getQueue() {
    return await storage.get('offline_queue', {
      storage: 'localStorage'
    }) || [];
  }
}
```

## Limites de armazenamento {#storage-limits}

Os limites variam conforme o navegador, o dispositivo, a origem, o modo de navegação privada e o espaço livre em disco. Trate um erro de cota como um resultado possível de qualquer gravação; não projete o app em torno de uma capacidade fixa por navegador.

### Tratar erros de cota {#handling-quota-errors}

```typescript
import { QuotaExceededError } from 'strata-storage';

try {
  await storage.set('data', largeData, { storage: 'localStorage' });
} catch (error) {
  if (error instanceof QuotaExceededError) {
    // Only remove data that your application can recreate.
    await storage.clear({
      storage: 'localStorage',
      prefix: 'cache:',
    });
    await storage.set('data', largeData, { storage: 'localStorage' });
  } else {
    throw error;
  }
}
```

## Limitações entre origens {#cross-origin-limitations}

```typescript
// LocalStorage is bound to origin (protocol + domain + port)
// https://example.com cannot access http://example.com localStorage
// example.com:3000 cannot access example.com:3001 localStorage

// Use a consistent origin or implement cross-origin communication
if (window.location.origin === 'https://app.example.com') {
  await storage.set('data', value, { storage: 'localStorage' });
}
```

## Boas práticas {#best-practices}

### 1. Usar prefixos {#1-use-prefixes}

```typescript
// Namespace your keys to avoid conflicts
const storage = defineStorage({
  adapters: {
    localStorage: {
      prefix: 'myapp_v1_'
    }
  }
});
```

### 2. Versionar os dados {#2-implement-versioning}

```typescript
// Version your storage schema
const STORAGE_VERSION = 2;

async function migrateStorage() {
  const version = await storage.get('_version', { 
    storage: 'localStorage' 
  });
  
  if (!version || version < STORAGE_VERSION) {
    // Run migrations
    if (version === 1) {
      await migrateV1ToV2();
    }
    
    await storage.set('_version', STORAGE_VERSION, { 
      storage: 'localStorage' 
    });
  }
}
```

### 3. Tratar os eventos storage {#3-handle-storage-events}

```typescript
// Listen for changes from other tabs
window.addEventListener('storage', (e) => {
  if (e.key?.startsWith('myapp_')) {
    console.log('Storage changed:', e.key, e.newValue);
  }
});

// Or use Strata's subscription
const unsubscribe = storage.subscribe((change) => {
  console.log('Change detected:', change);
}, { storage: 'localStorage' });
```

### 4. Comprimir dados grandes {#4-compress-large-data}

```typescript
import { defineStorage } from 'strata-storage';

const compressedStorage = defineStorage({ compression: { enabled: true } });
await compressedStorage.set('largeData', data, {
  storage: 'localStorage',
  compress: true,
});
```

A compressão só roda quando a instância tem `compression.enabled: true`; uma opção na gravação, sozinha, não cria o compressor. Um valor pode ficar sem compressão quando não diminuiria de tamanho.

## Considerações de desempenho {#performance-considerations}

### 1. Operações que bloqueiam {#1-blocking-operations}

```typescript
// localStorage is synchronous and can block the main thread
// For large operations, consider batching

const batch = [];
for (let i = 0; i < 1000; i++) {
  batch.push({ key: `item_${i}`, value: data[i] });
}

// Batch write
for (const { key, value } of batch) {
  await storage.set(key, value, { storage: 'localStorage' });
}
```

### 2. Serialização JSON {#2-json-serialization}

```typescript
// Avoid storing non-serializable values
const good = {
  name: 'John',
  age: 30,
  tags: ['user', 'active']
};

const bad = {
  date: new Date(), // Loses type
  func: () => {}, // Cannot serialize
  regex: /pattern/ // Loses type
};

// Adapter-level serialize/deserialize callbacks are not part of StrataConfig.
// Convert a custom value to a supported data shape before calling set().
```

## Considerações de segurança {#security-considerations}

### 1. Nada de dados sensíveis {#1-no-sensitive-data}

Não armazene senhas de conta em nenhum adaptador do lado do cliente. O `localStorage` do navegador pode ser lido pelos scripts da origem. Um app Capacitor pode registrar o adaptador nativo `secure` para uma credencial mantida no dispositivo, mas isso não é uma sessão de autenticação do servidor nem uma alternativa para o navegador.

### 2. Vulnerabilidades XSS {#2-xss-vulnerabilities}

```typescript
// Validate data before storing
function sanitizeUserInput(input: string): string {
  // Remove potential XSS vectors
  return input.replace(/<script[^>]*>.*?<\/script>/gi, '');
}

await storage.set('userContent', sanitizeUserInput(content), {
  storage: 'localStorage'
});
```

## Migração e alternativas {#migration-and-fallbacks}

```typescript
// Fallback chain when localStorage is not available
await storage.set('data', value, {
  storage: ['localStorage', 'sessionStorage', 'memory']
});

// Check availability
if (storage.getAvailableStorageTypes().includes('localStorage')) {
  // Use localStorage
} else {
  // Use alternative
}
```

## Depuração {#debugging}

```typescript
// Debug localStorage contents
const allKeys = await storage.keys(undefined, { storage: 'localStorage' });
for (const key of allKeys) {
  const value = await storage.get(key, { storage: 'localStorage' });
  console.log(key, value);
}

// Get size information
const size = await storage.size(true);
console.log('LocalStorage usage:', size.byStorage?.localStorage);
```

## Veja também {#see-also}

- [Visão geral dos adaptadores](../README.md)
- [Adaptador SessionStorage](./sessionstorage.md) - Armazenamento por sessão
- [Adaptador IndexedDB](./indexeddb.md) - Armazenamento para volumes maiores
- [Guia de sincronização entre abas](../../../guides/features/sync.md)
