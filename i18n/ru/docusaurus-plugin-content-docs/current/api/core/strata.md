---
description: "Справочник класса Strata: defineStorage(), готовый экземпляр storage и new Strata(), затем все методы с параметрами, возвращаемыми значениями и ограничениями."
---

# API класса Strata

Главный класс для работы со Strata Storage.

## Создание экземпляра {#creating-an-instance}

Рабочий экземпляр хранилища можно получить тремя способами. Большинству приложений подойдёт `defineStorage()` или готовый `storage` из `strata-storage/default`: оба регистрируют стандартные веб-адаптеры и лениво инициализируются при первом обращении, поэтому вызывать `initialize()` самостоятельно не нужно.

### `defineStorage(config?)` — рекомендуется {#definestorageconfig--recommended}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage'],
});
```

Возвращает готовый экземпляр `Strata`, в котором уже зарегистрированы память, `localStorage`, `sessionStorage`, IndexedDB, cookie и Cache API. Эта точка входа не привязана к фреймворку и по стилю похожа на Zustand. Создайте экземпляр один раз где угодно и импортируйте повсюду; Provider не нужен. Инициализация ленивая (каждая операция сама дожидается готовности), так что `get`/`set`/`subscribe` можно вызывать сразу.

### Готовый экземпляр `storage` {#default-storage-singleton}

```typescript
import { storage } from 'strata-storage/default';

await storage.set('key', 'value'); // works immediately
```

Создан той же фабрикой, что и `defineStorage()`. При импорте ввода-вывода нет: инициализация происходит при первом обращении. Рядом экспортируется `ensureInitialized()` на случай, если перед серией вызовов нужно принудительно дождаться готовности (вызов необязателен и идемпотентен).

### `new Strata(config?)` — вручную {#new-strataconfig--manual}

```typescript
import { Strata, MemoryAdapter } from 'strata-storage';

const storage = new Strata({ defaultStorages: ['memory'] });
storage.registerAdapter(new MemoryAdapter());
await storage.initialize();
```

Используйте конструктор напрямую, когда хотите сами решать, какие адаптеры зарегистрированы. Функция `registerWebAdapters(strata)` экспортируется, чтобы добавить тот же стандартный веб-набор к своему экземпляру.

#### Параметры {#parameters}

- `config` (необязательно): объект конфигурации. См. [StrataConfig](./types.md#strataconfig). Поля восстановления, появившиеся в `2.5.0` (`integrity`, `durableWrites`, `mirror`, `autoBackup`), описаны в разделе [«Восстановление и целостность»](../features/recovery.md).

## Методы {#methods}

### initialize() {#initialize}

```typescript
async initialize(): Promise<void>
```

Явно инициализирует экземпляр. `defineStorage()` и экспортируемый готовый экземпляр инициализируются лениво при первом обращении; экземплярам, созданным вручную, сначала нужны зарегистрированные адаптеры.

```typescript
import { Strata, registerWebAdapters } from 'strata-storage';

const storage = registerWebAdapters(new Strata());
await storage.initialize();
```

### get() {#get}

```typescript
async get<T = unknown>(key: string, options?: StorageOptions): Promise<T | null>
```

Получает значение из хранилища.

#### Параметры {#parameters-1}
- `key`: ключ, значение которого нужно получить
- `options` (необязательно): опции хранилища

#### Возвращает {#returns}
Сохранённое значение или `null`, если его нет

#### Пример {#example}
```typescript
// Simple get
const value = await storage.get('username');

// With type
const user = await storage.get<User>('currentUser');

// With options
const data = await storage.get('data', { 
  storage: 'indexedDB',
  skipDecryption: false 
});
```

### set() {#set}

```typescript
async set<T = unknown>(
  key: string, 
  value: T, 
  options?: StorageOptions
): Promise<void>
```

Сохраняет значение в хранилище.

#### Параметры {#parameters-2}
- `key`: ключ, под которым сохранить значение
- `value`: значение, которое нужно сохранить
- `options` (необязательно): опции хранилища

#### Пример {#example-1}
```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('username', 'john_doe');

