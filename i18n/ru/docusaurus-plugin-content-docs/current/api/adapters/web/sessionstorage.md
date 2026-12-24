---
description: "Адаптер sessionStorage в Strata Storage хранит значения одной вкладки, пока её не закроют: подключение, опции, изоляция вкладок и очистка значений сессии."
---

# Адаптер SessionStorage

Хранилище браузера на время сессии, на основе API sessionStorage.

## Обзор {#overview}

Адаптер SessionStorage — временное хранилище, которое живёт, пока открыта вкладка или окно браузера. Когда вкладку закрывают, данные удаляются.

### Возможности {#capabilities}

| Возможность | Поддержка |
|---------|----------|
| Постоянство | 🔄 Только на время сессии |
| Синхронность | ✅ Да |
| Наблюдение за изменениями | ✅ Да (изменения в той же вкладке; между вкладками синхронизации нет) |
| Поиск | ✅ Да |
| Перебор | ✅ Да |
| Ёмкость | Зависит от браузера и свободного места на устройстве |
| Производительность | 🚀 Быстро |
| Поддержка TTL | ✅ Да (вручную) |
| Пакетные операции | ✅ Да |
| Поддержка транзакций | ❌ Нет |

:::info Общая область хранилища: принадлежность ключей
Эта область общая для всех скриптов источника. Начиная с 3.0.0 адаптер по умолчанию добавляет к ключам префикс `strata:`. С версии 2.9.0 он также проверяет обёртку `StorageValue`, поэтому `keys()`, очистка по TTL и `clear()` никогда не трогают данные, которые записала не эта библиотека. Ключ, записанный сюда кем-то другим, намеренно невидим для `keys()`; что именно пропускается, покажет `setLogLevel('debug')`. Полное объяснение: [Конфигурация ▸ принадлежность ключей](../../../configuration.md#key-ownership).
:::

## Использование {#usage}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();

// Explicitly use sessionStorage
await storage.set('sessionData', data, { storage: 'sessionStorage' });
```

## Конфигурация {#configuration}

```typescript
const storage = defineStorage({
  adapters: {
    sessionStorage: {
      prefix: 'session_'
    }
  }
});
```

### Опции конфигурации {#configuration-options}

- `prefix` (string): префикс физических ключей. По умолчанию на уровне экземпляра — `strata:`; эта опция адаптера имеет приоритет. Колбэков сериализации в `StrataConfig` нет.

## Возможности {#features}

### Изоляция вкладок {#tab-isolation}

```typescript
// Each tab has its own sessionStorage
// Tab 1
await storage.set('tabId', 'tab1', { storage: 'sessionStorage' });

// Tab 2 (different tab)
const tabId = await storage.get('tabId', { storage: 'sessionStorage' });
console.log(tabId); // null - different session
```

### Сохранение в пределах сессии {#session-persistence}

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

### Автоматическая очистка {#automatic-cleanup}

```typescript
// No manual cleanup needed - cleared when tab closes
await storage.set('tempData', data, { storage: 'sessionStorage' });
// Automatically cleared when user closes the tab
```

## Сценарии применения {#use-cases}

### 1. Многошаговые формы {#1-multi-step-forms}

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

### 2. Покупки в пределах сессии {#2-shopping-session}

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

### 3. Временное состояние страницы после входа {#3-temporary-signed-in-page-state}

Держите здесь только состояние интерфейса, которое можно восстановить, например выбранную вкладку или незаконченный поиск. Учётными данными пусть управляет ваша система аутентификации: значение в `sessionStorage` доступно скриптам страницы и не может доказать, что пользователь вошёл.

### 4. Управление состоянием страницы {#4-page-state-management}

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

## Поведение хранилища {#storage-behavior}

### Дублирование вкладки {#tab-duplication}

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

### Поведение при навигации {#navigation-behavior}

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

## Рекомендации {#best-practices}

### 1. Используйте для временного состояния {#1-use-for-temporary-state}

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

### 2. Предусмотрите восстановление {#2-implement-recovery}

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

### 3. Удаляйте чувствительные данные {#3-clean-up-sensitive-data}

```typescript
// Clear recreatable session data explicitly on sign-out.
class SecureSession {
  async logout() {
    await storage.clear({ storage: 'sessionStorage', prefix: 'session_' });
  }
}
```

### 4. Наладьте обмен между вкладками {#4-handle-tab-communication}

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

## Оптимизация производительности {#performance-optimization}

### 1. Сократите объём данных {#1-minimize-storage-size}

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

### 2. Группируйте операции {#2-batch-operations}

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

## О безопасности {#security-considerations}

### 1. Токены сессии {#1-session-tokens}

Не считайте user agent, источник или поле срока действия, сохранённые в браузере, доказательством действительного входа. Сервер должен проверять собственную сессию или токен доступа при каждом защищённом запросе. Старайтесь не держать многоразовые учётные данные в хранилище браузера.

### 2. Чувствительность данных {#2-data-sensitivity}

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

## Сравнение с LocalStorage {#comparison-with-localstorage}

| Возможность | SessionStorage | LocalStorage |
|---------|---------------|---------------|
| Постоянство | Сессия вкладки | Постоянно |
| Общий доступ | Только своя вкладка | Весь домен |
| Ёмкость | Зависит от браузера | Зависит от браузера |
| Применение | Временное состояние | Настройки пользователя |
| Автоочистка | Да (при закрытии вкладки) | Нет |

## Стратегия миграции {#migration-strategy}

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

## См. также {#see-also}

- [Обзор адаптеров](../README.md)
- [Адаптер LocalStorage](./localstorage.md) — постоянное хранилище
- [Адаптер памяти](./memory.md) — непостоянный вариант
