---
sidebar_position: 8
description: "Настройка Strata Storage: платформа, порядок хранилищ, опции адаптеров IndexedDB, веб-хранилищ, cookie и SQLite, а также шифрование, сжатие и TTL."
---

# Конфигурация

У Strata Storage много опций конфигурации, чтобы подстроить поведение под вашу задачу.

## Обзор конфигурации {#configuration-overview}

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

## Опции конфигурации {#configuration-options}

### Platform {#platform}

Strata определяет платформу сама, но её можно задать вручную:

```typescript
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  platform: 'ios' // Force iOS behavior
});
await registerCapacitorAdapters(storage);
```

Одна опция `platform` нативные адаптеры не регистрирует. Запускайте этот код в приложении Capacitor на устройстве.

**Варианты:**
- `'web'` — браузер
- `'ios'` — нативная iOS (Capacitor)
- `'android'` — нативный Android (Capacitor)
- `'node'` — среда Node.js

### Хранилища по умолчанию {#default-storages}

Задайте порядок предпочтения. Strata возьмёт первое доступное:

```typescript
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: ['sqlite', 'preferences', 'memory']
});
await registerCapacitorAdapters(storage);
```

Зарегистрируйте нативные адаптеры, прежде чем читать или писать в `sqlite` или `preferences` на устройстве.

**Варианты для веба:**
- `'memory'` — хранение в памяти
- `'localStorage'` — localStorage браузера
- `'sessionStorage'` — sessionStorage браузера
- `'indexedDB'` — база данных IndexedDB
- `'cookies'` — HTTP-cookie
- `'cache'` — это Cache API

**Варианты для мобильных:**
- `'preferences'` — нативные настройки (UserDefaults/SharedPreferences)
- `'sqlite'` — база данных SQLite
- `'secure'` — Keychain (iOS) / шифрование Android Keystore
- `'filesystem'` — хранение в файловой системе

### Настройка адаптеров {#adapter-configuration}

#### IndexedDB {#indexeddb}

```typescript
adapters: {
  indexedDB: {
    dbName: 'MyDatabase',    // Database name
    version: 1               // Database version
  }
}
```

#### LocalStorage и SessionStorage {#localstoragesessionstorage}

```typescript
adapters: {
  localStorage: {
    prefix: 'app_'           // Key prefix
  }
}
```

#### Cookie {#cookies}

```typescript
adapters: {
  cookies: {
    secure: true,            // HTTPS only
    sameSite: 'lax'          // 'strict' | 'lax' | 'none'
  }
}
```

#### SQLite (мобильные) {#sqlite-mobile}

```typescript
adapters: {
  sqlite: {
    filename: 'app.db'       // Database file name
  }
}
```

> Нативная SQLite принимает и опции `database` / `table` для отдельного вызова (их передают в `get`/`set` и другие методы), чтобы обращаться к нескольким физическим хранилищам. См. справочник адаптера SQLite.

### Настройка шифрования {#encryption-configuration}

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

### Настройка сжатия {#compression-configuration}

```typescript
compression: {
  enabled: true,            // Enable/disable compression
  algorithm: 'lz',          // only the bundled zero-dependency LZ codec is supported
  threshold: 1024           // Min size to compress (bytes)
}
```

### Настройка синхронизации {#sync-configuration}

```typescript
sync: {
  enabled: true,                // Enable cross-tab sync
  storages: ['localStorage'],   // Storages to sync (cross-tab fallback is localStorage-only)
  conflictResolution: 'latest'  // 'latest' | 'merge' | custom function
}
```

> Синхронизация между вкладками использует `BroadcastChannel`, если он доступен, а иначе — события `storage`. Браузеры посылают события `storage` другим вкладкам только для `localStorage`; `sessionStorage` привязан к своей вкладке и в другие изменения не передаёт.

### Настройка TTL {#ttl-configuration}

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

## Конфигурация для разных сред {#environment-specific-configuration}

### Разработка {#development}

```typescript
const devConfig = {
  encryption: { enabled: false }, // Disable for debugging
  compression: { enabled: false },
  sync: {
    enabled: true
  }
};
```

### Продакшен {#production}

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

## Выбор хранилища {#storage-selection}

Именованных «стратегий» в Strata нет. Перечислите нужные хранилища в `defaultStorages` по порядку предпочтения, и Strata возьмёт первое, доступное на текущей платформе:

```typescript
const storage = defineStorage({
  // Try persistent stores first, fall back to memory as a last resort
  defaultStorages: ['indexedDB', 'localStorage', 'memory']
});
```

### `allowInsecureFallback` {#allowinsecurefallback}

`boolean | 'web'`, по умолчанию `false`. Определяет, может ли экземпляр, в списке которого есть `secure`, взять незашифрованное хранилище, если зашифрованного нет. При значении по умолчанию выбрасывается ошибка. `'web'` разрешает такую замену только в браузере.

```typescript
defineStorage({
  defaultStorages: ['secure', 'localStorage'],
  allowInsecureFallback: 'web',
});
```