await storage.set('draft', { status: 'editing' }, {
  storage: 'indexedDB',
  ttl: 3_600_000,
});
```

Нативному хранилищу `secure` нужна регистрация адаптеров Capacitor. Для шифрования и сжатия нужен экземпляр, в котором они настроены; см. [нативное подключение](../../guides/platforms/capacitor.md) и руководства по [шифрованию](../features/encryption.md) и [сжатию](../features/compression.md).

### remove() {#remove}

```typescript
async remove(key: string, options?: StorageOptions): Promise<void>
```

Удаляет значение из хранилища.

#### Параметры {#parameters-3}
- `key`: ключ, который нужно удалить
- `options` (необязательно): опции хранилища

#### Пример {#example-2}
```typescript
await storage.remove('tempData');
await storage.remove('draft', { storage: 'indexedDB' });
```

### has() {#has}

```typescript
async has(key: string, options?: StorageOptions): Promise<boolean>
```

Проверяет, есть ли ключ в хранилище.

#### Параметры {#parameters-4}
- `key`: ключ, который нужно проверить
- `options` (необязательно): опции хранилища

#### Возвращает {#returns-1}
`true`, если ключ есть, иначе `false`

#### Пример {#example-3}
```typescript
if (await storage.has('authToken')) {
  // User is authenticated
}
```

### clear() {#clear}

```typescript
async clear(options?: ClearOptions & StorageOptions): Promise<void>
```

Очищает данные хранилища.

#### Параметры {#parameters-5}
- `options` (необязательно): опции очистки и хранилища

#### Пример {#example-4}
```typescript
// Clear all storage
await storage.clear();

// Clear specific storage
await storage.clear({ storage: 'localStorage' });

// Clear with filters (ClearOptions: storage, namespace, prefix, pattern, tags, olderThan, expiredOnly)
await storage.clear({
  prefix: 'temp_',                  // only keys starting with 'temp_'
  olderThan: Date.now() - 86400000  // and created over 24 hours ago
});
```

### keys() {#keys}

```typescript
async keys(
  pattern?: string | RegExp, 
  options?: StorageOptions
): Promise<string[]>
```

Возвращает все ключи, при желании отобранные по шаблону.

#### Параметры {#parameters-6}
- `pattern` (необязательно): строка или RegExp для отбора ключей
- `options` (необязательно): опции хранилища

#### Возвращает {#returns-2}
Массив подходящих ключей

#### Пример {#example-5}
```typescript
// Get all keys
const allKeys = await storage.keys();

// Filter by prefix
const userKeys = await storage.keys('user_');

