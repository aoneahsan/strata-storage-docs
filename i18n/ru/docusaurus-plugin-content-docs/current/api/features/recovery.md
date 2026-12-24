---
description: "Восстановление в Strata Storage по выбору, для данных, которые нельзя незаметно потерять: контрольные суммы, надёжная запись, зеркала с починкой и снимки."
---

# Восстановление и целостность

## Обзор {#overview}

В Strata Storage есть набор средств восстановления для данных, которые нельзя незаметно потерять: контрольные суммы целостности, надёжная запись, зеркала с починкой при чтении и снимки с проверкой целостности. Добавлены в `2.5.0`. **По умолчанию все они выключены**: у каждого есть накладные расходы, поэтому включайте только то, что нужно конкретным данным.

## Возможности {#features}

- **Контрольные суммы целостности** — распознают случайное повреждение при чтении по быстрой контрольной сумме FNV-1a.
- **Надёжная запись** — перечитывает каждую запись и повторяет её, пока она не подтвердится.
- **Зеркала** — копируют записи в резервные адаптеры и берут значение оттуда (починка при чтении), если основное повреждено или отсутствует.
- **Снимки и автокопирование** — создают переносимые копии с контрольной суммой и делают это по расписанию.

## Контрольные суммы целостности {#integrity-checksums}

Включите `integrity: true` для экземпляра или `{ verify: true }` для отдельного вызова. Strata считает контрольную сумму FNV-1a для каждого сохранённого значения и сверяет её при каждом чтении.

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ integrity: true });

await storage.set('config', settings);     // checksum stored alongside the value
const config = await storage.get('config'); // verified on read
```

Если проверка при чтении не прошла, Strata действует в таком порядке:

1. Если настроен `mirror`, пробует починить значение из зеркала (см. ниже).
2. Иначе, если передано `{ ignoreCorruption: true }`, возвращает `null`.
3. Иначе выбрасывает типизированную `IntegrityError`.

```typescript
import { IntegrityError } from 'strata-storage';

try {
  const value = await storage.get('config');
} catch (error) {
  if (error instanceof IntegrityError) {
    // The stored value did not match its checksum.
  }
}

// Or degrade gracefully:
const value = await storage.get('config', { ignoreCorruption: true }); // null if corrupted
```

> **Честно об ограничении:** эти контрольные суммы — **FNV-1a, а она не криптографическая**. Они дёшево распознают *случайное* повреждение: обрезанную запись, перевёрнутые биты, частичное сохранение. От намеренной подделки они **не** защищают: тот, кто может изменить значение, может и пересчитать сумму. Для защиты от подделки используйте [шифрование](../../guides/features/encryption.md).

### Отдельные функции контрольных сумм {#standalone-checksum-helpers}

Функции контрольных сумм экспортируются, их можно вызывать напрямую:

```typescript
import { computeChecksum, verifyChecksum } from 'strata-storage';

const sum = computeChecksum({ a: 1 });          // 8-char hex string
const ok = verifyChecksum({ a: 1 }, sum);        // true
verifyChecksum({ a: 1 }, undefined);             // true — nothing to verify
```

`verifyChecksum` возвращает `true`, если контрольная сумма не передана, поэтому вызывать её можно без условий.

## Надёжная запись {#durable-writes}

Включите `durableWrites: true` для экземпляра или `{ durable: true }` для отдельного вызова. После записи Strata читает значение обратно и сравнивает контрольные суммы, а при несовпадении повторяет. Если за несколько попыток запись не подтвердилась, выбрасывается `StorageError`.

```typescript
const storage = defineStorage({ durableWrites: true });
await storage.set('order', order); // confirmed written, or throws StorageError
```

К каждой записи добавляется одно чтение. Применяйте это для записей, которые нельзя потерять, а не там, где пишут очень часто.

## Зеркала (починка при чтении) {#mirroring-read-repair}

`mirror: [storageType, ...]` копирует каждую запись и каждое удаление в перечисленные резервные хранилища. Если в основном хранилище значения нет или проверка целостности нашла повреждение, Strata берёт значение из первого зеркала, которое проходит проверку, и чинит основное на месте.

```typescript
const storage = defineStorage({
  defaultStorages: ['localStorage'],
  integrity: true,        // needed for corruption detection
  mirror: ['indexedDB'],  // localStorage is primary; indexedDB is the backup
});

await storage.set('profile', profile); // written to localStorage AND indexedDB
const profile = await storage.get('profile'); // repaired from indexedDB if localStorage is corrupt
```

Адаптеры зеркал должны быть зарегистрированы в экземпляре (стандартные веб-адаптеры уже включают `localStorage` и `indexedDB`). Сбои зеркал пишутся в журнал, но никогда не блокируют основную операцию.

## Снимки и автокопирование {#snapshots--auto-backup}

### snapshot() / restore() {#snapshot--restore}

`snapshot()` выгружает все данные (с метаданными) в переносимую строку, в которую встроен манифест с контрольной суммой. `restore()` проверяет эту сумму и выбрасывает `IntegrityError`, если копия повреждена. Обычную строку `export()` (без манифеста) `restore()` тоже принимает.

```typescript
const backup = await storage.snapshot();   // store/download this string
await storage.restore(backup);             // validates checksum, then restores
```

Данные снимка восстанавливаются вместе с полными обёртками, поэтому TTL, теги, флаги шифрования и контрольные суммы переживают восстановление (в отличие от `import()`, который заново оборачивает значения через `set()`).

### Автокопирование по расписанию {#scheduled-auto-backup}

`autoBackup` периодически делает снимки в долговечный адаптер:

```typescript
const storage = defineStorage({
  autoBackup: {
    interval: 5 * 60_000,   // every 5 minutes
    storage: 'indexedDB',   // where to write the snapshot
    key: '__strata_backup__', // optional, this is the default
  },
});
```

Таймер снимается сам, когда вы вызываете `storage.close()`.

## Справка по конфигурации {#configuration-reference}

| Поле конфигурации | Опция вызова | По умолчанию | Действие |
|--------------|-----------------|---------|--------|
| `integrity: boolean` | `verify: boolean` | выключено | Считает и проверяет контрольную сумму FNV-1a для каждого значения. |
| `durableWrites: boolean` | `durable: boolean` | выключено | Перечитывает и проверяет каждую запись, при несовпадении повторяет. |
| `mirror: StorageType[]` | — | нет | Копирует записи и удаления в резервные хранилища; чинит при чтении, если значение повреждено или отсутствует. |
| `autoBackup: { interval, storage, key? }` | — | нет | Периодический `snapshot()` в долговечный адаптер. |
| — | `ignoreCorruption: boolean` | выключено | Если проверка целостности не прошла (и зеркало не помогло), возвращает `null` вместо ошибки. |

## Цена и компромиссы {#cost--trade-offs}

- Целостность добавляет небольшое хеширование каждого значения при чтении и записи.
- Надёжная запись добавляет одно чтение к каждой записи.
- Зеркала умножают стоимость записи на число зеркал.
- Автокопирование сериализует все данные на каждом интервале, поэтому выбирайте интервал и долговечный адаптер под свой объём.

Включайте эти средства для отдельных данных, а не для всего сразу, если только восстановление не критично для всего хранилища.

## См. также {#see-also}

- [API класса Strata](../core/strata.md) — `snapshot()`, `restore()`, настройка восстановления
- [Классы ошибок](../core/errors.md) — `IntegrityError`, `StorageError`
- [Шифрование](../../guides/features/encryption.md) — для защиты от подделки (контрольные суммы не криптографические)
