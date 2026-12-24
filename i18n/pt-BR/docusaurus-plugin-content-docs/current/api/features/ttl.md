---
description: "A API de TTL do Strata Storage: dê a um valor uma expiração relativa, absoluta ou deslizante, defina padrões da instância e ligue ou desligue a varredura."
---

# Gestão de TTL (tempo de vida)

## Visão geral {#overview}

O recurso de TTL do Strata Storage faz os itens armazenados expirarem automaticamente. Ele ajuda a controlar o espaço e mantém os dados atuais, removendo os itens expirados.

## Recursos {#features}

- **Expiração automática**: os itens expiram sozinhos depois do tempo indicado
- **Expiração deslizante**: o TTL pode recomeçar a cada acesso
- **Limpeza em lote**: remoção eficiente de vários itens expirados
- **Configuração flexível**: TTL por item ou global
- **Várias plataformas**: funciona em todas as plataformas (web, iOS, Android)

## Uso básico {#basic-usage}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  ttl: {
    defaultTTL: 3600000, // 1 hour default TTL
    cleanupInterval: 60000, // Check every minute
    autoCleanup: true // Enable automatic cleanup
  }
});

// Set with TTL
await storage.set('temporary-data', data, {
  ttl: 300000 // Expires in 5 minutes
});

// Set with sliding expiration
await storage.set('session-data', sessionInfo, {
  ttl: 1800000, // 30 minutes
  sliding: true // Reset TTL on each access
});

// Set to expire at specific time
await storage.set('daily-cache', cache, {
  expireAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
});
```

## Opções de configuração {#configuration-options}

### Configuração global do TTL {#global-ttl-configuration}

```typescript
interface TTLConfig {
  // Default TTL for all items (milliseconds)
  defaultTTL?: number;
  
  // How often to check for expired items (milliseconds)
  cleanupInterval?: number;
  
  // Automatically remove expired items
  autoCleanup?: boolean;
  
  // Maximum items to check per cleanup cycle
  batchSize?: number;
  
  // Callback invoked with the keys that expired during a cleanup cycle
  onExpire?: (keys: string[]) => void;
}
```

### Opções de TTL por item {#per-item-ttl-options}

```typescript
interface StorageOptions {
  // Time to live in milliseconds
  ttl?: number;
  
  // Reset TTL on access
  sliding?: boolean;
  
  // Expire at specific time
  expireAt?: Date | number;
  
  // Expire after a certain date
  expireAfter?: Date | number;
}
```

## Uso avançado {#advanced-usage}

### TTL condicional {#conditional-ttl}

```typescript
// Set different TTL based on content type
const ttl = data.type === 'cache' ? 300000 : 3600000;
await storage.set(key, data, { ttl });
```

### Limpeza manual {#manual-cleanup}

```typescript
// Manually trigger a sweep of expired items; resolves with the number removed
const removed = await storage.cleanupExpired();
console.log(`Removed ${removed} expired items`);
```

### TTL com criptografia {#ttl-with-encryption}

```typescript
// Combine TTL with encryption
await storage.set('secure-temp', sensitiveData, {
  ttl: 600000, // 10 minutes
  encrypt: true,
  encryptionPassword: 'secret'
});
```

## Comportamento por plataforma {#platform-specific-behavior}

### Web {#web}
- Usa um intervalo JavaScript para a limpeza periódica enquanto a instância está ativa
- O navegador pode atrasar a varredura em abas em segundo plano
- Valores expirados também são removidos na leitura, inclusive depois de recarregar a página

### iOS/Android {#iosandroid}
- Usa o mesmo intervalo JavaScript na webview do Capacitor enquanto o app está ativo
- A suspensão em segundo plano pode atrasar a varredura
- Valores expirados são removidos na próxima leitura depois que o app volta

## Considerações de desempenho {#performance-considerations}

1. **Tamanho do lote**: ajuste `batchSize` ao seu volume de dados
2. **Intervalo de verificação**: equilibre limpeza rápida e desempenho
3. **Tamanho do armazenamento**: a varredura lê todos os registros; um armazenamento grande demora mais
4. **Uso de memória**: itens expirados ocupam memória até a limpeza

## Boas práticas {#best-practices}

1. **Use valores de TTL adequados**:
   - Cache: 5 a 30 minutos
   - Sessão: 30 minutos a 2 horas
   - Temporário: 1 a 24 horas
   - Longo prazo: dias ou semanas

2. **Ative a expiração deslizante para dados ativos**:
   ```typescript
   await storage.set('active-session', data, {
     ttl: 1800000,
     sliding: true
   });
   ```

3. **Combine com tags para operações em massa**:
   ```typescript
   await storage.set('cache-item', data, {
     ttl: 300000,
     tags: ['cache', 'api']
   });
   
   // Clear all expired cache items
   await storage.clear({
     tags: ['cache'],
     olderThan: Date.now()
   });
   ```

4. **Acompanhe a limpeza com o callback `onExpire`**:
   ```typescript
   const storage = defineStorage({
     ttl: {
       autoCleanup: true,
       onExpire: (keys) => {
         console.log(`Cleaned ${keys.length} expired items`);
       }
     }
   });
   ```

## Referência da API {#api-reference}

### Classe TTLManager {#ttlmanager-class}

```typescript
class TTLManager {
  constructor(config?: TTLConfig);
  
