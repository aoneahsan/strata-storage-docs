---
title: "С capacitor-secure-storage-plugin"
sidebar_label: "С capacitor-secure-storage-plugin"
description: "Замените вызовы SecureStoragePlugin адаптером secure из Strata Storage и перенесите секреты на устройстве, зная ограничения этого адаптера."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# Переход с capacitor-secure-storage-plugin

Этот плагин делает одно: хранит строковые секреты в Keychain и в настройках под защитой Keystore. Если больше вашему приложению хранить нечего, оставьте его. Переходите, когда защищённое хранилище стоит рядом с другими и хочется вызывать их все одинаково.

## Без распаковки `{ value }` {#unwrapping--value-}

| capacitor-secure-storage-plugin | Strata Storage |
|---|---|
| `SecureStoragePlugin.set({ key, value })` | `storage.set(key, value, { storage: 'secure' })` |
| `SecureStoragePlugin.get({ key })` возвращает `{ value }` | `storage.get(key, { storage: 'secure' })` возвращает само значение |
| `SecureStoragePlugin.remove({ key })` | `storage.remove(key, { storage: 'secure' })` |
| `SecureStoragePlugin.keys()` возвращает `{ value }` | `storage.keys(undefined, { storage: 'secure' })` возвращает массив |
| `SecureStoragePlugin.clear()` | `storage.clear({ storage: 'secure' })` |

Для отсутствующего ключа `get()` здесь возвращает `null`. Если ваш код определяет отсутствие ключа по отклонённому промису плагина, поменяйте эту проверку.

## Копирование на устройстве {#copy-on-the-device}

```ts
import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

export const storage = defineStorage();

export async function moveSecrets(): Promise<void> {
  await registerCapacitorAdapters(storage);
  if (await storage.get<boolean>('moved:secure-plugin', { storage: 'secure' })) return;
  const { value: keys } = await SecureStoragePlugin.keys();
  for (const key of keys) {
    const { value } = await SecureStoragePlugin.get({ key });
    await storage.set(key, value, { storage: 'secure' });
  }
  await storage.set('moved:secure-plugin', true, { storage: 'secure' });
}
```

Не выводите эти значения в журнал, пока проверяете копирование. После установки запустите `npx cap sync`, иначе нативный модуль не попадёт в ваши проекты.

## Сначала об ограничениях {#limits-to-read-first}

Адаптер `secure` не даёт настроить доступность Keychain, потребовать биометрию или показать запрос аутентификации ([адаптер secure](../api/adapters/capacitor/secure.md)). К тому же он только нативный. Запуск в браузере его не проверит, поэтому проверьте чтение на [каждом устройстве](../guides/platforms/device-verification.md) и лишь потом, в одном из следующих релизов, удаляйте записи плагина через `SecureStoragePlugin.clear()`.

## Плагин по его README {#the-plugin-per-its-readme}

По README и странице npm на 24 декабря 2026. В пяти строках стоит «На проверенных страницах не указано»: страницы плагина об этом не говорят, а значит, и не сообщают, умеет он это или нет. [Проверьте capacitor-secure-storage-plugin сами](https://github.com/martinkasa/capacitor-secure-storage-plugin) или откройте [страницу сравнения](https://stratastorage.aoneahsan.com/compare/capacitor-secure-storage-plugin).

| Хранилище или возможность | capacitor-secure-storage-plugin | Strata Storage |
|---|---|---|
| localStorage | Частично. В вебе значения попадают в localStorage в кодировке base64; README говорит, что защищённого хранилища в браузере нет ([источник](https://github.com/martinkasa/capacitor-secure-storage-plugin/blob/master/README.md), 24 декабря 2026) | Да |
| IndexedDB | На проверенных страницах не указано | Да |
| sessionStorage | На проверенных страницах не указано | Да |
| Cookie | На проверенных страницах не указано | Да |
| Параметры URL как хранилище | На проверенных страницах не указано | Да |
| iOS Keychain | Да ([источник](https://github.com/martinkasa/capacitor-secure-storage-plugin/blob/master/README.md), 24 декабря 2026) | Да |
| Защищённое хранилище Android (на основе Keystore) | Да ([источник](https://github.com/martinkasa/capacitor-secure-storage-plugin/blob/master/README.md), 24 декабря 2026) | Да |
| Нативные настройки (UserDefaults / SharedPreferences) | На проверенных страницах не указано | Да |
| Веб и нативные хранилища за одним API | Частично. Один API только для защищённого хранилища, строковые значения ([источник](https://github.com/martinkasa/capacitor-secure-storage-plugin/blob/master/README.md), 24 декабря 2026) | Да |
| Нет зависимостей во время выполнения | Да. @capacitor/core — peer-зависимость ([источник](https://registry.npmjs.org/capacitor-secure-storage-plugin/latest), 24 декабря 2026) | Да |

| Факт о пакете | capacitor-secure-storage-plugin | Strata Storage |
|---|---|---|
| Лицензия | MIT ([источник](https://registry.npmjs.org/capacitor-secure-storage-plugin/latest)) | MIT ([источник](https://registry.npmjs.org/strata-storage/latest)) |
| Версия в npm | 0.15.0 | 5.0.1 |
| Размер бандла | 657 байт в gzip, 1 424 после минификации, версия 0.15.0, 24 декабря 2026. Только JavaScript; нативный код не учтён | 23 285 байт в gzip, 83 954 после минификации, версия 5.0.1, 25 декабря 2026 |
| Загрузки за неделю | 360 708 за период с 16 декабря 2026 по 22 декабря 2026 ([источник](https://api.npmjs.org/downloads/point/last-week/capacitor-secure-storage-plugin)) | 220 за период с 16 декабря 2026 по 22 декабря 2026 ([источник](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Оба размера мы измерили сами 24 декабря 2026: esbuild 0.28.2, основная точка входа целиком, минификация, без peer-зависимостей, затем gzip.
