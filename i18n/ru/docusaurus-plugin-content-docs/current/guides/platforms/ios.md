---
title: "Руководство по платформе iOS"
topics: [ios, capacitor]
description: "Strata Storage на iOS: установка и подключение плагина Capacitor, выбор между UserDefaults, Keychain, SQLite и файлами и проверка чтения на реальном устройстве."
---

# Руководство по платформе iOS

Плагин Strata Storage для Capacitor даёт на iOS адаптеры `preferences` (UserDefaults), `secure` (Keychain), `sqlite` и `filesystem`.

Strata Storage 5.x рассчитан на Capacitor 9 и iOS 16 или новее.

## Установка {#installation}

```bash
yarn add strata-storage
yarn cap sync ios
```

## Нативное подключение {#native-setup}

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: ['sqlite', 'preferences', 'memory'],
});
await registerCapacitorAdapters(storage);

await storage.set('theme', 'dark', { storage: 'preferences' });
await storage.set('draft:1', { title: 'First draft' }, { storage: 'sqlite' });
await storage.set('session_token', token, {
  storage: 'secure',
  ttl: 3_600_000,
});
```

Функция регистрирует нативные адаптеры только внутри приложения Capacitor. Во всём приложении используйте подготовленный экземпляр `storage`.

## Выбор хранилища {#storage-choices}

| Адаптер | Для чего | Ограничение |
|---|---|---|
| `preferences` | Небольшие настройки приложения | Без шифрования; опции синхронизации с iCloud в `StrataConfig` нет |
| `secure` | Чувствительные данные «ключ — значение» | Опций запроса биометрии и доступности Keychain в `StorageOptions` нет |
| `sqlite` | Более крупные структурированные наборы «ключ — значение» | На уровне `Strata` нет атомарного API `transaction()` |
| `filesystem` | Значения JSON в файлах | Папка жёстко задана нативным адаптером |

В определениях плагина Capacitor есть низкоуровневые методы Keychain и UserDefaults, но опции адаптеров `Strata` не дают App Groups, требования биометрии, синхронизации с iCloud и папки для отдельного вызова. Если приложению нужно что-то из этого, используйте отдельную нативную интеграцию и проверьте её.

## Проверка {#verification}

Пройдите [матрицу проверки на устройстве](./device-verification.md) на симуляторе или устройстве. Проверьте значения после принудительного закрытия и повторного запуска приложения, затем убедитесь, какой нативный путь хранения использует каждый адаптер. Тест в браузере не доказывает сохранность в Keychain, UserDefaults, SQLite или файловой системе.

## См. также {#see-also}

- [Руководство по Capacitor](./capacitor.md)
- [Адаптер SQLite](../../api/adapters/capacitor/sqlite.md)
- [Адаптер Secure](../../api/adapters/capacitor/secure.md)
