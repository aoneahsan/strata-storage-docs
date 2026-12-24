---
description: "API TTL в Strata Storage: относительный, абсолютный или скользящий срок действия значения, значения по умолчанию для экземпляра и управление очисткой."
---

# Управление сроком действия (TTL)

## Обзор {#overview}

TTL в Strata Storage автоматически завершает срок действия сохранённых элементов. Истёкшие элементы удаляются сами, поэтому хранилище не разрастается, а данные остаются свежими.

## Возможности {#features}

- **Автоматическое истечение**: элемент истекает через заданное время
- **Скользящий срок**: при желании TTL начинается заново при каждом обращении
- **Пакетная очистка**: несколько истёкших элементов удаляются за раз
- **Гибкая настройка**: TTL для отдельного элемента или общий
- **Все платформы**: работает в вебе, на iOS и Android

## Простое использование {#basic-usage}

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

## Опции конфигурации {#configuration-options}

### Общая настройка TTL {#global-ttl-configuration}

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

### Опции TTL для элемента {#per-item-ttl-options}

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

## Расширенное использование {#advanced-usage}

### TTL по условию {#conditional-ttl}

```typescript
// Set different TTL based on content type
const ttl = data.type === 'cache' ? 300000 : 3600000;
await storage.set(key, data, { ttl });
```

### Очистка вручную {#manual-cleanup}

```typescript
// Manually trigger a sweep of expired items; resolves with the number removed
const removed = await storage.cleanupExpired();
console.log(`Removed ${removed} expired items`);
```

### TTL вместе с шифрованием {#ttl-with-encryption}

```typescript
// Combine TTL with encryption
await storage.set('secure-temp', sensitiveData, {
  ttl: 600000, // 10 minutes
  encrypt: true,
  encryptionPassword: 'secret'
});
```

## Поведение на разных платформах {#platform-specific-behavior}

### Веб {#web}
- Пока экземпляр активен, периодическую очистку запускает интервал JavaScript
- Браузер замедляет фоновые вкладки, и очистка может запоздать
- Истёкшие значения удаляются и при чтении, в том числе после перезагрузки страницы

### iOS/Android {#iosandroid}
- Пока приложение активно, работает тот же интервал JavaScript в webview Capacitor
- Если приложение приостановлено в фоне, очистка может запоздать
- Истёкшие значения удаляются при первом чтении после возвращения в приложение

## О производительности {#performance-considerations}

1. **Размер пакета**: подберите `batchSize` под свой объём данных
2. **Интервал проверки**: найдите баланс между своевременной очисткой и скоростью
3. **Размер хранилища**: очистка читает каждую запись, поэтому большое хранилище обходится дольше
4. **Память**: истёкшие элементы занимают место, пока их не удалят

## Рекомендации {#best-practices}

1. **Выбирайте подходящий TTL**:
   - Кэш: 5-30 минут
   - Сессия: от 30 минут до 2 часов
   - Временные данные: 1-24 часа
   - Долгосрочные данные: дни или недели

2. **Включите скользящий срок для активных данных**:
   ```typescript
   await storage.set('active-session', data, {
     ttl: 1800000,
     sliding: true
   });
   ```

3. **Добавьте теги для массовых операций**:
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

4. **Следите за очисткой через колбэк `onExpire`**:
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

## Справочник API {#api-reference}

### Класс TTLManager {#ttlmanager-class}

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

## Примеры {#examples}

### Корзина с TTL {#shopping-cart-with-ttl}

```typescript
// Cart expires after 1 hour of inactivity
await storage.set('shopping-cart', cartItems, {
  ttl: 3600000,
  sliding: true,
  tags: ['cart', 'user-123']
});
```

### Кэширование ответов API {#api-response-caching}

```typescript
// Cache API responses with different TTLs
await storage.set(`api-${endpoint}`, response, {
  ttl: endpoint.includes('/static') ? 86400000 : 300000
});
```

### Управление сессией {#session-management}

```typescript
// Session with absolute expiration
const sessionEnd = Date.now() + (8 * 3600000); // 8 hours
await storage.set('user-session', session, {
  expireAt: sessionEnd,
  encrypt: true
});
```

## Устранение неполадок {#troubleshooting}

### Элементы не истекают {#items-not-expiring}

1. Проверьте, включена ли автоочистка
2. Убедитесь, что TTL задан в миллисекундах
3. Проверьте, что интервал очистки разумный
4. Прочитайте ключ: истёкшее значение возвращает `null`, даже если очистка ещё не запускалась

### Проблемы с производительностью {#performance-issues}

1. Увеличьте интервал очистки
2. Уменьшите размер пакета
3. Держите большие недолговечные данные в отдельном экземпляре

### Расход памяти {#memory-usage}

1. Уменьшите интервал очистки
2. Сократите TTL
3. Запустите очистку вручную
4. Следите за размером хранилища

## Связанные возможности {#related-features}

- [Шифрование](./encryption.md) — защищённое хранение
- [Сжатие](./compression.md) — меньше места под данные
- [Синхронизация](./sync.md) — между вкладками
- [Запросы](./query.md) — поиск по сохранённым данным
