---
title: "С @aparajita/capacitor-secure-storage"
sidebar_label: "С @aparajita/capacitor-secure-storage"
description: "Замените вызовы SecureStorage адаптером secure из Strata Storage и скопируйте значения JSON. И когда из-за синхронизации iCloud Keychain лучше остаться."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# Переход с @aparajita/capacitor-secure-storage

Оставайтесь, если вы пользуетесь синхронизацией iCloud Keychain или настройкой доступа для отдельных записей Keychain. В адаптере `secure` из Strata нет ни того, ни другого, и при копировании эти свойства не перенесутся. Если они вам не нужны, переход имеет смысл, когда защищённое хранилище — лишь одно из нескольких, в которые пишет приложение.

## Защищённые вызовы с названием хранилища {#secure-calls-with-the-store-named}

| @aparajita/capacitor-secure-storage | Strata Storage |
|---|---|
| `SecureStorage.set(key, data)` | `storage.set(key, data, { storage: 'secure' })` |
| `SecureStorage.get(key)` | `storage.get(key, { storage: 'secure' })` |
| `SecureStorage.remove(key)` | `storage.remove(key, { storage: 'secure' })` |
| `SecureStorage.keys()` | `storage.keys(undefined, { storage: 'secure' })` |
| `SecureStorage.clear()` | `storage.clear({ storage: 'secure' })` |
| `SecureStorage.setKeyPrefix(prefix)` | `{ namespace }` в каждом вызове |

Обе библиотеки принимают данные в стиле JSON, поэтому переделывать значения не нужно.

## Копирование на устройстве {#copy-on-the-device}

```ts
import { SecureStorage } from '@aparajita/capacitor-secure-storage';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

export const storage = defineStorage();

export async function moveSecrets(): Promise<void> {
  await registerCapacitorAdapters(storage);
  if (await storage.get<boolean>('moved:aparajita', { storage: 'secure' })) return;
  for (const key of await SecureStorage.keys()) {
    const value = await SecureStorage.get(key);
    if (value !== null) await storage.set(key, value, { storage: 'secure' });
  }
  await storage.set('moved:aparajita', true, { storage: 'secure' });
}
```

Если в старом плагине заданы префикс ключа или опция синхронизации, задайте те же до запуска этого кода: `keys()` перечисляет только текущий префикс.

## В вебе {#on-the-web}

README плагина советует не использовать его в вебе в продакшене. В Strata адаптер `secure` тоже только нативный. Для веб-сборки выберите хранилище браузера и включите [шифрование](../guides/features/encryption.md). Шифрованию нужен пароль, а пароль, вшитый в бандл, ничего не защищает, так что откуда его брать, решать вам на этапе проектирования.

Проверьте перенесённые значения на [каждом устройстве](../guides/platforms/device-verification.md), прежде чем удалять старые записи в одном из следующих релизов.

## Что сказано в README и на странице npm {#what-the-readme-and-npm-entry-say}

Сверено 24 декабря 2026 с README плагина и его страницей в npm. Если в строке стоит «На проверенных страницах не указано», эти страницы не говорят ни да, ни нет. [Проверьте @aparajita/capacitor-secure-storage сами](https://github.com/aparajita/capacitor-secure-storage) или откройте [страницу сравнения](https://stratastorage.aoneahsan.com/compare/aparajita-capacitor-secure-storage).

| Хранилище или возможность | @aparajita/capacitor-secure-storage | Strata Storage |
|---|---|---|
| localStorage | Частично. В вебе данные лежат в localStorage без шифрования, только для отладки; README советует не использовать плагин в вебе в продакшене ([источник](https://github.com/aparajita/capacitor-secure-storage/blob/main/README.md), 24 декабря 2026) | Да |
| IndexedDB | На проверенных страницах не указано | Да |
| sessionStorage | На проверенных страницах не указано | Да |
| Cookie | На проверенных страницах не указано | Да |
| Параметры URL как хранилище | На проверенных страницах не указано | Да |
| iOS Keychain | Да ([источник](https://github.com/aparajita/capacitor-secure-storage/blob/main/README.md), 24 декабря 2026) | Да |
| Защищённое хранилище Android (на основе Keystore) | Да ([источник](https://github.com/aparajita/capacitor-secure-storage/blob/main/README.md), 24 декабря 2026) | Да |
| Нативные настройки (UserDefaults / SharedPreferences) | На проверенных страницах не указано | Да |
| Веб и нативные хранилища за одним API | Частично. Один API только для защищённого хранилища ([источник](https://github.com/aparajita/capacitor-secure-storage/blob/main/README.md), 24 декабря 2026) | Да |
| Нет зависимостей во время выполнения | Да. @capacitor/core — peer-зависимость с версии 9.0.0 ([источник](https://registry.npmjs.org/@aparajita/capacitor-secure-storage/latest), 24 декабря 2026) | Да |

| Факт о пакете | @aparajita/capacitor-secure-storage | Strata Storage |
|---|---|---|
| Лицензия | MIT ([источник](https://registry.npmjs.org/@aparajita/capacitor-secure-storage/latest)) | MIT ([источник](https://registry.npmjs.org/strata-storage/latest)) |
| Версия в npm | 9.0.0 | 5.0.1 |
| Размер бандла | 1 684 байта в gzip, 5 023 после минификации, версия 9.0.0, 24 декабря 2026. Только JavaScript; нативный код не учтён | 23 285 байт в gzip, 83 954 после минификации, версия 5.0.1, 25 декабря 2026 |
| Загрузки за неделю | 677 217 за период с 16 декабря 2026 по 22 декабря 2026 ([источник](https://api.npmjs.org/downloads/point/last-week/@aparajita/capacitor-secure-storage)) | 220 за период с 16 декабря 2026 по 22 декабря 2026 ([источник](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Оба размера мы измерили сами 24 декабря 2026: esbuild 0.28.2, основная точка входа целиком, минификация, без peer-зависимостей, затем gzip.
