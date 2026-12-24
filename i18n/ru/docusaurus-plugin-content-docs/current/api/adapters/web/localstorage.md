---
description: "Адаптер localStorage в Strata Storage: постоянное хранилище браузера с префиксом ключа strata:, общие области хранилища, события из других вкладок и опции."
---

# Адаптер LocalStorage

Постоянное хранилище браузера на основе API localStorage.

## Обзор {#overview}

Адаптер LocalStorage — простое синхронное постоянное хранилище в браузере. Данные сохраняются между сессиями браузера и перезагрузками страницы.

### Возможности {#capabilities}

| Возможность | Поддержка |
|---------|----------|
| Постоянство | ✅ Да |
| Синхронность | ✅ Да |
| Наблюдение за изменениями | ✅ Да (в пределах источника) |
| Поиск | ✅ Да |
| Перебор | ✅ Да |
| Ёмкость | Зависит от браузера и свободного места на устройстве |
| Производительность | 🚀 Быстро |
| Поддержка TTL | ✅ Да (вручную) |
| Пакетные операции | ✅ Да |
| Поддержка транзакций | ❌ Нет |

## Общие области хранилища {#shared-storage-areas}

`localStorage` общий для всех скриптов источника. Начиная с 3.0.0 этот адаптер по умолчанию добавляет к ключам префикс `strata:`. Задавайте `keyPrefix: false`, только если другой скрипт должен читать точный физический ключ; старые ключи без префикса могут перенестись при чтении.

**С версии 2.9.0 адаптер узнаёт свои данные по форме**: ключ считается своим, только если сохранённое значение десериализуется в обёртку `StorageValue`. Всё остальное пропускается.

Что это значит на практике:

- `keys()` возвращает только ключи, которые записала эта библиотека. Ключ, помещённый в `localStorage` кем-то другим, для неё невидим, и это **сделано намеренно**.
- Очистка по TTL и `clear()` никогда не читают, не удаляют и не пишут в журнал данные другого приложения.
- Чужое значение — **не ошибка**, а признак того, что ключ принадлежит кому-то ещё. Оно пропускается с записью уровня `debug`. `logger.error` оставлен для ключа с нашей обёрткой, который всё равно не читается, и для настоящего сбоя доступа к хранилищу, например заблокированного источника.

```typescript
import { setLogLevel } from 'strata-storage';
setLogLevel('debug');   // names every skipped key and why
```

:::note До версии 2.9.0
С пустым префиксом адаптер считал своими все ключи источника. При каждой очистке по TTL он писал в журнал `Failed to get key <foreign-key> from localStorage: SyntaxError…`, возвращал чужие ключи из `keys()` и мог удалить чужой ключ, в JSON которого случайно оказалось истёкшее поле `expires`. Задавать префикс или пространство имён по-прежнему полезно для порядка в ключах, но от чужих ключей библиотеку теперь удерживает не это.
:::

## Использование {#usage}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();

// Explicitly use localStorage
await storage.set('preference', value, { storage: 'localStorage' });
```

## Конфигурация {#configuration}

```typescript
const storage = defineStorage({
  adapters: {
    localStorage: {
      prefix: 'myapp_'
    }
  }
});
```

### Опции конфигурации {#configuration-options}

- `prefix` (string): префикс физических ключей этого адаптера. На уровне экземпляра `keyPrefix` по умолчанию равен `strata:`, его можно задать как `false`, если ключи читает известный вам сторонний код; префикс адаптера имеет приоритет. Свои значения адаптер по-прежнему узнаёт по форме обёртки.

## Возможности {#features}

### Синхронизация между вкладками {#cross-tab-synchronization}

```typescript
// Changes are synchronized across tabs
storage.subscribe((change) => {
  if (change.source === 'remote') {
    console.log(`Tab updated ${change.key}`);
  }
}, { storage: 'localStorage' });
```

### Хранение в пределах домена {#domain-persistence}

```typescript
// Data persists for the domain
await storage.set('userData', user, { storage: 'localStorage' });
// Available after browser restart
```

### Синхронные операции {#synchronous-operations}

```typescript
// LocalStorage operations are synchronous under the hood
// But Strata wraps them in promises for consistency
const value = await storage.get('key', { storage: 'localStorage' });
```

## Сценарии применения {#use-cases}

### 1. Настройки пользователя {#1-user-preferences}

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

### 2. Сохранение черновика формы {#2-form-draft-saving}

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

### 3. Корзина {#3-shopping-cart}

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

### 4. Офлайн-очередь {#4-offline-queue}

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

## Лимиты хранилища {#storage-limits}

Лимиты хранилища зависят от браузера, устройства, источника, приватного режима и свободного места на диске. Считайте ошибку квоты возможным исходом записи и не рассчитывайте на фиксированную ёмкость в каком-то браузере.

### Обработка ошибок квоты {#handling-quota-errors}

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

## Ограничения между источниками {#cross-origin-limitations}

```typescript
// LocalStorage is bound to origin (protocol + domain + port)
// https://example.com cannot access http://example.com localStorage
// example.com:3000 cannot access example.com:3001 localStorage

// Use a consistent origin or implement cross-origin communication
if (window.location.origin === 'https://app.example.com') {
  await storage.set('data', value, { storage: 'localStorage' });
}
```

## Рекомендации {#best-practices}

### 1. Используйте префиксы {#1-use-prefixes}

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

### 2. Ведите версии данных {#2-implement-versioning}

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

### 3. Обрабатывайте события хранилища {#3-handle-storage-events}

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

### 4. Сжимайте большие данные {#4-compress-large-data}

```typescript
import { defineStorage } from 'strata-storage';

const compressedStorage = defineStorage({ compression: { enabled: true } });
await compressedStorage.set('largeData', data, {
  storage: 'localStorage',
  compress: true,
});
```

Сжатие работает, только если у экземпляра задано `compression.enabled: true`; одного флага при записи мало, компрессор он не создаёт. Значение может остаться несжатым, если меньше оно не станет.

## О производительности {#performance-considerations}

### 1. Блокирующие операции {#1-blocking-operations}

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

### 2. Сериализация в JSON {#2-json-serialization}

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

## О безопасности {#security-considerations}

### 1. Никаких чувствительных данных {#1-no-sensitive-data}

Не храните пароли от аккаунтов ни в одном клиентском адаптере. `localStorage` браузера доступен для чтения скриптам источника. Приложение Capacitor может зарегистрировать нативный адаптер `secure` для учётных данных, которые остаются на устройстве, но это не серверная сессия аутентификации и не запасной вариант для браузера.

### 2. Уязвимости XSS {#2-xss-vulnerabilities}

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

## Миграция и запасные варианты {#migration-and-fallbacks}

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

## Отладка {#debugging}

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

## См. также {#see-also}

- [Обзор адаптеров](../README.md)
- [Адаптер SessionStorage](./sessionstorage.md) — хранилище на время сессии
- [Адаптер IndexedDB](./indexeddb.md) — хранилище для больших объёмов
- [Руководство по синхронизации между вкладками](../../../guides/features/sync.md)
