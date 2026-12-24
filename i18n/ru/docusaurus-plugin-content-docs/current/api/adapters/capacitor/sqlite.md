---
description: "Адаптер SQLite в Strata Storage хранит записи «ключ — значение» в нативной базе на iOS и Android. Чистого SQL он не даёт; здесь подключение и ограничения."
---

# Адаптер SQLite

Необязательный адаптер SQLite для Capacitor хранит записи Strata «ключ — значение» в нативной базе SQLite на iOS и Android. Публичный API Strata остаётся прежним, «ключ — значение»: через `storage` нет доступа к чистому SQL, индексам и атомарным транзакциям SQL.

## Регистрация и проверка {#register-and-verify}

```typescript
import { defineStorage } from 'strata-storage';
import { SqliteAdapter } from 'strata-storage/capacitor';

const storage = defineStorage({ defaultStorages: ['sqlite'] });
storage.registerAdapter(new SqliteAdapter());
await storage.refreshAdapters();

await storage.set('user:1', { age: 32, city: 'Lahore' }, {
  storage: 'sqlite',
});
const user = await storage.get<{ age: number; city: string }>('user:1', {
  storage: 'sqlite',
});
```

Нужны запущенное приложение Capacitor для iOS или Android и синхронизированный нативный проект. Из вкладки браузера нативное чтение не подтвердить. Повторите чтение после перезапуска приложения и пройдите [руководство по проверке на устройстве](../../../guides/platforms/device-verification.md).

## Отдельные нативные хранилища {#separate-native-stores}

`SqliteAdapter` принимает опции конструктора `database` и `table`. Создавайте отдельные экземпляры, когда разным предметным областям нужны разные физические хранилища:

```typescript
const settings = defineStorage({ defaultStorages: ['sqlite'] });
settings.registerAdapter(new SqliteAdapter({
  database: 'settings',
  table: 'preferences',
}));
await settings.refreshAdapters();

await settings.set('theme', 'dark', { storage: 'sqlite' });
```

Имена базы и таблицы проверяются. Не передавайте в них произвольный ввод пользователя. Изменения в нативной части, касающиеся нескольких хранилищ и обёртки значений, ещё должны пройти матрицу устройств проекта, прежде чем их можно будет назвать готовыми к продакшену.

## Запрос по декодированным значениям {#query-decoded-values}

`storage.query()` проверяет поля значения, которое возвращает `get()`. Физический ключ, метаданные обёртки Strata и путь вида `value.*` в запросе не участвуют:

```typescript
const adultsInLahore = await storage.query<{ age: number; city: string }>({
  age: { $gte: 18 },
  city: 'Lahore',
}, { storage: 'sqlite' });
```

Чтобы найти ключи по имени, используйте `storage.keys(/^user:/, { storage: 'sqlite' })`. Для записи, ожидающей отправки, храните `syncStatus` внутри значения и запрашивайте `{ syncStatus: 'pending' }`. Запрос через Strata читает и проверяет декодированные записи; это не нативный SQL-запрос по индексу. Если приложению нужны SQL-запросы по индексам, обращайтесь к API нативной базы напрямую.

## Размер и срок действия {#size-and-expiry}

В нативной реализации `SqliteAdapter.size(true)` возвращает размер в байтах отдельно для ключей, значений и метаданных. Числа зависят от самих записей и платформы. Из-за TTL в Strata истёкшие значения читаются как отсутствующие, а место от них может освободить `cleanupExpired()`. Проверьте это поведение на целевом устройстве, прежде чем на него полагаться.

## Граница транзакций {#transaction-boundary}

Внутри адаптер выполняет пакет операций последовательно и без гарантий; `capabilities.transactional` равно false. Если поздняя операция не удалась, уже зафиксированная ранняя запись не откатывается. Когда несколько записей должны пройти вместе, предусмотрите восстановление на уровне приложения.

Нативная часть, изоляция, срок действия и подсчёт размера отслеживаются в [проверке на устройстве](../../../guides/platforms/device-verification.md). О результатах на симуляторе или физическом устройстве эта страница ничего не заявляет.