// Filter by regex
const tempKeys = await storage.keys(/^temp_.*$/);
```

## Синхронный API {#synchronous-api}

Для кода интерфейса, который должен читать или писать без `await`, Strata повторяет основные операции синхронно. Добавлено в `2.5.0`.

```typescript
getSync<T = unknown>(key: string, options?: StorageOptions): T | null
setSync<T = unknown>(key: string, value: T, options?: StorageOptions): void
removeSync(key: string, options?: StorageOptions): void
hasSync(key: string, options?: StorageOptions): boolean
keysSync(pattern?: string | RegExp, options?: StorageOptions): string[]
clearSync(options?: ClearOptions & StorageOptions): void
```

Эти методы работают только с синхронными адаптерами: **`memory`, `localStorage`, `sessionStorage`, `cookies` и `url`**. Без явного `storage` методы `keysSync`/`clearSync` охватывают все адаптеры с синхронным доступом. Поиск обращается к реестру, поэтому синхронные вызовы работают даже до завершения асинхронного `initialize()`.

```typescript
storage.setSync('lastTab', 'inbox');
const tab = storage.getSync<string>('lastTab'); // 'inbox'
storage.setSync('filters', { status: 'open' }, { storage: 'localStorage', ttl: 60_000 });
storage.keysSync();      // string[] across memory/localStorage/sessionStorage/cookies/url
storage.clearSync();
```

### Ограничения {#constraints}

- Обращение к адаптеру, который бывает только асинхронным (`indexedDB`, `cache`, `sqlite`, `filesystem`, `secure`, `preferences`), выбрасывает `StorageError`. Используйте асинхронный API.
- `setSync` с `{ encrypt: true }` или `{ compress: true }` выбрасывает ошибку: шифрование и сжатие по своей природе асинхронны. Используйте `await storage.set(...)`.
- `getSync` для значения, сохранённого с шифрованием или сжатием, выбрасывает ошибку. Прочитайте его через `await storage.get(...)`.
- TTL, теги и метаданные синхронный API поддерживает.

### importRawSync() {#importrawsync}

Переносит ОДНУ чужую запись `localStorage` / `sessionStorage`, названную точным физическим ключом, под ключ Strata и удаляет оригинал. Это путь миграции для данных, которые записала не эта библиотека (прямой `localStorage.setItem`, хранилище zustand, жившее до Strata): неявный перенос старых ключей такие данные намеренно не забирает. Добавлено в `3.1.0`.

```typescript
importRawSync(rawKey: string, key: string, options?: StorageOptions): string | null
```

```typescript
// Before: the app wrote localStorage.setItem('app-theme', 'dark') itself.
storage.importRawSync('app-theme', 'app-theme', { storage: 'localStorage' }); // 'dark'
storage.getSync<string>('app-theme', { storage: 'localStorage' });            // 'dark'
```

- Исходная строка сохраняется как есть (она не разбирается).
- Возвращает перенесённую строку или `null`, если переносить нечего либо под `key` уже есть значение. Уже существующее значение под `key` остаётся, и ничего не переносится.
- Импортировать можно только из `localStorage` и `sessionStorage`. Любой другой адаптер выбрасывает `StorageError`.
- Источник удаляется только после успешной записи на новое место. Начиная с `3.1.1`, если из-за `keyPrefix: false` источник и цель оказываются одним физическим ключом, только что записанная обёртка сохраняется (ISSUE-14).

### size() {#size}

```typescript
async size(detailed?: boolean): Promise<SizeInfo>
```

Возвращает сведения о размере хранилища.

#### Параметры {#parameters-7}
- `detailed` (необязательно): включить подробную разбивку

#### Возвращает {#returns-3}
Объект со сведениями о размере

#### Пример {#example-6}
```typescript
const size = await storage.size();
console.log(`Total: ${size.total} bytes, Items: ${size.count}`);

const detailed = await storage.size(true);
console.log('By storage:', detailed.byStorage);
```

### query() {#query}

```typescript
async query<T = unknown>(
  condition: QueryCondition,
  options?: StorageOptions & QueryOptions
): Promise<Array<{ key: string; value: T }>>
```

Ищет в хранилище по расширенным условиям. Условия сопоставляются с **декодированным значением** по **простым именам полей** (например, `{ age: { $gte: 18 } }`); поля обёртки, такие как `key`, `tags`, `created` и `expires`, в запросах **недоступны**. Полная модель и операторы (`$eq $ne $gt $gte $lt $lte $in $nin $regex $exists $type $and $or $not`) описаны в [API запросов](../features/query.md).

#### Параметры {#parameters-8}
- `condition`: условия запроса, которые сопоставляются с сохранённым значением
- `options` (необязательно): опции хранилища и опции запроса (`sort`, `skip`, `limit`, `select`)

#### Возвращает {#returns-4}
Массив подходящих пар «ключ — значение»

#### Пример {#example-7}
```typescript
// Query by a value field
const admins = await storage.query({
  role: 'admin'
});

// Range query on a value field
const adults = await storage.query({
  age: { $gte: 18 }
});