:::danger `defaultStorages` — это не список регистрации
Это порядок предпочтения для выбора адаптера **по умолчанию** и порядок запасных вариантов, если какой-то непригоден. `keys()`, `clear()` и `size()` без явного `storage` охватывают все зарегистрированные адаптеры; `subscribe()` слушает те зарегистрированные адаптеры, которые поддерживают события изменения. Если указать здесь одно хранилище, остальные всё равно будут зарегистрированы и попадут под очистку.

Чтобы полностью исключить адаптер, скажите это явно:

```typescript
const storage = defineStorage({
  defaultStorages: ['localStorage'],
  adapters: { sessionStorage: false, indexedDB: false, cookies: false, cache: false },
});
```

Начиная с 2.9.0 `adapters: { <name>: false }` пропускает **регистрацию**, а не только инициализацию. (До 2.9.0 пропускалась только инициализация: адаптер всё равно регистрировался и очищался, и поэтому `defaultStorages` выглядел списком регистрации, который игнорируют.)
:::

## Префикс ключа и миграция 3.0.0 {#key-prefix}

Начиная с **3.0.0** ключи `localStorage` и `sessionStorage` записываются с префиксом **`strata:`** (экспортируется как `DEFAULT_WEB_KEY_PREFIX`). Существующие данные переносятся сами при чтении.

```typescript
const storage = defineStorage();                              // keys at `strata:<key>`
const legacy  = defineStorage({ keyPrefix: false });          // pre-3.0, bare keys
const custom  = defineStorage({ keyPrefix: 'myapp:' });       // your own
const noMove  = defineStorage({ migrateLegacyKeys: false });  // don't adopt 2.x entries
```

:::danger Задайте `keyPrefix: false`, если физический ключ читает что-то вне этой библиотеки
Скрипт темы, который работает до первой отрисовки и до загрузки модулей, или логгер, который читает свой уровень, знают точное имя ключа, а префикс меняет его у них под ногами. Миграция сохраняет доступ к *данным* через эту библиотеку; код, в котором ключ прописан жёстко, она исправить не может.
:::

**Как работает миграция.** Если по `strata:<key>` ничего нет, проверяется ключ без префикса, `<key>`; если значение наше, оно переносится под префикс и возвращается. Это происходит **по одному ключу, при чтении**, и никогда не массово: массовый перенос забрал бы все обёртки без префикса в источнике, в том числе ключи экземпляра, который от префикса отказался, или соседнего приложения, оставшегося на 2.x. Значение без обёртки **не забирается никогда**, а значение, которое уже лежит под ключом с префиксом, **никогда не перезаписывается**. `keys()` показывает и ещё не перенесённые записи, чтобы список был полным, но сам список ничего не переносит.

Без изменений остаются `cookies` (там уже `strata_`), `indexedDB` и `cache` (именованные хранилища), `memory` (собственная Map) и `url` (у параметров уже есть префикс). `namespace` — отдельный механизм: физический ключ выглядит как `<keyPrefix><namespace>:<key>`.

## Общие области хранилища и принадлежность ключей {#key-ownership}

`localStorage`, `sessionStorage` и cookie общие для всех скриптов источника, а в `localStorage` и `sessionStorage` начиная с 3.0.0 по умолчанию используется префикс `strata:`. **С версии 2.9.0 адаптер узнаёт свои данные по форме**: ключ свой, только если сохранённое значение — обёртка `StorageValue`. Поэтому `keys()`, очистка по TTL и `clear()` никогда не трогают данные, которые записала не эта библиотека.

Что из этого следует:

- Ключ, записанный в ту же область кем-то другим, для `keys()` невидим, и это **сделано намеренно**.
- Значение, которое мы не можем прочитать, пропускается с записью уровня `debug`, а не как ошибка: это признак чужого ключа, обычное дело в общей области.
- `setLogLevel('debug')` (экспортируется) называет каждый пропущенный ключ и причину.

Задавать `namespace` или `prefix` адаптера по-прежнему стоит ради порядка в ключах. Но от чужих ключей библиотеку теперь удерживает не это.


## Свои схемы конфигурации {#custom-configuration-patterns}

### Несколько экземпляров {#multi-instance-configuration}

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

Если вы включаете ещё и шифрование, передавайте пароль из безопасного источника во время работы.

### Подключаемые возможности {#optional-features}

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

При включённом шифровании нужен пароль из безопасного источника во время работы; см. [руководство по шифрованию](./guides/features/encryption.md).

## Проверка конфигурации {#validation}

При инициализации выбирается первый доступный зарегистрированный адаптер из `defaultStorages`. Шифрование можно включить и без пароля на экземпляре, если каждая зашифрованная операция передаёт `encryptionPassword`:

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

## Что дальше {#next-steps}

- Посмотрите [адаптеры хранилищ](./api/adapters/README.md)
- Узнайте о [шифровании](./guides/features/encryption.md)
- Прочитайте о [приёмах кэширования](./guides/patterns/caching.md)
