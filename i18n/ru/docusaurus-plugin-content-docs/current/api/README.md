---
description: "Справочник API Strata Storage: класс Strata, определения типов и классы ошибок, все адаптеры для веба и Capacitor и подключаемые модули возможностей."
---

# Справочник API

Полная документация API Strata Storage.

## Основной API {#core-api}

### [Класс Strata](./core/strata.md) {#strata-class}
Главный класс для работы с хранилищем. В нём есть методы для всех операций хранения.

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage(config);
```

### [Определения типов](./core/types.md) {#type-definitions}
Интерфейсы и определения типов TypeScript, которые используются во всей библиотеке.

### [Классы ошибок](./core/errors.md) {#error-classes}
Собственные классы ошибок, с которыми проще обрабатывать сбои и отлаживать код.

## Адаптеры хранилищ {#storage-adapters}

### [Обзор адаптеров](./adapters/README.md) {#adapter-overview}
Какие адаптеры есть и что умеет каждый из них.

### Веб-адаптеры {#web-adapters}
- [Адаптер памяти](./adapters/web/memory.md) — хранение в оперативной памяти
- [Адаптер LocalStorage](./adapters/web/localstorage.md) — постоянное хранилище браузера
- [Адаптер SessionStorage](./adapters/web/sessionstorage.md) — хранилище на время сессии
- [Адаптер IndexedDB](./adapters/web/indexeddb.md) — база данных для больших объёмов
- [Адаптер cookie](./adapters/web/cookies.md) — хранение в HTTP-cookie
- [Адаптер Cache](./adapters/web/cache.md) — хранение в кэше Service Worker

### Адаптеры Capacitor {#capacitor-adapters}
- [Адаптер Preferences](./adapters/capacitor/preferences.md) — нативные настройки
- [Адаптер SQLite](./adapters/capacitor/sqlite.md) — хранение в базе данных SQL
- [Адаптер Secure](./adapters/capacitor/secure.md) — защищённое хранилище с шифрованием
- [Адаптер Filesystem](./adapters/capacitor/filesystem.md) — хранение в файлах

## Возможности {#features}

### [Шифрование](./features/encryption.md) {#encryption}
Шифрование AES-GCM для защищённого хранения данных.

```typescript
const encrypted = await encryptionManager.encrypt(data, password);
const decrypted = await encryptionManager.decrypt(encrypted, password);
```

### [Сжатие](./features/compression.md) {#compression}
Сжатие на основе LZ, чтобы данные занимали меньше места.

```typescript
const compressed = await compressionManager.compress(data);
const decompressed = await compressionManager.decompress(compressed);
```

### [Синхронизация](./features/sync.md) {#synchronization}
Синхронизация между вкладками и окнами.

```typescript
storage.subscribe((change) => {
  console.log('Storage changed:', change);
});
```

### [Срок действия (TTL)](./features/ttl.md) {#ttl-management}
Срок жизни значений с автоматическим истечением.

```typescript
await storage.set('temp', data, { ttl: 60000 }); // Expires in 1 minute
```

### [Запросы](./features/query.md) {#query-engine}
Расширенный поиск по сохранённым данным.

```typescript
const results = await storage.query({
  tags: { $in: ['important'] },
  created: { $gt: new Date('2024-01-01') }
});
```

### [Утилиты миграции](./features/migration.md) {#migration-utilities}
Инструменты для переноса данных между версиями схемы.

> **Экспериментально:** `MigrationManager` экспортируется из `strata-storage`, но это отдельная утилита уровня адаптера. Через `StrataConfig` она **не** настраивается (у `new Strata(...)` нет опции `migrations`) и работает напрямую с инициализированным адаптером.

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

## Краткая справка {#quick-reference}

### Основные операции {#basic-operations}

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

### Дополнительные операции {#advanced-operations}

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

### Вспомогательные функции {#utility-functions}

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

## Интеграция с фреймворками {#framework-integration}

- [Хуки React](../examples/frameworks/react.md)
- [Композаблы Vue](../examples/frameworks/vue.md)
- [Сервисы Angular](../examples/frameworks/angular.md)

## Что дальше {#next-steps}

- Прочитайте описание [API класса Strata](./core/strata.md)
- Посмотрите [адаптеры хранилищ](./adapters/README.md)
- Узнайте о [дополнительных возможностях](./features/encryption.md)