// Complex query — bare value fields + logical operators
const results = await storage.query({
  $and: [
    { status: 'active' },
    { score: { $gte: 10 } }
  ]
});
```

### subscribe() {#subscribe}

```typescript
subscribe(
  callback: SubscriptionCallback,
  options?: StorageOptions
): UnsubscribeFunction
```

Подписывает на изменения в хранилище.

#### Параметры {#parameters-9}
- `callback`: функция, которая вызывается при изменениях
- `options` (необязательно): опции хранилища

#### Возвращает {#returns-5}
Функция для отписки

#### Пример {#example-8}
```typescript
const unsubscribe = storage.subscribe((change) => {
  console.log(`Key ${change.key} changed`);
  console.log('Old value:', change.oldValue);
  console.log('New value:', change.newValue);
});

// Later...
unsubscribe();
```

#### Какие хранилища действительно присылают события {#which-backends-actually-deliver}

Без `options` подписка подключается ко всем зарегистрированным адаптерам, **которые умеют посылать события изменения**: `memory`, `localStorage`, `sessionStorage` и `url`. У `indexedDB`, `cookies` и `cache` нативных уведомлений нет, поэтому они пропускаются, и подписка без указания хранилища слышит меньше хранилищ, чем зарегистрировано. Так и задумано: наблюдатель слышит всех, кто умеет говорить.

Если явно назвать хранилище, за которым нельзя наблюдать, в журнал уйдёт предупреждение: подписка, которая никогда не сработает, почти наверняка не то, что вы хотели:

```typescript
storage.subscribe(cb, { storage: 'indexedDB' });
// [strata-storage] subscribe: storage "indexedDB" does not support change events,
// so this subscription will never fire.
```

:::note До версии 2.9.0
Раньше вызов без указания хранилища **выбрасывал** `NotSupportedError: Operation 'subscribe' is not supported by indexedDB adapter`, потому что рассылка не пропускала хранилища без подписки, а `indexedDB` зарегистрирован в каждом стандартном экземпляре. Ошибка всплывала из того места, где оформляли подписку, и часто не давала приложению запуститься. Обходным путём было указать `{ storage: 'localStorage' }`; он по-прежнему работает и точнее, когда важно только одно хранилище.
:::

### export() {#export}

```typescript
async export(options?: ExportOptions): Promise<string>
```

Выгружает данные хранилища.

#### Параметры {#parameters-10}
- `options` (необязательно): опции экспорта

#### Возвращает {#returns-6}
Выгруженные данные в виде строки

#### Пример {#example-9}
```typescript
// Export all data
const backup = await storage.export();

// Export specific keys
const userData = await storage.export({
  keys: ['user', 'preferences', 'settings'],
  format: 'json',
  pretty: true
});
```

### import() {#import}

```typescript
async import(data: string, options?: ImportOptions): Promise<void>
```

Загружает данные в хранилище.

#### Параметры {#parameters-11}
- `data`: данные для импорта
- `options` (необязательно): опции импорта

#### Пример {#example-10}
```typescript
// Import with overwrite
await storage.import(backupData, {
  format: 'json',
  overwrite: true
});

