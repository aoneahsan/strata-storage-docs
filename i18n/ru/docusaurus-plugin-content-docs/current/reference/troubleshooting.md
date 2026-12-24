---
title: "Устранение неполадок Strata Storage"
topics: [troubleshooting, capacitor]
description: "Решения проблем со Strata Storage: установка и peer-зависимости, ошибки при работе, браузеры, iOS и Android, медленные вызовы, потеря данных и TypeScript."
---

# Устранение неполадок

Частые проблемы при работе со Strata Storage и их решения.

## Содержание {#table-of-contents}

- [Проблемы с установкой](#installation-issues)
- [Ошибки во время выполнения](#runtime-errors)
- [Проблемы на отдельных платформах](#platform-specific-issues)
- [Проблемы со скоростью](#performance-issues)
- [Проблемы с сохранностью данных](#data-persistence-issues)
- [Проблемы с TypeScript](#typescript-issues)

## Проблемы с установкой {#installation-issues}

### Пакет не найден {#package-not-found}

**Проблема**: `npm install strata-storage` завершается ошибкой «пакет не найден».

**Решение**:
```bash
# Clear npm cache
npm cache clean --force

# Try installing again
npm install strata-storage

# Or use specific version
npm install strata-storage@latest
```

### Предупреждения о peer-зависимостях {#peer-dependency-warnings}

**Проблема**: предупреждения об отсутствующих peer-зависимостях.

**Решение**: peer-зависимости необязательны. Установите только нужные:

```bash
# For React projects
npm install react

# For Vue projects
npm install vue

# For Angular projects
npm install @angular/core

# For Capacitor projects
npm install @capacitor/core
```

### Ошибки сборки при установке {#build-errors-during-installation}

**Проблема**: ошибки сборки нативного модуля на iOS/Android.

**Решение**:
```bash
# iOS: Update CocoaPods
cd ios && pod update && cd ..

# Android: Clean gradle cache
cd android && ./gradlew clean && cd ..

# Sync Capacitor
npx cap sync
```

## Ошибки во время выполнения {#runtime-errors}

### «Storage not initialized» {#storage-not-initialized}

**Проблема**: в экземпляре `Strata`, созданном вручную, нет зарегистрированных адаптеров или запрошенный адаптер недоступен.

**Решение**: возьмите `defineStorage()` со стандартными веб-адаптерами. Он инициализируется лениво:

```typescript
import { defineStorage } from 'strata-storage';
const storage = defineStorage();

await storage.set('key', 'value');
```

### «Failed to get key … is not valid JSON» в консоли {#failed-to-get-key--is-not-valid-json-in-the-console}

**Признак.** При каждой загрузке страницы появляется одно или несколько таких сообщений:

```
[strata-storage] Failed to get key _cltk from sessionStorage: SyntaxError: Unexpected token 's', "ts3hsf" is not valid JSON
[strata-storage] Failed to get key logger-level from localStorage: SyntaxError: Unexpected token 'w', "warn" is not valid JSON
```

**Исправлено в 2.9.0, обновитесь.** `yarn up strata-storage` (или `npm i strata-storage@latest`). Менять код и переносить данные не нужно: ваши ключи останутся на своих местах.

**Что происходило.** `localStorage` и `sessionStorage` общие со всеми остальными скриптами источника, а префикс ключа у веб-адаптеров до 3.0.0 был пуст, поэтому проверка по имени подходила к каждому ключу источника, в том числе к чужим. Адаптер разбирал каждый как JSON и сообщал о неудаче на уровне `error`. `_cltk` — ключ сессии Microsoft Clarity; обычно причина в теге аналитики, а не в вашем коде. Те, кто направлял журнал в Sentry, получали по одному отчёту на каждый чужой ключ при каждой очистке.

Были ещё два последствия, и оба закрыты тем же исправлением: `keys()` возвращал ключи, которых библиотека не писала, а очистка по TTL могла **удалить** чужой ключ, если в его JSON случайно было истёкшее поле `expires`.

**Начиная с 2.9.0** адаптер считает ключ своим, только если сохранённое значение — обёртка `StorageValue`. Чужие ключи тихо пропускаются: если значение не наше, значит, ключ принадлежит кому-то другому, и это не ошибка. Чтобы увидеть, что пропускается:

```typescript
import { setLogLevel } from 'strata-storage';
setLogLevel('debug');
// [strata-storage] sessionStorage: skipping key "_cltk" — value is not readable as
// sessionStorage data (not written by this adapter).
```

**Если обновиться пока нельзя**, поднимите уровень журнала так, чтобы вывод `error` не показывался (`setLogLevel('silent')`; учтите, что вместе с ним замолчат и настоящие ошибки), или создайте `Strata` напрямую и зарегистрируйте только нужные адаптеры. На 2.9.0 ни то ни другое не требуется.

### «Operation 'subscribe' is not supported by indexedDB adapter» {#operation-subscribe-is-not-supported-by-indexeddb-adapter}

**Признак.** `storage.subscribe(cb)` без опций выбрасывает ошибку, и часто из-за неё не запускается приложение:

```
NotSupportedError: Operation 'subscribe' is not supported by indexedDB adapter
```

**Исправлено в 2.9.0, обновитесь.** Подписка без указанного хранилища расходилась по всем зарегистрированным адаптерам, а `indexedDB`, `cookies` и `cache` не умеют посылать события изменения. Поэтому описанная форма «слушать все адаптеры» не работала в любом экземпляре по умолчанию. Теперь хранилища, за которыми нельзя наблюдать, пропускаются, и вы подписываетесь на те, что умеют сообщать об изменениях.

**Обходной путь до 2.9.0** (он по-прежнему верен и точнее, если вас интересует одно хранилище):

```typescript
storage.subscribe(cb, { storage: 'localStorage' });
```

### QuotaExceededError {#quotaexceedederror}

**Проблема**: превышена квота хранилища браузера.

**Решение**: `localStorage` и `sessionStorage` вмещают около 5 MB на источник. Большие значения держите в IndexedDB, а перед новой попыткой удалите истёкшие:

```typescript
import { QuotaExceededError } from 'strata-storage';

try {
  await storage.set('data', largeData, { storage: 'localStorage' });
} catch (error) {
  if (!(error instanceof QuotaExceededError)) throw error;
  await storage.cleanupExpired();
  await storage.set('data', largeData, { storage: 'indexedDB' });
}
```

### EncryptionError {#encryptionerror}

**Проблема**: шифрование или расшифровка завершаются ошибкой.

**Решение**:

```typescript
// Ensure encryption is properly configured
const storage = defineStorage({
  encryption: {
    enabled: true,
    password: 'your-password' // Use consistent password
  }
});

// Don't change password after storing encrypted data
// or you won't be able to decrypt it
```

### StorageNotAvailableError {#storagenotavailableerror}

**Проблема**: запрошенный адаптер хранилища недоступен.

**Решение**:

```typescript
// Check available storage types first
const storage = defineStorage();

const available = storage.getAvailableStorageTypes();
console.log('Available:', available);

// Use available storage type
if (available.includes('indexedDB')) {
  await storage.set('key', 'value', { storage: 'indexedDB' });
} else {
  // Fallback to default
  await storage.set('key', 'value');
}
```

## Проблемы на отдельных платформах {#platform-specific-issues}

### В браузерах {#web-browser-issues}

#### Приватный режим (инкогнито) {#privateincognito-mode}

**Проблема**: хранилище не работает в приватном режиме.

**Решение**: используйте адаптер памяти как запасной вариант:

```typescript
const storage = defineStorage({
  defaultStorages: ['localStorage', 'indexedDB', 'memory']
});
```

#### В Safari отключён localStorage {#safari-localstorage-disabled}

**Проблема**: localStorage отключён в настройках конфиденциальности Safari.

**Решение**: автоматический запасной вариант уже встроен; можно настроить его и вручную:

```typescript
const storage = defineStorage({
  defaultStorages: ['indexedDB', 'memory'] // Skip localStorage
});
```

#### Разные источники {#cross-origin-issues}

**Проблема**: не удаётся обратиться к хранилищу из другого источника.

**Решение**: браузер держит хранилища разных источников отдельно. Передайте значение через `postMessage`, укажите источник, которому отправляете, и проверяйте источник того, что получаете:

```typescript
// In the iframe
window.parent.postMessage({ theme: 'dark' }, 'https://app.example.com');

// In the parent
window.addEventListener('message', async (event) => {
  if (event.origin !== 'https://widget.example.com') return;
  await storage.set('theme', event.data.theme);
});
```

### На iOS {#ios-issues}

#### Keychain не читается после перезагрузки {#keychain-read-fails-after-a-restart}

**Проблема**: на iOS адаптер `secure` выбрасывает `StorageReadError`.

**Решение**: после перезагрузки элементы Keychain нельзя прочитать, пока устройство хотя бы раз не разблокируют. Если приложение работает в фоне, повторите попытку, когда оно выйдет на передний план. Не считайте эту ошибку признаком того, что ничего не сохранено. Разрешения на Face ID Strata не запрашивает, поэтому запись для него в `Info.plist` не нужна.

#### Данные пропали после обновления приложения {#data-lost-after-app-update}

**Проблема**: после обновления приложения данные исчезают.

**Решение**: значения в собственном хранилище WebView система может очистить. В нативном приложении держите всё, что должно сохраниться, в нативном адаптере:

```typescript
await storage.set('key', 'value', { storage: 'preferences' });
```

#### База SQLite не открывается {#sqlite-database-cant-be-opened}

**Проблема**: не удаётся создать или открыть базу SQLite.

**Решение**: Strata создаёт базу в папке документов приложения, поэтому задавать путь не нужно. Запустите `npx cap sync`, пересоберите приложение и прочитайте нативное сообщение в ошибке.

### На Android {#android-issues}

#### Сбой шифрования SharedPreferences {#sharedpreferences-encryption-fails}

**Проблема**: адаптер `secure` выбрасывает ошибку.

**Решение**: Strata Storage 5.x требует Android API 26 или новее. Проверьте версию Android на устройстве и `minSdk` в объединённом манифесте, затем посмотрите нативное исключение адаптера Secure. Не повторяйте запись чувствительных данных через незашифрованный адаптер.

Если `StorageReadError` сообщает, что данные зашифрованы ключом, которого на этом устройстве нет («not on this device»), значит, данные приложения восстановлены из резервной копии: ключ Android никогда не копирует. Вызовите `await storage.clear({ storage: 'secure' })` и попросите пользователя войти снова.

#### База SQLite заблокирована {#sqlite-database-locked}

**Проблема**: ошибка о заблокированной базе данных.

**Решение**: создайте один экземпляр и импортируйте его везде, где он нужен:

```typescript
// storage.ts
export const storage = defineStorage();
```

## Проблемы со скоростью {#performance-issues}

### Медленная запись {#slow-writes}

**Проблема**: данные записываются медленно.

**Решение**: запускайте независимые записи одновременно и отключите сжатие для небольших значений:

```typescript
await Promise.all([
  storage.set('key1', 'value1'),
  storage.set('key2', 'value2'),
  storage.set('key3', 'value3')
]);

await storage.set('small', 'value', { compress: false });
```

### Медленное чтение {#slow-reads}

**Проблема**: данные читаются медленно.

**Решение**: читайте независимые ключи одновременно, а часто нужное значение держите в состоянии приложения. Запрос читает все записи хранилища, поэтому, если ключ известен, используйте `get()`:

```typescript
const values = await Promise.all(
  ['key1', 'key2', 'key3'].map((key) => storage.get(key))
);
```

### Большой расход памяти {#high-memory-usage}

**Проблема**: приложение занимает слишком много памяти.

**Решение**: задайте адаптеру памяти предел в байтах, а большие значения держите в IndexedDB или SQLite:

```typescript
const storage = defineStorage({
  adapters: { memory: { maxSize: 5 * 1024 * 1024 } }
});

await storage.set('large', bigData, { storage: 'indexedDB' });
```

## Проблемы с сохранностью данных {#data-persistence-issues}

### Данные не сохраняются {#data-not-persisting}

**Проблема**: после перезагрузки страницы данные исчезают.

**Решение**:

```typescript
// Don't use sessionStorage or memory for persistent data
await storage.set('key', 'value', {
  storage: 'localStorage' // Persists across sessions
});

// Or use default (picks best persistent storage)
await storage.set('key', 'value');
```

### Данные пропали после обновления браузера {#data-lost-after-browser-update}

**Проблема**: обновление браузера очищает хранилище.

**Решение**: храните данные в нескольких местах:

```typescript
// Store in both localStorage and IndexedDB
await storage.set('important', value, { storage: 'localStorage' });
await storage.set('important', value, { storage: 'indexedDB' });

// Implement backup
async function backupData() {
  const keys = await storage.keys(undefined, { storage: 'indexedDB' });
  const data = Object.fromEntries(await Promise.all(
    keys.map(async (key) => [key, await storage.get(key, { storage: 'indexedDB' })])
  ));
  return data; // Encrypt and transfer through your own authenticated backup API.
}
```

### Данные не удаляются по TTL {#ttl-not-expiring-data}

**Проблема**: по истечении TTL данные не удаляются автоматически.

**Решение**: убедитесь, что очистка по TTL включена:

```typescript
const storage = defineStorage({
  ttl: {
    autoCleanup: true,
    cleanupInterval: 60000 // Check every minute
  }
});

// Verify TTL is set correctly
await storage.set('temp', 'value', {
  ttl: 5000 // 5 seconds
});

// Wait and check
setTimeout(async () => {
  const value = await storage.get('temp'); // Should be null
  console.log(value);
}, 6000);
```

## Проблемы с TypeScript {#typescript-issues}

### Ошибки типов {#type-errors}

**Проблема**: ошибки типов TypeScript.

**Решение**:

```typescript
// Use generic types
interface User {
  id: number;
  name: string;
}

const storage = defineStorage();

// Type-safe operations
await storage.set<User>('user', { id: 1, name: 'John' });
const user = await storage.get<User>('user');

// user is typed as User | null
if (user) {
  console.log(user.name); // Type-safe
}
```

### Нет определений типов {#missing-type-definitions}

**Проблема**: ошибки импорта или отсутствующие типы.

**Решение**:

```typescript
// Ensure types are imported correctly
import { defineStorage, type StrataConfig } from 'strata-storage';

// Or use namespace imports
import * as StrataStorage from 'strata-storage';
const storage = StrataStorage.defineStorage();
```

### Типы интеграций с фреймворками {#framework-integration-types}

**Проблема**: ошибки типов в React/Vue/Angular.

**Решение**:

```typescript
// React
import { useStorage } from 'strata-storage/react';

function MyComponent() {
  const [value, setValue, loading] = useStorage<string>('key');
  // value is typed as string | null
}

// Vue
import { useStorage } from 'strata-storage/vue';

interface MyData {
  value: string;
}

const { value, loading } = useStorage<MyData>('key');
// value is Ref<MyData | null>
```

## Проблема осталась? {#still-having-issues}

Если ничего не помогло:

1. **Загляните в частые вопросы**: [FAQ](./faq.md)
2. **Поищите в документации**: [документация](https://stratastorage-docs.aoneahsan.com)
3. **Включите режим отладки**:
   ```typescript
   const storage = defineStorage({
     debug: { enabled: true, verbosity: 'verbose' }
   });
   ```
4. **Напишите нам**: [сообщить о проблеме](https://stratastorage.aoneahsan.com/contact)

Описывая проблему, укажите:
- версию Strata Storage
- платформу (веб/iOS/Android)
- версию браузера и ОС
- минимальный код, на котором проблема повторяется
- сообщения об ошибках и трассировку стека
- что вы уже пробовали

## Где получить помощь {#getting-help}

- **Связаться с нами или сообщить о проблеме**: [stratastorage.aoneahsan.com/contact](https://stratastorage.aoneahsan.com/contact)
- **Документация**: [stratastorage-docs.aoneahsan.com](https://stratastorage-docs.aoneahsan.com)
- **Почта**: aoneahsan@gmail.com
