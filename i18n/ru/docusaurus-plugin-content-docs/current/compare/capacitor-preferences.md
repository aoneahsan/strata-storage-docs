---
title: "Миграция с @capacitor/preferences"
sidebar_label: "С @capacitor/preferences"
description: "Замените вызовы Capacitor Preferences адаптером preferences из Strata Storage, перестаньте превращать значения в строки и скопируйте ключи на устройстве."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# Переход с @capacitor/preferences

`@capacitor/preferences` хранит строки в UserDefaults, SharedPreferences, а в вебе — в `localStorage`. Для нескольких строковых настроек это самый простой выбор, и поддерживает его команда Capacitor. Переходить стоит, когда preferences становятся одним хранилищем из нескольких или когда очередной `JSON.stringify` оказался лишним.

## Вызовы Preferences без обёртки `{ key }` {#preferences-calls-without-the--key--wrapper}

| @capacitor/preferences | Strata Storage |
|---|---|
| `Preferences.set({ key, value })` | `storage.set(key, value, { storage: 'preferences' })` |
| `Preferences.get({ key })` возвращает `{ value }` | `storage.get(key, { storage: 'preferences' })` возвращает само значение |
| `Preferences.remove({ key })` | `storage.remove(key, { storage: 'preferences' })` |
| `Preferences.keys()` возвращает `{ keys }` | `storage.keys(undefined, { storage: 'preferences' })` возвращает массив |
| `Preferences.clear()` | `storage.clear({ storage: 'preferences' })` |

Значения не обязаны быть строками. Вы кладёте объект и получаете обратно объект.

## Подключение и копирование {#setup-and-copy}

Нативные адаптеры регистрируются во время выполнения, и после установки пакета им нужен `npx cap sync`. Без него нативный модуль не попадёт в проекты iOS и Android.

```ts
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const target = Capacitor.isNativePlatform() ? 'preferences' : 'localStorage';

export const storage = defineStorage({ defaultStorages: [target, 'memory'] });

export async function moveFromPreferences(): Promise<void> {
  await registerCapacitorAdapters(storage);
  if (await storage.get<boolean>('moved:preferences')) return;
  const { keys } = await Preferences.keys();
  for (const key of keys) {
    const { value } = await Preferences.get({ key });
    if (value !== null) await storage.set(key, value);
  }
  await storage.set('moved:preferences', true);
}
```

Этот код копирует каждое значение строкой, какой оно и было. Если вы хранили JSON, сначала примените к нему `JSON.parse`, чтобы не тащить строки дальше.

Не думайте, что старые и новые ключи — одни и те же записи, хотя и те и другие попадают в UserDefaults или SharedPreferences. Скопируйте, потом прочитайте обратно.

## Проверка на устройстве {#check-it-on-a-device}

Запуск в браузере проверяет `localStorage`, а не нативный путь. Установите сборку со старыми данными, обновите её до новой и прочитайте перенесённый ключ и на iOS, и на Android ([проверка на устройстве](../guides/platforms/device-verification.md)). Удалите плагин в одном из следующих релизов.

## Что сказано в документации Capacitor {#what-the-capacitor-docs-say}

По странице документации Capacitor и реестру npm на 24 декабря 2026. IndexedDB, sessionStorage, cookie, URL, iOS Keychain и защищённое хранилище Android там не описаны, поэтому этих строк нет. [Проверьте @capacitor/preferences сами](https://capacitorjs.com/docs/apis/preferences) или откройте [страницу сравнения](https://stratastorage.aoneahsan.com/compare/capacitor-preferences).

| Хранилище или возможность | @capacitor/preferences | Strata Storage |
|---|---|---|
| localStorage | Частично. Служит запасным вариантом при работе как PWA, напрямую не выбирается ([источник](https://capacitorjs.com/docs/apis/preferences), 24 декабря 2026) | Да |
| Нативные настройки (UserDefaults / SharedPreferences) | Да ([источник](https://capacitorjs.com/docs/apis/preferences), 24 декабря 2026) | Да |
| Веб и нативные хранилища за одним API | Частично. Один API поверх одного хранилища на платформу, только строки; на странице сказано, что он не предназначен для роли локальной базы данных ([источник](https://capacitorjs.com/docs/apis/preferences), 24 декабря 2026) | Да |
| Нет зависимостей во время выполнения | Да. @capacitor/core — peer-зависимость ([источник](https://registry.npmjs.org/@capacitor/preferences/latest), 24 декабря 2026) | Да |

| Факт о пакете | @capacitor/preferences | Strata Storage |
|---|---|---|
| Лицензия | MIT ([источник](https://registry.npmjs.org/@capacitor/preferences/latest)) | MIT ([источник](https://registry.npmjs.org/strata-storage/latest)) |
| Версия в npm | 9.0.3 | 5.0.1 |
| Размер бандла | 807 байт в gzip, 1 641 после минификации, версия 9.0.3, 24 декабря 2026. Только JavaScript; нативный код не учтён | 23 285 байт в gzip, 83 954 после минификации, версия 5.0.1, 25 декабря 2026 |
| Загрузки за неделю | 1 887 294 за период с 16 декабря 2026 по 22 декабря 2026 ([источник](https://api.npmjs.org/downloads/point/last-week/@capacitor/preferences)) | 220 за период с 16 декабря 2026 по 22 декабря 2026 ([источник](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Оба размера мы измерили сами 24 декабря 2026: esbuild 0.28.2, основная точка входа целиком, минификация, без peer-зависимостей, затем gzip.
