---
description: "O adaptador sessionStorage do Strata Storage guarda valores de uma aba até ela fechar: configuração, opções, isolamento entre abas e limpeza dos valores."
---

# Adaptador SessionStorage

Armazenamento do navegador por sessão, com a API sessionStorage.

## Visão geral {#overview}

O adaptador SessionStorage oferece um armazenamento temporário que dura enquanto durar a sessão da aba ou janela do navegador. Os dados são apagados quando a aba é fechada.

### Capacidades {#capabilities}

| Recurso | Suporte |
|---------|----------|
| Persistência | 🔄 Só na sessão |
| Síncrono | ✅ Sim |
| Observável | ✅ Sim (mudanças na mesma aba; sem sincronização entre abas) |
| Pesquisável | ✅ Sim |
| Iterável | ✅ Sim |
| Capacidade | Varia conforme o navegador e o espaço disponível no dispositivo |
| Desempenho | 🚀 Rápido |
| Suporte a TTL | ✅ Sim (manual) |
| Suporte a lotes | ✅ Sim |
| Suporte a transações | ❌ Não |

:::info Área de armazenamento compartilhada: de quem são as chaves
Esta área é compartilhada com todos os outros scripts da origem. Desde a 3.0.0, o adaptador usa por padrão o prefixo de chave `strata:`. Desde a 2.9.0, ele também confere o envelope `StorageValue` armazenado; por isso `keys()`, a varredura de TTL e `clear()` nunca tocam em dados que esta biblioteca não gravou. Uma chave gravada aqui por qualquer outra coisa é invisível para `keys()`, de propósito; `setLogLevel('debug')` mostra o que está sendo ignorado. Explicação completa: [Configuração ▸ de quem são as chaves](../../../configuration.md#key-ownership).
:::

## Uso {#usage}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();

// Explicitly use sessionStorage
await storage.set('sessionData', data, { storage: 'sessionStorage' });
```

## Configuração {#configuration}

```typescript
const storage = defineStorage({
  adapters: {
    sessionStorage: {
      prefix: 'session_'
    }
  }
});
```

### Opções de configuração {#configuration-options}

- `prefix` (string): prefixo das chaves físicas. O padrão da instância é `strata:`; esta opção do adaptador prevalece sobre ele. Callbacks de serialização não fazem parte de `StrataConfig`.

## Recursos {#features}

### Isolamento entre abas {#tab-isolation}

```typescript
// Each tab has its own sessionStorage
// Tab 1
await storage.set('tabId', 'tab1', { storage: 'sessionStorage' });

// Tab 2 (different tab)
const tabId = await storage.get('tabId', { storage: 'sessionStorage' });
console.log(tabId); // null - different session
```

### Persistência na sessão {#session-persistence}

```typescript
// Data survives page refresh within the same tab
await storage.set('formProgress', { step: 3 }, { 
  storage: 'sessionStorage' 
});

// After page refresh (same tab)
const progress = await storage.get('formProgress', { 
  storage: 'sessionStorage' 
});
console.log(progress); // { step: 3 }
```

### Limpeza automática {#automatic-cleanup}

```typescript
// No manual cleanup needed - cleared when tab closes
await storage.set('tempData', data, { storage: 'sessionStorage' });
// Automatically cleared when user closes the tab
```

## Casos de uso {#use-cases}

### 1. Formulários em várias etapas {#1-multi-step-forms}

```typescript
class FormWizard {
  private currentStep = 1;
  private formKey = 'wizard_data';
  
  async saveStep(stepData: unknown) {
    const existing = await this.getFormData();
    const updated = {
      ...existing,
      [`step${this.currentStep}`]: stepData,
      currentStep: this.currentStep,
      lastUpdated: Date.now()
    };
    
    await storage.set(this.formKey, updated, {
      storage: 'sessionStorage'
    });
  }
  
  async getFormData() {
    return await storage.get(this.formKey, {
      storage: 'sessionStorage'
    }) || {};
  }
  
  async nextStep() {
    this.currentStep++;
    await this.saveStep({ step: this.currentStep });
  }
  
  async submitForm() {
    const formData = await this.getFormData();
    await api.submitForm(formData);
    
    // Clear after submission
    await storage.remove(this.formKey, {
      storage: 'sessionStorage'
    });
  }
}
```

### 2. Sessão de compras {#2-shopping-session}

```typescript
class SessionCart {
  async addItem(item: CartItem) {
    const cart = await this.getCart();
    cart.items.push(item);
    cart.sessionId = cart.sessionId || generateSessionId();
    
    await storage.set('session_cart', cart, {
      storage: 'sessionStorage'
    });
  }
  
  async getCart() {
    return await storage.get('session_cart', {
      storage: 'sessionStorage'
    }) || { items: [], sessionId: null };
  }
  
  async convertToUser(userId: string) {
    const sessionCart = await this.getCart();
    
    // Move to persistent storage
    await storage.set(`cart:${userId}`, sessionCart, {
      storage: 'localStorage'
    });
    
    // Clear session cart
    await storage.remove('session_cart', {
      storage: 'sessionStorage'
    });
  }
}
```

### 3. Estado temporário de página com login {#3-temporary-signed-in-page-state}

Guarde aqui só o estado de interface que dá para recriar, como a aba selecionada ou uma busca não terminada. Deixe as credenciais com o seu sistema de autenticação; um valor em `sessionStorage` pode ser lido pelos scripts da página e não prova que um usuário está conectado.

### 4. Gestão do estado da página {#4-page-state-management}

```typescript
class PageStateManager {
  async saveScrollPosition(page: string) {
    await storage.set(`scroll:${page}`, {
      x: window.scrollX,
      y: window.scrollY,
      timestamp: Date.now()
    }, {
      storage: 'sessionStorage'
    });
  }
  
  async restoreScrollPosition(page: string) {
    const position = await storage.get(`scroll:${page}`, {
      storage: 'sessionStorage'
    });
    
    if (position) {
      window.scrollTo(position.x, position.y);
    }
  }
  
  async saveFilters(filters: FilterOptions) {
    await storage.set('page_filters', filters, {
      storage: 'sessionStorage'
    });
  }
  
  async getFilters() {
    return await storage.get('page_filters', {
      storage: 'sessionStorage'
    });
  }
}
```

## Comportamento do armazenamento {#storage-behavior}

### Duplicação de abas {#tab-duplication}

```typescript
// When duplicating a tab, sessionStorage is copied
// Original tab
await storage.set('data', { value: 1 }, { 
  storage: 'sessionStorage' 
});

// Duplicated tab starts with same data
const data = await storage.get('data', { 
  storage: 'sessionStorage' 
});
console.log(data); // { value: 1 }

// But changes are independent
await storage.set('data', { value: 2 }, { 
  storage: 'sessionStorage' 
});
// Original tab still has { value: 1 }
```

### Comportamento na navegação {#navigation-behavior}

```typescript
// SessionStorage persists across:
// - Page refresh (F5)
// - Navigation within same origin
// - History back/forward

// SessionStorage is cleared when:
// - Tab is closed
// - Browser is closed
// - New tab is opened (even to same URL)
```

## Boas práticas {#best-practices}

### 1. Usar para estado temporário {#1-use-for-temporary-state}

```typescript
// Good: Temporary form data
await storage.set('formDraft', draft, { 
  storage: 'sessionStorage' 
});

// Bad: User preferences (use localStorage)
await storage.set('theme', 'dark', { 
  storage: 'localStorage' // Better choice
});
```

### 2. Prever a recuperação {#2-implement-recovery}

```typescript
class SessionManager {
  async getOrCreate(key: string, factory: () => Promise<unknown>) {
    let value = await storage.get(key, { 
      storage: 'sessionStorage' 
    });
    
    if (!value) {
      value = await factory();
      await storage.set(key, value, { 
        storage: 'sessionStorage' 
      });
    }
    
    return value;
  }
}

// Usage
const sessionId = await sessionManager.getOrCreate(
  'sessionId',
  async () => generateSessionId()
);
```

### 3. Limpar dados sensíveis {#3-clean-up-sensitive-data}

```typescript
// Clear recreatable session data explicitly on sign-out.
class SecureSession {
  async logout() {
    await storage.clear({ storage: 'sessionStorage', prefix: 'session_' });
  }
}
```

### 4. Cuidar da comunicação entre abas {#4-handle-tab-communication}

```typescript
// Since sessionStorage doesn't sync between tabs,
// use localStorage or BroadcastChannel for tab communication

class TabCoordinator {
  async setLeaderTab() {
    const tabId = generateTabId();
    
    // Store in session
    await storage.set('tabId', tabId, {
      storage: 'sessionStorage'
    });
    
    // Announce to other tabs via localStorage
    await storage.set('activeTab', tabId, {
      storage: 'localStorage',
      ttl: 5000 // 5 second heartbeat
    });
  }
}
```

## Otimização de desempenho {#performance-optimization}

### 1. Reduzir o tamanho armazenado {#1-minimize-storage-size}

```typescript
// SessionStorage has same size limits as localStorage
// Keep data compact

interface CompactSession {
  id: string;
  s: number; // start time
  u: number; // last update
  d: unknown; // data
}

// Use short keys for frequently accessed data
await storage.set('s', compactSession, {
  storage: 'sessionStorage'
});
```

### 2. Operações em lote {#2-batch-operations}

```typescript
// Batch multiple operations
const updates = [
  { key: 'view1', value: data1 },
  { key: 'view2', value: data2 },
  { key: 'view3', value: data3 }
];

for (const { key, value } of updates) {
  await storage.set(key, value, { 
    storage: 'sessionStorage' 
  });
}
```

## Considerações de segurança {#security-considerations}

### 1. Tokens de sessão {#1-session-tokens}

Não trate um user agent, uma origem ou um campo de expiração guardados no navegador como prova de um login válido. O servidor deve validar a própria sessão ou o token de acesso em cada requisição protegida. Evite colocar credenciais reutilizáveis no armazenamento do navegador.

### 2. Sensibilidade dos dados {#2-data-sensitivity}

```typescript
// Be cautious with sensitive data
// SessionStorage is accessible via JavaScript

// Encryption requires a password supplied separately from browser storage.
await storage.set('sensitiveData', data, {
  storage: 'sessionStorage',
  encrypt: true,
  encryptionPassword: sessionKey
});
```

## Comparação com LocalStorage {#comparison-with-localstorage}

| Recurso | SessionStorage | LocalStorage |
|---------|---------------|---------------|
| Persistência | Sessão da aba | Permanente |
| Compartilhamento | Só da aba | Todo o domínio |
| Capacidade | Depende do navegador | Depende do navegador |
| Caso de uso | Estado temporário | Preferências do usuário |
| Limpeza automática | Sim (ao fechar a aba) | Não |

## Estratégia de migração {#migration-strategy}

```typescript
// Graceful fallback when sessionStorage unavailable
const sessionFallback = ['sessionStorage', 'memory'];

await storage.set('data', value, {
  storage: sessionFallback
});

// Detect private browsing mode
function hasSessionStorage() {
  try {
    const test = '__test__';
    sessionStorage.setItem(test, test);
    sessionStorage.removeItem(test);
    return true;
  } catch {
    return false;
  }
}
```

## Veja também {#see-also}

- [Visão geral dos adaptadores](../README.md)
- [Adaptador LocalStorage](./localstorage.md) - Armazenamento persistente
- [Adaptador Memory](./memory.md) - Alternativa sem persistência
