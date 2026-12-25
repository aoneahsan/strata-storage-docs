---
title: "Миграция с @capacitor-community/sqlite"
sidebar_label: "С @capacitor-community/sqlite"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "Если база @capacitor-community/sqlite на деле — таблица «ключ — значение»: замена вызовов SQL на Strata Storage, копирование таблицы и когда не переходить."
---

# Переход с @capacitor-community/sqlite

Большинству приложений с этим плагином стоит его оставить. Он даёт SQL, соединения таблиц, SQLCipher и сборку под Electron, а в адаптере `sqlite` из Strata ничего этого нет: писать к нему SQL нельзя. Это руководство для случая, когда ваша база оказалась одной таблицей «ключ — значение».

## Запросы SQL и их замена «ключ — значение» {#sql-statements-and-their-key-value-stand-ins}

| @capacitor-community/sqlite | Strata Storage |
|---|---|
| `db.run('INSERT OR REPLACE ...', [key, value])` | `storage.set(key, value, { storage: 'sqlite' })` |
| `db.query('SELECT value ... WHERE key = ?', [key])` | `storage.get(key, { storage: 'sqlite' })` |
| `db.run('DELETE ... WHERE key = ?', [key])` | `storage.remove(key, { storage: 'sqlite' })` |
| `db.query('SELECT key ...')` | `storage.keys(undefined, { storage: 'sqlite' })` |
| `db.query('SELECT ... WHERE field = ?')` | `storage.query({ field }, { storage: 'sqlite' })`, перебор всех значений |

## Копирование таблицы {#copy-the-table}

Предполагается таблица `kv` с текстовыми столбцами `key` и `value`, в которых лежит JSON. Измените SQL под свою.

```ts
import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

export const storage = defineStorage();

export async function moveKeyValueTable(): Promise<void> {
  await registerCapacitorAdapters(storage);
  if (await storage.get<boolean>('moved:sqlite', { storage: 'sqlite' })) return;
  const sqlite = new SQLiteConnection(CapacitorSQLite);
  const db = await sqlite.createConnection('app', false, 'no-encryption', 1, false);
  await db.open();
  const { values = [] } = await db.query('SELECT key, value FROM kv');
  for (const row of values as { key: string; value: string }[]) {
    await storage.set(row.key, JSON.parse(row.value), { storage: 'sqlite' });
  }
  await sqlite.closeConnection('app', false);
  await storage.set('moved:sqlite', true, { storage: 'sqlite' });
}
```

Strata пишет в собственную базу, `strata_storage`, если вы не настроили другую, поэтому старый файл останется нетронутым, пока вы его не удалите. Если старая база зашифрована SQLCipher, откройте её с тем же режимом и парольной фразой и заранее решите, чем значения будут защищены на новом месте: [шифрование](../guides/features/encryption.md) Strata — это не SQLCipher. Что хранит адаптер, описано на странице [адаптера sqlite](../api/adapters/capacitor/sqlite.md).

Прочитайте перенесённый ключ на [каждом устройстве](../guides/platforms/device-verification.md), прежде чем удалять плагин.

## Коротко о страницах плагина {#the-plugins-pages-briefly}

Мы проверили страницы плагина и его запись в npm 24 декабря 2026. Из возможностей, которые мы сравниваем, там названа одна: плагин зависит от jeep-sqlite. Веб-хранилища, URL, Keychain, защищённое хранилище Android, нативные настройки и общий API для веба и нативных платформ не обсуждаются, поэтому в таблице только эта строка. Остальное считайте вопросом без ответа, а не ответом «нет». [Проверьте @capacitor-community/sqlite сами](https://github.com/capacitor-community/sqlite) или откройте [страницу сравнения](https://stratastorage.aoneahsan.com/compare/capacitor-community-sqlite).

| Хранилище или возможность | @capacitor-community/sqlite | Strata Storage |
|---|---|---|
| Нет зависимостей во время выполнения | Нет. Зависит от jeep-sqlite ([источник](https://registry.npmjs.org/@capacitor-community/sqlite/latest), 24 декабря 2026) | Да |

| Факт о пакете | @capacitor-community/sqlite | Strata Storage |
|---|---|---|
| Лицензия | MIT ([источник](https://registry.npmjs.org/@capacitor-community/sqlite/latest)) | MIT ([источник](https://registry.npmjs.org/strata-storage/latest)) |
| Версия в npm | 9.0.0 | 5.0.1 |
| Размер бандла | 3 776 байт в gzip, 23 530 после минификации, версия 9.0.0, 24 декабря 2026. Только JavaScript; нативный код не учтён | 23 285 байт в gzip, 83 954 после минификации, версия 5.0.1, 25 декабря 2026 |
| Загрузки за неделю | 344 870 за период с 16 декабря 2026 по 22 декабря 2026 ([источник](https://api.npmjs.org/downloads/point/last-week/@capacitor-community/sqlite)) | 220 за период с 16 декабря 2026 по 22 декабря 2026 ([источник](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Оба размера мы измерили сами 24 декабря 2026: esbuild 0.28.2, основная точка входа целиком, минификация, без peer-зависимостей, затем gzip.
