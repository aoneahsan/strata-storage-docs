---
title: "Руководство по миграции Strata Storage"
sidebar_position: 9
topics: [migration, capacitor, web]
description: "Перейдите на текущий Strata Storage: defineStorage() в вебе, отдельная регистрация адаптеров Capacitor, что будет с существующими ключами и как всё проверить."
---

# Руководство по миграции Strata Storage

Основной пакет экспортирует класс `Strata`, но `new Strata()` начинает **без зарегистрированных адаптеров**. Возьмите `defineStorage()` со стандартным веб-набором или явно зарегистрируйте адаптеры, прежде чем вызывать методы хранилища. Нативные адаптеры лежат в точке входа `strata-storage/capacitor`.

## С 4.x на 5.0 {#from-4x-to-50}

**Линейка 4.x закрыта, релизов в ней больше не будет.** Используйте 5.x.

**Неудачное чтение выбрасывает ошибку.** Раньше `get()` в четырёх нативных хранилищах, `localStorage`, `sessionStorage` и Cache API отвечал `null` и когда ничего не сохранено, и когда чтение не удалось. Теперь сбой завершается новой ошибкой `StorageReadError` (`code: 'STORAGE_READ_FAILED'`), а `null` означает, что ничего не сохранено. Если вы считаете `null` признаком того, что пользователь вышел, заблокированное хранилище ключей больше не выкинет людей из аккаунта.

```typescript
import { StorageReadError } from 'strata-storage';

try {
  const session = await storage.get('session', { storage: 'secure' });
  if (session === null) showSignIn();
} catch (error) {
  if (error instanceof StorageReadError) retryLater();
  else throw error;
}
```

**`secure` никогда не заменяется незашифрованным хранилищем.** При `defaultStorages: ['secure', 'localStorage']` и без зарегистрированных нативных адаптеров 4.x писала значение в `localStorage`. 5.0 выбрасывает ошибку. Задайте `allowInsecureFallback: 'web'`, чтобы разрешить это только в браузере, или `true`, чтобы разрешить везде. Любое другое незарегистрированное хранилище из списка по-прежнему пропускается, с одним предупреждением в консоли.

```typescript
const storage = defineStorage({
  defaultStorages: ['secure', 'localStorage'],
  allowInsecureFallback: 'web',
});
await registerCapacitorAdapters(storage);
```

**Готовый экземпляр `storage` переехал в `strata-storage/default`** вместе с `ensureInitialized` и экспортом по умолчанию. Импорт `strata-storage` больше не создаёт экземпляр. Один небольшой экспорт из него теперь весит 0,3 kB в gzip вместо 20,4 kB. Приложение, которое вызывает `defineStorage()`, по-прежнему несёт веб-адаптеры и вырастает на 0,9 kB.

```diff
- import { storage } from 'strata-storage';
+ import { storage } from 'strata-storage/default';
```

**`strata-storage/capacitor` сам импортирует `@capacitor/core`.** Раньше он искал плагин в `window.Capacitor`, а это работает, только когда приложение уже загрузило `@capacitor/core`. До этого все нативные хранилища сообщали, что недоступны, и так и оставались.

**Браузерная версия плагина больше не предлагает `secure`.** Она держала такие значения в обычной IndexedDB.

**Шифрование на Android использует ключи из Android Keystore** (AES-256-GCM для записей, HMAC-SHA256 для их имён) вместо устаревшего `EncryptedSharedPreferences` из Jetpack. Значения, записанные версией 4.x, переносятся в новый файл при первом чтении каждого; старая копия удаляется только после того, как новая записана на диск. Предупреждение Gradle об устаревшем API исчезло. Если старый файл напрямую открывает ваш собственный нативный код, читайте эти значения через Strata.

## Подключение в вебе {#web-setup}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await storage.set('draft', { title: 'First draft' });
const draft = await storage.get<{ title: string }>('draft');
```

Фабрика регистрирует веб-адаптеры и лениво инициализируется при первой операции. Вызывать `initialize()` самостоятельно необязательно. Если экземпляр создан вручную через `new Strata()`, перед использованием вызовите `registerWebAdapters(storage)` или `storage.registerAdapter(...)`.

## Подключение Capacitor {#capacitor-setup}

```typescript
import { Capacitor } from '@capacitor/core';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: Capacitor.isNativePlatform()
    ? ['sqlite', 'preferences', 'memory']
    : ['indexedDB', 'localStorage', 'memory'],
});
await registerCapacitorAdapters(storage);

await storage.set('draft', { title: 'First draft' });
```

На нативной платформе Capacitor `registerCapacitorAdapters()` регистрирует Preferences, SQLite, Secure и Filesystem, а затем обновляет экземпляр. В браузере нативная регистрация не меняется. Импортируйте функцию из подпутя Capacitor, а не из корня пакета.

## Существующие ключи {#existing-keys}

Веб-адаптеры `localStorage` и `sessionStorage` теперь записывают физические ключи с префиксом `strata:`. Собственные старые обёртки без префикса библиотека может перенести при чтении. Если внешний скрипт читает физический ключ напрямую до загрузки Strata, задайте `keyPrefix: false` и проверьте этот скрипт до обновления; как определяется принадлежность ключей, объяснено на странице [«Конфигурация»](./configuration.md#key-ownership).

## Проверка миграции {#verify-the-migration}

1. Соберите приложение с текущими экспортами пакета и проверьте регистрацию адаптеров в каждом своём экземпляре `new Strata()`.
2. Прочитайте известный ключ, записанный до обновления, запишите новое значение, перезагрузите страницу и прочитайте его.
3. На iOS и Android синхронизируйте нативный проект и пройдите [руководство по проверке на устройстве](./guides/platforms/device-verification.md). Тесты в браузере не доказывают сохранность в нативном хранилище.
