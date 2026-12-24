---
description: "L’API du TTL de Strata Storage : une expiration relative, absolue ou glissante pour une valeur, des réglages par défaut et le balayage de nettoyage."
---

# Gestion du TTL (durée de vie)

## Vue d’ensemble {#overview}

Le TTL de Strata Storage fait expirer automatiquement les éléments stockés. Il aide à gérer la place et à garder des données fraîches en supprimant de lui-même les éléments expirés.

## Fonctionnalités {#features}

- **Expiration automatique** : les éléments expirent d’eux-mêmes après la durée indiquée
- **Expiration glissante** : le TTL peut repartir à chaque accès, si vous le voulez
- **Nettoyage par lot** : plusieurs éléments expirés sont supprimés efficacement
- **Configuration souple** : TTL par élément ou global
- **Plusieurs plateformes** : fonctionne partout (web, iOS, Android)

## Utilisation de base {#basic-usage}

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

## Options de configuration {#configuration-options}

### Configuration globale du TTL {#global-ttl-configuration}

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

### Options de TTL par élément {#per-item-ttl-options}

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

## Usage avancé {#advanced-usage}

### TTL conditionnel {#conditional-ttl}

```typescript
// Set different TTL based on content type
const ttl = data.type === 'cache' ? 300000 : 3600000;
await storage.set(key, data, { ttl });
```

### Nettoyage manuel {#manual-cleanup}

```typescript
// Manually trigger a sweep of expired items; resolves with the number removed
const removed = await storage.cleanupExpired();
console.log(`Removed ${removed} expired items`);
```

### TTL avec chiffrement {#ttl-with-encryption}

```typescript
// Combine TTL with encryption
await storage.set('secure-temp', sensitiveData, {
  ttl: 600000, // 10 minutes
  encrypt: true,
  encryptionPassword: 'secret'
});
```

## Comportement selon la plateforme {#platform-specific-behavior}

### Web {#web}
- Utilise un minuteur JavaScript pour un nettoyage périodique tant que l’instance est active
- Le ralentissement des onglets en arrière-plan par le navigateur peut retarder le balayage
- Les valeurs expirées sont aussi supprimées à la lecture, y compris après un rechargement de page

### iOS/Android {#iosandroid}
- Utilise le même minuteur JavaScript dans la webview Capacitor tant que l’application est active
- La suspension en arrière-plan peut retarder le balayage
- Les valeurs expirées sont supprimées à la lecture suivante, après le retour de l’application

## Performances {#performance-considerations}

1. **Taille des lots** : adaptez `batchSize` au volume de vos données
2. **Intervalle de contrôle** : équilibrez nettoyage rapide et performance
3. **Taille du stockage** : le balayage lit chaque enregistrement, donc un gros stockage prend plus de temps
4. **Mémoire** : les éléments expirés occupent de la place jusqu’au nettoyage

## Bonnes pratiques {#best-practices}

1. **Des durées adaptées** :
   - Cache : 5-30 minutes
   - Session : 30 minutes - 2 heures
   - Temporaire : 1-24 heures
   - Long terme : des jours ou des semaines

2. **L’expiration glissante pour les données actives** :
   ```typescript
   await storage.set('active-session', data, {
     ttl: 1800000,
     sliding: true
   });
   ```

3. **Des étiquettes pour les opérations en masse** :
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

4. **Le suivi du nettoyage par la fonction `onExpire`** :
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

## Référence de l’API {#api-reference}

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

## Exemples {#examples}

### Panier d’achat avec TTL {#shopping-cart-with-ttl}

```typescript
// Cart expires after 1 hour of inactivity
await storage.set('shopping-cart', cartItems, {
  ttl: 3600000,
  sliding: true,
  tags: ['cart', 'user-123']
});
```

### Mise en cache de réponses d’API {#api-response-caching}

```typescript
// Cache API responses with different TTLs
await storage.set(`api-${endpoint}`, response, {
  ttl: endpoint.includes('/static') ? 86400000 : 300000
});
```

### Gestion de session {#session-management}

```typescript
// Session with absolute expiration
const sessionEnd = Date.now() + (8 * 3600000); // 8 hours
await storage.set('user-session', session, {
  expireAt: sessionEnd,
  encrypt: true
});
```

## Dépannage {#troubleshooting}

### Des éléments n’expirent pas {#items-not-expiring}

1. Vérifiez que le nettoyage automatique est activé
2. Vérifiez que les TTL sont en millisecondes
3. Vérifiez que l’intervalle de nettoyage est raisonnable
4. Lisez la clé : une valeur expirée renvoie `null` même si le balayage n’a pas encore eu lieu

### Problèmes de performance {#performance-issues}

1. Augmentez l’intervalle de nettoyage
2. Réduisez la taille des lots
3. Gardez les grosses données de courte durée dans leur propre instance

### Utilisation de la mémoire {#memory-usage}

1. Réduisez l’intervalle de nettoyage
2. Réduisez les TTL
3. Lancez le nettoyage à la main
4. Surveillez la taille du stockage

## Fonctionnalités liées {#related-features}

- [Chiffrement](./encryption.md) - Stockage protégé par chiffrement
- [Compression](./compression.md) - Réduire la place prise
- [Synchronisation](./sync.md) - Synchronisation entre onglets
- [Requêtes](./query.md) - Interroger les données stockées
