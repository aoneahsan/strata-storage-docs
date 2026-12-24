---
description: "Адаптер filesystem в Strata Storage хранит значения нативными файлами на iOS и Android через Capacitor: подключение, возможности и справочник методов."
---

# Адаптер Filesystem

Хранение в нативной файловой системе iOS и Android через Capacitor.

> **v2.6.0:** у `FilesystemAdapter` появилась настоящая нативная реализация для iOS и Android. `isAvailable()` возвращает `true` на обеих платформах. В прежних версиях нативной части не было, и на устройстве адаптер фактически не работал.
>
> **Проверка на устройстве ещё впереди:** нативный код написан и прошёл ревью. За подтверждением на симуляторе и реальном устройстве следите в [`docs/guides/platforms/device-verification.md`](../../../guides/platforms/device-verification.md).

## Обзор {#overview}

Каждый ключ хранится отдельным файлом JSON в выделенной подпапке изолированной области приложения:

- **iOS:** `<NSDocumentsDirectory>/strata_storage/<sanitised-key>.json`
- **Android:** `<Context.getFilesDir()>/strata_storage/<sanitised-key>.json`

В файле лежит вся обёртка `StorageValue`, сериализованная в JSON, поэтому TTL, теги и метаданные сохраняются после записи и чтения. Запись проходит через атомарный промежуточный шаг: значение пишется во временный файл в зарезервированной подпапке `strata_storage/.strata-staging/`, а затем файл переименовывается на место. Так задумано, чтобы сохранённое значение не заменилось частично записанным; поведение при аварийном завершении ещё нужно проверить на устройстве по ссылке выше.

На веб-платформе (без Capacitor) `isAvailable()` возвращает `false`, и все вызовы уходят в запасной вариант — хранение в памяти.

### Возможности {#capabilities}

| Возможность | Поддержка |
|---------|---------|
| Постоянство | ✅ Да (файловая система в песочнице приложения) |
| Синхронность | ❌ Нет (асинхронный ввод-вывод) |
| Наблюдение за изменениями | ✅ Да |
| Поиск | ✅ Ограниченно (перебор по префиксу ключа) |
| Перебор (`keys()`) | ✅ Да |
| Ёмкость | Ограничена свободным местом для приложения на устройстве |
| Производительность | Скорость файлового ввода-вывода (непостоянна; при множестве мелких ключей медленнее SQLite) |
| Поддержка TTL | ✅ Да (хранится в обёртке значения) |
| Пакетные операции | ✅ Да |
| Поддержка транзакций | ❌ Нет |
| `size(true)` | ✅ Да (v2.6.0+) |

## Использование {#usage}

```typescript
import { defineStorage } from 'strata-storage';
import { FilesystemAdapter } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: ['filesystem'],
});
storage.registerAdapter(new FilesystemAdapter());
await storage.refreshAdapters();

// Write a value
await storage.set('report_q1', { lines: 42, status: 'final' }, {
  storage: 'filesystem',
});

// Read it back
const report = await storage.get<{ lines: number; status: string }>('report_q1', {
  storage: 'filesystem',
});
console.log(report?.lines);  // 42
```

## Справочник API {#api-reference}

Все методы следуют стандартному контракту `BaseAdapter`. Ниже отмечено важное поведение, которое есть только у этого адаптера.

### `isAvailable(): Promise<boolean>` {#isavailable-promiseboolean}

Возвращает `true` внутри приложения Capacitor на iOS или Android. В браузере возвращает `false`.

```typescript
const fsAdapter = new FilesystemAdapter();
const available = await fsAdapter.isAvailable();
// true on device, false in browser
```

### `get<T>(key: string): Promise<StorageValue<T> | null>` {#gettkey-string-promisestoragevaluet--null}

Читает `strata_storage/<sanitised-key>.json` и десериализует сохранённую обёртку `StorageValue<T>`. Возвращает `null`, если файла нет. Возвращает `null` и тогда, когда содержимое файла — не корректный JSON (запись считается отсутствующей): повреждённые старые файлы ошибку не выбрасывают.

### `set<T>(key: string, value: StorageValue<T>): Promise<void>` {#settkey-string-value-storagevaluet-promisevoid}

Сериализует `value` в JSON и записывает через атомарное переименование:

1. Запись в `strata_storage/.strata-staging/<sanitised-key>.tmp`
2. Переименование в `strata_storage/<sanitised-key>.json`

Поэтому, если процесс прервётся, неполные файлы не появятся.

### `remove(key: string): Promise<void>` {#removekey-string-promisevoid}

Удаляет `strata_storage/<sanitised-key>.json`. Если файла нет, ничего не делает.

### `clear(): Promise<void>` {#clear-promisevoid}

Удаляет все файлы `.json` в `strata_storage/`. Файлы в промежуточной подпапке тоже удаляются. Сама папка остаётся.

