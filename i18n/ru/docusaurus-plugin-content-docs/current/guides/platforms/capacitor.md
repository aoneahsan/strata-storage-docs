---
title: "Руководство по платформе Capacitor"
topics: [capacitor, ios, android]
description: "Strata Storage в приложении Capacitor: зарегистрируйте нативные адаптеры preferences, sqlite, secure и filesystem из strata-storage/capacitor и проверьте их."
---

# Руководство по платформе Capacitor

Веб-адаптеры Strata Storage поставляет в основной точке входа. Нативные `preferences`, `sqlite`, `secure` и `filesystem` подключаются отдельно через `strata-storage/capacitor`.

Strata Storage 5.x рассчитан на Capacitor 9. Нативному плагину нужны Android API 26 или новее и iOS 16 или новее.

## Установка {#installation}

```bash
yarn add strata-storage @capacitor/core
yarn cap sync
```

После установки пакета соберите и синхронизируйте нативные проекты приложения. Нативный плагин работает только внутри приложения Capacitor для iOS или Android.

## Простое подключение {#basic-setup}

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
const draft = await storage.get<{ title: string }>('draft');
```

`defineStorage()` регистрирует веб-адаптеры. `registerCapacitorAdapters()` на нативной платформе добавляет нативные адаптеры и обновляет экземпляр; в браузере функция завершается, ничего не регистрируя. Вызовите её до первой нативной операции. Держите в приложении один подготовленный экземпляр, а не создавайте новый для каждого экрана.

## Определение платформы {#platform-detection}

```typescript
import { Capacitor } from '@capacitor/core';

const platform = Capacitor.getPlatform(); // 'web', 'ios' or 'android'
const native = Capacitor.isNativePlatform();
```

Когда у значения есть особое требование к хранению, выбирайте адаптер явно:

```typescript
await storage.set('theme', 'dark', { storage: 'preferences' });
await storage.set('session_token', token, { storage: 'secure', ttl: 3_600_000 });
```

Опция `storage` выбирает зарегистрированный адаптер. Доступным в браузере `preferences` от этого не станет. Для общего кода держите веб-варианты в списке `defaultStorages`, а каждый явный нативный путь проверяйте на устройстве.

## Настройка нативных адаптеров {#native-adapter-configuration}

`StrataConfig.adapters.preferences` и `.secure` принимают булевы значения. В `StorageOptions` нет запроса биометрии, папки файловой системы для отдельного вызова и имён файлов настроек Android. Для отдельных баз SQLite создайте разные экземпляры `SqliteAdapter`, зарегистрируйте каждый в своём экземпляре `Strata`, затем вызовите `refreshAdapters()`; см. [справочник адаптера SQLite](../../api/adapters/capacitor/sqlite.md).

## Тестирование {#testing}

Пройдите [руководство по проверке на устройстве](./device-verification.md) и на iOS, и на Android. Тест в браузере проверяет веб-адаптеры и запасной вариант плагина, а не нативное хранение. Изменив нативный код, синхронизируйте и пересоберите приложение, прежде чем проверять.

## См. также {#see-also}

- [Руководство по Android](./android.md)
- [Руководство по iOS](./ios.md)
- [Руководство по вебу](./web.md)
- [Примеры с несколькими хранилищами](../../examples/multi-storage.md)