// Import with merge
await storage.import(partialData, {
  merge: 'shallow'
});
```

### snapshot() {#snapshot}

```typescript
async snapshot(options?: ExportOptions): Promise<string>
```

Создаёт переносимую резервную копию всех сохранённых данных с проверкой целостности. Добавлено в `2.5.0`. В возвращаемую строку встроен манифест (версия, отметка времени, контрольная сумма FNV-1a и полный экспорт с метаданными), чтобы [`restore()`](#restore) мог распознать повреждённую копию. Для снимков по расписанию добавьте `config.autoBackup`.

#### Возвращает {#returns-7}
Строка JSON с манифестом контрольной суммы и данными.

#### Пример {#example-11}
```typescript
const backup = await storage.snapshot();
// Persist `backup` to a file, server, or another storage type.
```

### restore() {#restore}

```typescript
async restore(snapshot: string, options?: ImportOptions): Promise<void>
```

Восстанавливает данные из строки [`snapshot()`](#snapshot). Добавлено в `2.5.0`. Проверяет контрольную сумму манифеста и выбрасывает `IntegrityError`, если копия повреждена. Обычная строка экспорта (без манифеста) тоже принимается и импортируется напрямую. Данные снимка записываются обратно вместе с полными обёртками, поэтому TTL, теги, флаги шифрования и контрольные суммы сохраняются.

#### Параметры {#parameters-12}
- `snapshot`: строка, созданная `snapshot()` (или обычная строка `export()`)
- `options` (необязательно): опции импорта

#### Пример {#example-12}
```typescript
try {
  await storage.restore(backup);
} catch (error) {
  if (error instanceof IntegrityError) {
    // The backup is corrupted — checksum mismatch.
  }
}
```

Полный набор средств (целостность, надёжная запись, зеркало, автокопирование) описан в разделе [«Восстановление и целостность»](../features/recovery.md).

### getTTL() {#getttl}

```typescript
async getTTL(key: string, options?: StorageOptions): Promise<number | null>
```

Возвращает срок действия ключа.

#### Параметры {#parameters-13}
- `key`: ключ, который нужно проверить
- `options` (необязательно): опции хранилища

#### Возвращает {#returns-8}
Миллисекунды до истечения или `null`, если TTL не задан

#### Пример {#example-13}
```typescript
const ttl = await storage.getTTL('sessionToken');
if (ttl && ttl < 60000) {
  // Token expires in less than 1 minute
  await refreshToken();
}
```

### extendTTL() {#extendttl}

```typescript
async extendTTL(
  key: string,
  extension: number,
  options?: StorageOptions
): Promise<void>
```

Продлевает TTL ключа.

#### Параметры {#parameters-14}
- `key`: ключ, срок которого нужно продлить
- `extension`: сколько миллисекунд добавить к текущему TTL
- `options` (необязательно): опции хранилища

#### Пример {#example-14}
```typescript
// Extend by 1 hour
await storage.extendTTL('session', 3600000);
```

### persist() {#persist}

```typescript
async persist(key: string, options?: StorageOptions): Promise<void>
```

Делает ключ постоянным (снимает TTL).

#### Параметры {#parameters-15}
- `key`: ключ, который нужно сделать постоянным
- `options` (необязательно): опции хранилища

#### Пример {#example-15}
```typescript
await storage.persist('importantData');
```

### getExpiring() {#getexpiring}

```typescript
async getExpiring(
  timeWindow: number,
  options?: StorageOptions
): Promise<Array<{ key: string; expiresIn: number }>>
```

Возвращает элементы, срок которых истекает в заданном окне времени.

#### Параметры {#parameters-16}
- `timeWindow`: на сколько миллисекунд вперёд смотреть
- `options` (необязательно): опции хранилища

#### Возвращает {#returns-9}
Массив элементов с истекающим сроком

#### Пример {#example-16}
```typescript
// Get items expiring in next hour
const expiring = await storage.getExpiring(3600000);
for (const item of expiring) {
  console.log(`${item.key} expires in ${item.expiresIn}ms`);
}
```

### cleanupExpired() {#cleanupexpired}

```typescript
async cleanupExpired(options?: StorageOptions): Promise<number>
```

Вручную запускает очистку истёкших элементов.

#### Параметры {#parameters-17}
- `options` (необязательно): опции хранилища

#### Возвращает {#returns-10}
Число удалённых элементов

#### Пример {#example-17}
```typescript
const removed = await storage.cleanupExpired();
console.log(`Cleaned up ${removed} expired items`);
```

### generatePassword() {#generatepassword}

```typescript
generatePassword(length?: number): string
```

Создаёт надёжный случайный пароль.

#### Параметры {#parameters-18}
- `length` (необязательно): длина пароля (по умолчанию: 32)

#### Возвращает {#returns-11}
Созданный пароль

#### Пример {#example-18}
```typescript
const password = storage.generatePassword(16);
```

### hash() {#hash}

```typescript
async hash(data: string): Promise<string>
```

Хеширует данные алгоритмом SHA-256.

#### Параметры {#parameters-19}
- `data`: данные для хеширования

#### Возвращает {#returns-12}
Хеш в шестнадцатеричном виде

#### Пример {#example-19}
```typescript
const hash = await storage.hash('sensitive-data');
```

### getAvailableStorageTypes() {#getavailablestoragetypes}

```typescript
getAvailableStorageTypes(): StorageType[]
```

Возвращает список доступных типов хранилищ.

#### Возвращает {#returns-13}
Массив имён доступных типов хранилищ

#### Пример {#example-20}
```typescript
const types = storage.getAvailableStorageTypes();
// ['indexedDB', 'localStorage', 'sessionStorage', 'memory']
```

### getCapabilities() {#getcapabilities}

```typescript
getCapabilities(storage?: StorageType): StorageCapabilities | Record<string, StorageCapabilities>
```

Возвращает возможности адаптеров хранилищ.

#### Параметры {#parameters-20}
- `storage` (необязательно): конкретный тип хранилища

#### Возвращает {#returns-14}
Объект возможностей или карта всех возможностей

#### Пример {#example-21}
```typescript
// Get specific adapter capabilities
const indexedDBCaps = storage.getCapabilities('indexedDB');