  // Calculate expiration timestamp
  calculateExpiration(options?: StorageOptions): number | undefined;
  
  // Check if value is expired
  isExpired(value: StorageValue): boolean;
  
  // Start automatic cleanup
  startAutoCleanup(
    getKeys: () => Promise<string[]>,
    getItem: (key: string) => Promise<StorageValue | null>,
    removeItem: (key: string) => Promise<void>
  ): void;
  
  // Stop automatic cleanup
  stopAutoCleanup(): void;
  
  // Perform a cleanup sweep of expired items; resolves with the removed items
  cleanup(
    getKeys: () => Promise<string[]>,
    getItem: (key: string) => Promise<StorageValue | null>,
    removeItem: (key: string) => Promise<void>
  ): Promise<ExpiredItem[]>;
}
```

## Exemplos {#examples}

### Carrinho de compras com TTL {#shopping-cart-with-ttl}

```typescript
// Cart expires after 1 hour of inactivity
await storage.set('shopping-cart', cartItems, {
  ttl: 3600000,
  sliding: true,
  tags: ['cart', 'user-123']
});
```

### Cache de respostas de API {#api-response-caching}

```typescript
// Cache API responses with different TTLs
await storage.set(`api-${endpoint}`, response, {
  ttl: endpoint.includes('/static') ? 86400000 : 300000
});
```

### Gestão de sessões {#session-management}

```typescript
// Session with absolute expiration
const sessionEnd = Date.now() + (8 * 3600000); // 8 hours
await storage.set('user-session', session, {
  expireAt: sessionEnd,
  encrypt: true
});
```

## Solução de problemas {#troubleshooting}

### Os itens não expiram {#items-not-expiring}

1. Verifique se a limpeza automática está ativada
2. Confira se os valores de TTL estão em milissegundos
3. Confira se o intervalo de limpeza é razoável
4. Leia a chave: um valor expirado retorna `null` mesmo que a varredura ainda não tenha rodado

### Problemas de desempenho {#performance-issues}

1. Aumente o intervalo de limpeza
2. Reduza o tamanho do lote
3. Mantenha dados grandes e de vida curta em uma instância própria

### Uso de memória {#memory-usage}

1. Diminua o intervalo de limpeza
2. Reduza os valores de TTL
3. Dispare a limpeza à mão
4. Acompanhe o tamanho do armazenamento

## Recursos relacionados {#related-features}

- [Criptografia](./encryption.md) - Armazenamento seguro com criptografia
- [Compressão](./compression.md) - Reduzir o espaço de armazenamento
- [Sincronização](./sync.md) - Sincronização entre abas
- [Consultas](./query.md) - Consultar os dados armazenados
