---
title: "Руководство по платформе Android"
topics: [android, capacitor]
description: "Strata Storage на Android: установка и подключение плагина Capacitor, выбор между preferences, secure, sqlite и filesystem и проверка чтения на устройстве."
---

# Руководство по платформе Android

Плагин Strata Storage для Capacitor даёт на Android адаптеры `preferences` (SharedPreferences), `secure` (зашифрованные настройки), `sqlite` и `filesystem`.

## Установка {#installation}

```bash
yarn add strata-storage
yarn cap sync android
```

Strata Storage 5.x рассчитан на Capacitor 9. Его библиотека для Android собирается с API 37 и требует API 26 или новее. Адаптер `secure` шифрует AES-256-GCM ключами, которые хранятся в Android Keystore; значения, записанные версией 4.x, переносятся в новый файл при первом чтении каждого. Библиотека поставляет правила R8 для приложения. Target SDK выбирает само приложение; перед выпуском просмотрите итоговую объединённую конфигурацию.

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
await storage.set('token', token, { storage: 'secure' });
```

Нативным адаптерам нужно запущенное приложение Capacitor для Android. Адаптер Filesystem использует внутреннюю папку приложения, поэтому широкие разрешения на внешнее хранилище этому API не нужны. Не добавляйте ради этих операций `MANAGE_EXTERNAL_STORAGE` и старые разрешения на чтение и запись.

## Выбор хранилища {#storage-choices}

| Адаптер | Для чего | Ограничение |
|---|---|---|
| `preferences` | Небольшие настройки приложения | Без шифрования |
| `secure` | Чувствительные данные «ключ — значение» | Опции запроса биометрии в `StorageOptions` нет |
| `sqlite` | Более крупные структурированные наборы «ключ — значение» | На уровне `Strata` нет атомарного API `transaction()` |
| `filesystem` | По одному значению JSON в файле на ключ | Папку для отдельного вызова задать нельзя |

Поля конфигурации `adapters.preferences` и `adapters.secure` — булевы. Опций вызова вроде `directory`, `allowBackup`, `keyAlias` и `userAuthenticationRequired` в публичном API TypeScript нет. Правила резервного копирования Android задавайте в нативной конфигурации приложения, а не опцией `set()` в Strata.

## Проверка {#verification}

После синхронизации пакета пройдите [матрицу проверки на устройстве](./device-verification.md). На устройстве или эмуляторе проверьте чтение и запись, сохранность после принудительной остановки, изоляцию SQLite и операции с файлами. Браузер нативный мост не задействует.

## См. также {#see-also}

- [Руководство по Capacitor](./capacitor.md)
- [Адаптер SQLite](../../api/adapters/capacitor/sqlite.md)
- [Адаптер Secure](../../api/adapters/capacitor/secure.md)