### `keys(pattern?: string): Promise<string[]>` {#keyspattern-string-promisestring}

Просматривает `strata_storage/`, восстанавливает исходное имя для каждого файла `.json` и возвращает исходные строки ключей. Временные файлы из `.strata-staging/` в этот список не попадают никогда: ключ, похожий по имени на временный файл (например, `"backup.tmp"`), сохраняется без проблем и возвращается методом `keys()`.

Если передан `pattern`, возвращаемый массив фильтруется по префиксу или glob-шаблону.

### `size(detailed?: boolean): Promise<StorageSize>` {#sizedetailed-boolean-promisestoragesize}

Складывает размеры в байтах всех файлов `.json` в `strata_storage/`.

```typescript
// Basic size
const basic = await fsAdapter.size();
// { total: 4096, count: 12 }

// Detailed breakdown (v2.6.0+)
const detail = await fsAdapter.size(true);
// {
//   total: 4096,
//   count: 12,
//   detailed: { keys: 240, values: 3600, metadata: 256 }
// }
```

`detailed.keys` — сумма байтов всех строк ключей, `detailed.values` — сумма байтов сериализованных значений, а `detailed.metadata` охватывает отметки времени, теги и поля метаданных.

## Конфигурация {#configuration}

Сейчас `FilesystemAdapter` не принимает опций конструктора. Имя подпапки хранилища (`strata_storage`) и промежуточная папка (`strata_storage/.strata-staging`) заданы жёстко.

```typescript
// No options — just instantiate
const fsAdapter = new FilesystemAdapter();
```

## Особенности платформ {#platform-notes}

### iOS {#ios}

Файлы лежат в `NSDocumentsDirectory` приложения, а значит, по умолчанию попадают в резервные копии iCloud. Если вы храните большие или восстановимые данные (кэш, производные данные), исключите файлы из копии: задайте для папки значение ресурса `NSURLIsExcludedFromBackupKey`. Сам адаптер этого не делает.

### Android {#android}

Файлы лежат в `Context.getFilesDir()`, внутренней приватной области приложения. Разрешения на файловую систему не нужны (ни `READ_EXTERNAL_STORAGE`, ни `WRITE_EXTERNAL_STORAGE`).

Адаптер Filesystem хранит значения простым JSON, собственного шифрования у него нет. Для чувствительных данных возьмите [адаптер Secure](./secure.md): он шифрует каждую запись ключом, который хранится в Android Keystore.

## Сценарии применения {#use-cases}

### Хранение больших документов {#persisting-large-documents}

Адаптер Filesystem удобнее всего для значений, которые слишком велики для Preferences (он рассчитан на небольшие) или естественно ложатся в один файл: кэшированные ответы API, черновики пользователей, выгруженные отчёты.

```typescript
async function cacheApiResponse(endpoint: string, data: unknown) {
  // Use a hash of the endpoint as the key to avoid filesystem-illegal chars
  const key = `cache_${btoa(endpoint).replace(/[^A-Za-z0-9]/g, '_')}`;

  await storage.set(key, data, {
    storage: 'filesystem',
    ttl: 3_600_000, // 1 hour
  });
}
```

### Офлайн-хранилище документов {#offline-document-store}

```typescript
class DocumentStore {
  async save(id: string, content: string) {
    await storage.set(`doc_${id}`, { content, savedAt: Date.now() }, {
      storage: 'filesystem',
    });
  }

  async list(): Promise<string[]> {
    const keys = await storage.keys(undefined, { storage: 'filesystem' });
    return keys.filter(k => k.startsWith('doc_')).map(k => k.slice(4));
  }
}
```

## Ограничения {#limitations}

- **Нет вложенных папок.** Все файлы лежат в плоской папке `strata_storage/`. Косые черты в именах ключей заменяются подчёркиваниями; отдельной структуры папок для ключа нет.
- **Нет транзакций.** В отличие от SQLite, одновременные записи в один ключ могут конфликтовать. Обращайтесь к адаптеру из одного контекста выполнения за раз или добавьте свою блокировку.
- **При множестве мелких ключей медленнее SQLite.** Каждый ключ требует отдельного обращения к файлу. Для частого чтения и записи небольших значений лучше [адаптер SQLite](./sqlite.md).
- **Недоступен в браузере.** Вне среды Capacitor `isAvailable()` возвращает `false`.

## См. также {#see-also}

- [Обзор адаптеров](../README.md)
- [Адаптер SQLite](./sqlite.md) — лучше подходит для множества мелких пар «ключ — значение»
- [Руководство по платформе iOS](../../../guides/platforms/ios.md)
- [Руководство по платформе Android](../../../guides/platforms/android.md)
- [Руководство по проверке на устройстве](../../../guides/platforms/device-verification.md)
