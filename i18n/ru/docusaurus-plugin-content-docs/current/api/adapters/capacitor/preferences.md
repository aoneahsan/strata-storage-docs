---
description: "Небольшие настройки приложения в нативных preferences со Strata Storage: UserDefaults на iOS, SharedPreferences на Android. Подключение и проверка на устройстве."
---

# Адаптер Preferences

Храните небольшие настройки приложения в нативных preferences iOS и Android через Capacitor.

## Подключение {#setup}

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({ namespace: 'myapp' });
await registerCapacitorAdapters(storage);

await storage.set('theme', 'dark', { storage: 'preferences' });
const theme = await storage.get<string>('theme', { storage: 'preferences' });
```

Вызовите `registerCapacitorAdapters` в нативном приложении Capacitor до первой операции с нативным хранилищем. В браузере эта функция завершается, не регистрируя нативных адаптеров.

## Конфигурация {#configuration}

`StrataConfig.adapters.preferences` принимает булево значение. Опций для App Group, префикса ключа или синхронизации с iCloud нет. Чтобы разделить логические группы ключей, задайте экземпляру `namespace`.

```typescript
const storage = defineStorage({
  namespace: 'settings',
  defaultStorages: ['preferences', 'memory'],
  adapters: { preferences: true },
});
await registerCapacitorAdapters(storage);
```

Для записей побольше возьмите [адаптер SQLite](./sqlite.md) или [адаптер Filesystem](./filesystem.md). Для чувствительных значений — [адаптер Secure](./secure.md).

## Проверка {#verification}

Нативное чтение, запись, постоянство и доступность всё ещё нужно проверять на устройствах iOS и Android. См. [руководство по проверке на устройстве](../../../guides/platforms/device-verification.md).