// Get all capabilities
const allCaps = storage.getCapabilities();
```

### close() {#close}

```typescript
async close(): Promise<void>
```

Закрывает все соединения с хранилищами и освобождает ресурсы.

#### Пример {#example-22}
```typescript
// Clean shutdown
await storage.close();
```

## Функции-фабрики {#factory-functions}

Они экспортируются на уровне модуля (это не статические методы класса).

### defineStorage() {#definestorage}

```typescript
function defineStorage(config?: StrataConfig): Strata
```

Создаёт экземпляр `Strata`, в котором уже зарегистрированы стандартные веб-адаптеры. Рекомендуемая точка входа, см. [«Создание экземпляра»](#creating-an-instance).

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ encryption: { enabled: true, password: '…' } });
```

### registerWebAdapters() {#registerwebadapters}

```typescript
function registerWebAdapters(strata: Strata): Strata
```

Регистрирует в существующем экземпляре адаптеры памяти, `localStorage`, `sessionStorage`, IndexedDB, cookie и Cache API и возвращает его для цепочки вызовов. Внутри её использует `defineStorage()`; вызывайте её сами, чтобы добавить стандартный веб-набор к `new Strata(...)`, который вы настроили.

### ensureInitialized() {#ensureinitialized}

```typescript
function ensureInitialized(): Promise<void>
```

Экспортируется из `strata-storage/default`. Принудительно инициализирует готовый экземпляр `storage` и дожидается готовности. Необязательна (каждая операция сама дожидается готовности) и идемпотентна.

## События {#events}

Класс Strata посылает события через систему подписок:

- `set` — значение записано
- `remove` — значение удалено  
- `clear` — хранилище очищено
- `expire` — срок действия элемента истёк

## Обработка ошибок {#error-handling}

Любой асинхронный метод может выбросить ошибку. Подробности — на странице [«Классы ошибок»](./errors.md).

```typescript
import { StorageError, QuotaExceededError } from 'strata-storage';

try {
  await storage.set('data', largeData);
} catch (error) {
  if (error instanceof QuotaExceededError) {
    // Handle quota exceeded
  } else if (error instanceof StorageError) {
    // Handle other storage errors
  }
}
```

## Что дальше {#next-steps}

- Узнайте об [опциях хранилища](./types.md#storageoptions)
- Посмотрите [адаптеры хранилищ](../adapters/README.md)
- Прочитайте об [обработке ошибок](./errors.md)
