---
title: "Проверка нативного хранилища на устройстве"
topics: [capacitor, ios, android, testing]
description: "Проверьте нативные адаптеры Strata Storage в установленном приложении iOS или Android: подготовка на Capacitor 9, синхронизация, запись, чтение и перезапуск."
---

# Проверка нативного хранилища на устройстве

> **Для кого:** автор пакета (или участник, у которого есть Xcode и Android Studio).
>
> **Зачем:** проверки качества (typecheck, build и lint) охватывают слой JS/TS, но не достают до нативного моста. Каждое изменение кода Swift для iOS или Java для Android нужно проверить вручную на симуляторе или реальном устройстве. Здесь даны точные шаги и ожидаемые результаты, чтобы ничего не пропустить.
>
> **Для версий 5.x:** приложение на Capacitor 9 с Android API 26 или новее и compile SDK 37 либо с iOS 16 или новее.

---

## Оглавление {#contents}

1. [Почему нативную проверку нельзя автоматизировать](#1-why-native-verification-cannot-be-automated)
2. [Подготовка приложения](#2-host-app-setup)
3. [Матрица тестов](#3-test-matrix)
   - [3.1 Preferences (UserDefaults / SharedPreferences)](#31-preferences-userdefaults--sharedpreferences)
   - [3.2 Secure (Keychain / Android Keystore)](#32-secure-keychain--android-keystore)
   - [3.3 SQLite](#33-sqlite)
   - [3.4 Filesystem](#34-filesystem)
   - [3.5 `isAvailable` для каждого типа хранилища](#35-isavailable-per-storage-type)
4. [Контрольный список: ожидаемое и фактическое](#4-expected-vs-actual-checklist)
5. [Устранение неполадок](#5-troubleshooting)

---

## 1. Почему нативную проверку нельзя автоматизировать {#1-why-native-verification-cannot-be-automated}

Мост Capacitor сериализует каждый вызов из JavaScript к нативному методу, зарегистрированному в `StrataStoragePlugin.m`. В любой среде веб/Node `isCapacitor()` возвращает `false`, и каждый вызов `StrataStorage.*` уходит в веб-вариант: запустить среду iOS или Android вне реального устройства или симулятора нельзя.

Поэтому вне реального устройства нельзя проверить четыре вещи:

- **Несколько хранилищ SQLite** — создают ли два экземпляра `SqliteAdapter` с разными `database`/`table` физически отдельные таблицы на диске.
- **Форма прочитанного значения** — возвращает ли нативный `get` полную обёртку `StorageValue` (с `created`, `updated`, `expires`, `tags`, `metadata`), а не только само значение.
- **`size(true)`** — заполняет ли нативная сторона разбивку по байтам `detailed.keys / values / metadata`.
- **Файловая система** — действительно ли чтение и запись идут в папку документов приложения на обеих платформах.

Точка регистрации — макрос CAP_PLUGIN в `StrataStoragePlugin.m`: если метода нет в этом списке, любой его вызов из JS молча возвращает `undefined`. Если метод кажется недоступным, первым делом проверьте этот список.

---

## 2. Подготовка приложения {#2-host-app-setup}

Нужно приложение Capacitor, в котором `strata-storage` указан как локальная зависимость. Основной вариант — демо-приложение в `example-apps/demo-app/`. Если хочется чистого пробного приложения, шаги ниже создают его с нуля.

### 2.1 Создайте приложение Capacitor (или возьмите готовое) {#21-create-or-reuse-a-capacitor-host-app}

```bash
# Option A — use the existing demo app
cd /path/to/strata-storage/example-apps/demo-app
yarn install

# Option B — create a minimal host from scratch
mkdir strata-verify && cd strata-verify
yarn init -y
yarn add @capacitor/core @capacitor/cli @capacitor/ios @capacitor/android
npx cap init StrataVerify com.example.strataverify --web-dir dist
```

### 2.2 Укажите локальную сборку strata-storage {#22-point-to-your-local-build-of-strata-storage}

Сначала соберите пакет, затем сошлитесь на него через `file:`, чтобы приложение видело именно ваш нативный код.

```bash
# From the strata-storage root
yarn build

# In your host app's package.json, add:
# "strata-storage": "file:../../"   (adjust the relative path)
yarn install
```

### 2.3 Добавьте нативные платформы (пропустите, если они уже есть) {#23-add-native-platforms-skip-if-they-already-exist}

```bash
npx cap add ios
npx cap add android
```

### 2.4 Синхронизируйте {#24-sync}

Синхронизация нужна каждый раз, когда вы пересобираете `strata-storage` или меняете любой нативный файл.

```bash
npx cap sync ios
npx cap sync android
```

`cap sync` копирует собранный бандл JS и нативный плагин в проекты Xcode и Gradle. CocoaPods он не устанавливает.

### 2.5 iOS: CocoaPods / SPM {#25-ios--cocoapods--spm}

```bash
cd ios/App
pod install
cd ../..
```

Если проект использует Swift Package Manager, а не CocoaPods, откройте `ios/App/App.xcodeproj` в Xcode, выберите **File > Packages > Resolve Package Versions** и дождитесь завершения.

С CocoaPods открывайте workspace, а не `.xcodeproj`:

```bash
npx cap open ios
# or, with CocoaPods: open ios/App/App.xcworkspace
```

Выберите симулятор или подключённое устройство на панели Xcode и нажмите **Run** (⌘R).

### 2.6 Android: синхронизация Gradle {#26-android--gradle-sync}

```bash
npx cap open android
```

Откроется Android Studio. Дождитесь окончания **Gradle sync** (индикатор внизу). Если синхронизация не удалась, выберите **Build > Sync Project with Gradle Files** и посмотрите ошибки на панели **Build**.

Выберите эмулятор или подключённое устройство в списке и нажмите **Run** (зелёный треугольник).

### 2.7 Как подключить тестовый скрипт к приложению {#27-plumbing-the-test-script-into-the-app}

Проще всего добавить в приложение кнопку, которая вызывает функцию `runStorageTests()` и выводит результаты в видимый элемент `<pre>` или в нативный журнал. Фрагменты в §3 — самостоятельные асинхронные функции, которые можно вызвать этой кнопкой. Проходя матрицу, выводите результат через `console.log` (его видно в консоли устройства Xcode и в `adb logcat`).

---

## 3. Матрица тестов {#3-test-matrix}

Во всех фрагментах используется `defineStorage()` из `strata-storage`. Импортируйте его в начале тестового файла:

```typescript
import { defineStorage } from 'strata-storage';
import { PreferencesAdapter } from 'strata-storage/capacitor';
import { SecureAdapter } from 'strata-storage/capacitor';
import { SqliteAdapter } from 'strata-storage/capacitor';
import { FilesystemAdapter } from 'strata-storage/capacitor';
```

Разделы независимы. Их можно выполнять в любом порядке и по отдельности.

---

### 3.1 Preferences (UserDefaults / SharedPreferences) {#31-preferences-userdefaults--sharedpreferences}

**Нативная основа:** `NSUserDefaults` на iOS, `SharedPreferences` на Android. Данные сохраняются между перезапусками приложения, но не шифруются. Не храните здесь токены и учётные данные.

```typescript
async function testPreferences() {
  const storage = defineStorage({
    defaultStorages: ['preferences'],
  });
  storage.registerAdapter(new PreferencesAdapter());
  await storage.refreshAdapters();

  // --- set / get round-trip ---
  await storage.set('pref_test_key', 'hello-native', { storage: 'preferences' });
  const got = await storage.get<string>('pref_test_key', { storage: 'preferences' });
  console.assert(got === 'hello-native', 'FAIL preferences: get after set');

  // --- keys ---
  await storage.set('pref_key_a', 1, { storage: 'preferences' });
  await storage.set('pref_key_b', 2, { storage: 'preferences' });
  const keys = await storage.keys(undefined, { storage: 'preferences' });
  console.assert(keys.includes('pref_test_key'), 'FAIL preferences: keys missing pref_test_key');
  console.assert(keys.includes('pref_key_a'), 'FAIL preferences: keys missing pref_key_a');

  // --- remove ---
  await storage.remove('pref_key_a', { storage: 'preferences' });
  const afterRemove = await storage.keys(undefined, { storage: 'preferences' });
  console.assert(!afterRemove.includes('pref_key_a'), 'FAIL preferences: key still present after remove');

  // --- clear ---
  await storage.clear({ storage: 'preferences' });
  const afterClear = await storage.keys(undefined, { storage: 'preferences' });
  console.assert(afterClear.length === 0, 'FAIL preferences: keys not empty after clear');

  console.log('PASS preferences');
}
```

**Ожидаемые результаты:**

| Шаг | Ожидается |
|------|----------|
| `get` после `set` | Возвращает `'hello-native'` (строку, не null) |
| `keys` | В массиве есть оба записанных ключа |
| `keys` после `remove` | `pref_key_a` нет; остальные ключи на месте |
| `keys` после `clear` | Пустой массив `[]` |

**Проверка сохранности:** полностью остановите приложение (смахните на iOS, принудительно остановите на Android), запустите снова и вызовите `storage.get('pref_test_key', { storage: 'preferences' })` до вызова `clear`. Должно по-прежнему вернуться `'hello-native'`.

---

### 3.2 Secure (Keychain / Android Keystore) {#32-secure-keychain--android-keystore}

**Нативная основа:** на iOS — Keychain (`SecItemAdd`/`SecItemCopyMatching`); на Android — AES-256-GCM с ключами, созданными в Android Keystore. Ваше приложение ключа не передаёт.

**Примечание для Android:** Strata Storage 5.x собирается с API 37. Если синхронизация Gradle не удалась, проверьте инструменты Capacitor 9 и compile SDK приложения, а потом повторите **File > Sync Project with Gradle Files** в Android Studio.

```typescript
async function testSecure() {
  const storage = defineStorage({
    defaultStorages: ['secure'],
  });
  storage.registerAdapter(new SecureAdapter());
  await storage.refreshAdapters();

  const secret = 'super-secret-token-abc123';
  await storage.set('secure_token', secret, { storage: 'secure' });

  // --- basic round-trip ---
  const got = await storage.get<string>('secure_token', { storage: 'secure' });
  console.assert(got === secret, 'FAIL secure: get after set');

  // --- keys and remove ---
  const keys = await storage.keys(undefined, { storage: 'secure' });
  console.assert(keys.includes('secure_token'), 'FAIL secure: key missing from keys()');

  await storage.remove('secure_token', { storage: 'secure' });
  const gone = await storage.get<string>('secure_token', { storage: 'secure' });
  console.assert(gone === null, 'FAIL secure: key still readable after remove');

  console.log('PASS secure');
}
```

**Сохранность после перезапуска:** это самое важное свойство адаптера Secure. Вызвав `set`, принудительно закройте приложение и запустите снова. Затем:

```typescript
// Run this in isolation AFTER relaunching the app — do NOT call clear() before restarting
const storage = defineStorage({
  defaultStorages: ['secure'],
});
storage.registerAdapter(new SecureAdapter());
await storage.refreshAdapters();
const token = await storage.get<string>('secure_token', { storage: 'secure' });
console.assert(token === 'super-secret-token-abc123', 'FAIL secure: not persisted across restart');
console.log('PASS secure persistence');
```

**Ожидаемые результаты:**

| Шаг | Ожидается |
|------|----------|
| `get` после `set` | Возвращает точную строку секрета |
| `keys` | Содержит `'secure_token'` |
| `get` после `remove` | Возвращает `null` |
| `get` после перезапуска приложения | Возвращает точную строку секрета (Keychain / Android Keystore пережили перезапуск) |

#### 3.2b Android: обновление с 4.x {#32b-android-upgrading-from-4x}

Версия 4.x хранила защищённые значения в `EncryptedSharedPreferences` из Jetpack. 5.x хранит их в собственном файле, зашифрованном ключами из Android Keystore, и переносит каждое старое значение при первом чтении.

1. Установите сборку приложения с `strata-storage@4.0.1` и запишите `secure_token` фрагментом выше.
2. Поверх неё установите сборку с 5.x. Не удаляйте приложение между шагами: вместе с ним удалятся данные.
3. Прочитайте `secure_token`. Должен вернуться тот же секрет.
4. Принудительно остановите приложение, откройте снова и прочитайте ещё раз. Теперь значение приходит из нового файла.

#### 3.2c Android: после восстановления из копии {#32c-android-after-a-restore}

Резервная копия может вернуть зашифрованный файл, но никогда не вернёт его ключ. Прочитайте защищённое значение в восстановленном приложении: `get()` должен завершиться ошибкой `StorageReadError` (`code: 'STORAGE_READ_FAILED'`). `null` здесь означал бы «ничего не сохранено», а это неправда.

---

### 3.3 SQLite {#33-sqlite}

Проверить нужно четыре вещи: (a) полная обёртка `StorageValue` сохраняется после записи и чтения, (b) по истечении TTL возвращается null, (c) два экземпляра адаптера с разными `database`/`table` не видят данных друг друга и (d) `size(true)` возвращает разбивку `detailed`.

#### 3.3a Значение с тегами, TTL и метаданными {#33a-value-round-trip-with-tags-ttl-and-metadata}

```typescript
async function testSqliteRoundTrip() {
  const sqlite = new SqliteAdapter({ database: 'strata', table: 'storage' });
  const storage = defineStorage({
    defaultStorages: ['sqlite'],
  });
  storage.registerAdapter(sqlite);
  await storage.refreshAdapters();

  const payload = {
    userId: 'u_001',
    profile: { name: 'Alice', role: 'admin' },
    scores: [10, 20, 30],
  };

  await storage.set('rt_test', payload, {
    storage: 'sqlite',
    tags: ['user', 'profile'],
    expireAt: Date.now() + 60_000,          // 60 s from now
    metadata: { source: 'verify-run' },
  });

  const wrapper = await sqlite.get<typeof payload>('rt_test');

  // Shape assertions — these all fail if native returns a bare value instead of the wrapper
  console.assert(wrapper !== null, 'FAIL sqlite round-trip: get returned null');
  console.assert(typeof wrapper?.created === 'number', 'FAIL sqlite round-trip: created missing');
  console.assert(typeof wrapper?.updated === 'number', 'FAIL sqlite round-trip: updated missing');
  console.assert(typeof wrapper?.expires === 'number', 'FAIL sqlite round-trip: expires missing');
  console.assert(Array.isArray(wrapper?.tags), 'FAIL sqlite round-trip: tags not an array');
  console.assert(wrapper?.tags?.includes('profile'), 'FAIL sqlite round-trip: tag "profile" missing');
  console.assert(wrapper?.metadata?.source === 'verify-run', 'FAIL sqlite round-trip: metadata wrong');

  // Value shape
  console.assert(wrapper?.value?.userId === 'u_001', 'FAIL sqlite round-trip: value.userId wrong');
  console.assert(wrapper?.value?.scores?.length === 3, 'FAIL sqlite round-trip: value.scores length wrong');

  console.log('PASS sqlite round-trip');
}
```

**Что проверяется:** нативный обработчик `get` возвращает полный объект `StorageValue<T>`, а не сырые байты столбца. Адаптер JS выполняет `result.value as StorageValue<T>`: если нативная сторона отправит только само значение, все проверки формы выше не пройдут.

#### 3.3b Истечение TTL {#33b-ttl-expiry}

```typescript
async function testSqliteTtl() {
  const sqlite = new SqliteAdapter({ database: 'strata', table: 'storage' });
  const storage = defineStorage({
    defaultStorages: ['sqlite'],
  });
  storage.registerAdapter(sqlite);
  await storage.refreshAdapters();

  // Write with a 1-second TTL
  await storage.set('ttl_test', 'ephemeral', {
    storage: 'sqlite',
    expireAt: Date.now() + 1_000,
  });

  // Immediately readable
  const before = await storage.get<string>('ttl_test', { storage: 'sqlite' });
  console.assert(before === 'ephemeral', 'FAIL sqlite TTL: not readable before expiry');

  // Wait for expiry
  await new Promise(resolve => setTimeout(resolve, 1_500));

  const after = await storage.get<string>('ttl_test', { storage: 'sqlite' });
  console.assert(after === null, 'FAIL sqlite TTL: key still readable after expiry');

  console.log('PASS sqlite TTL');
}
```

#### 3.3c Изоляция хранилищ {#33c-multi-store-isolation}

Это суть контракта нескольких хранилищ: два экземпляра `SqliteAdapter` с разными `database` или `table` должны соответствовать отдельным физическим таблицам, и данные никогда не должны перетекать из одной в другую.

```typescript
async function testSqliteMultiStore() {
  // Adapter A — database 'alpha', table 'main'
  const adapterA = new SqliteAdapter({ database: 'alpha', table: 'main' });
  const storageA = defineStorage({
    defaultStorages: ['sqlite'],
  });
  storageA.registerAdapter(adapterA);
  await storageA.refreshAdapters();

  // Adapter B — database 'beta', table 'main'
  const adapterB = new SqliteAdapter({ database: 'beta', table: 'main' });
  const storageB = defineStorage({
    defaultStorages: ['sqlite'],
  });
  storageB.registerAdapter(adapterB);
  await storageB.refreshAdapters();

  // Write the SAME key with different values to each store
  await storageA.set('collision_key', 'value-from-alpha', { storage: 'sqlite' });
  await storageB.set('collision_key', 'value-from-beta', { storage: 'sqlite' });

  const fromA = await storageA.get<string>('collision_key', { storage: 'sqlite' });
  const fromB = await storageB.get<string>('collision_key', { storage: 'sqlite' });

  console.assert(fromA === 'value-from-alpha', 'FAIL sqlite multi-store: alpha value wrong');
  console.assert(fromB === 'value-from-beta', 'FAIL sqlite multi-store: beta value wrong');
  console.assert(fromA !== fromB, 'FAIL sqlite multi-store: stores are not isolated');

  // Clearing one store must not affect the other
  await storageA.clear({ storage: 'sqlite' });
  const afterClearA = await storageA.get<string>('collision_key', { storage: 'sqlite' });
  const stillInB = await storageB.get<string>('collision_key', { storage: 'sqlite' });

  console.assert(afterClearA === null, 'FAIL sqlite multi-store: clear did not remove from alpha');
  console.assert(stillInB === 'value-from-beta', 'FAIL sqlite multi-store: clear leaked into beta');

  console.log('PASS sqlite multi-store');
}
```

**Что проверяется:** нативный обработчик использует переданные `database` и `table`, поэтому `alpha.db` и `beta.db` — разные файлы на диске. Если бы он их игнорировал, оба хранилища возвращали бы значение, записанное последним.

#### 3.3d Форма `size(true)` {#33d-sizetrue-shape}

```typescript
async function testSqliteDetailedSize() {
  const sqlite = new SqliteAdapter({ database: 'strata', table: 'storage' });
  const storage = defineStorage({
    defaultStorages: ['sqlite'],
  });
  storage.registerAdapter(sqlite);
  await storage.refreshAdapters();

  // Seed a couple of entries so size is non-zero
  await storage.set('sz_a', { x: 1 }, { storage: 'sqlite', tags: ['t1'] });
  await storage.set('sz_b', 'plain string', { storage: 'sqlite' });

  const info = await sqlite.size(true);

  console.assert(typeof info.total === 'number', 'FAIL sqlite size: total not a number');
  console.assert(typeof info.count === 'number', 'FAIL sqlite size: count not a number');
  console.assert(info.count >= 2, 'FAIL sqlite size: count below 2 after seeding');

  // These must be populated when detailed=true
  console.assert(info.detailed !== undefined, 'FAIL sqlite size: detailed undefined');
  console.assert(typeof info.detailed?.keys === 'number', 'FAIL sqlite size: detailed.keys not a number');
  console.assert(typeof info.detailed?.values === 'number', 'FAIL sqlite size: detailed.values not a number');
  console.assert(typeof info.detailed?.metadata === 'number', 'FAIL sqlite size: detailed.metadata not a number');

  // Sanity: the sum of the three columns should be close to total
  const colSum = (info.detailed?.keys ?? 0) + (info.detailed?.values ?? 0) + (info.detailed?.metadata ?? 0);
  // Allow for padding / overhead — just check it's within an order of magnitude
  console.assert(colSum > 0 && colSum <= info.total * 5, 'FAIL sqlite size: column sum implausible');

  console.log('PASS sqlite size detailed', info);
}
```

**Ожидаемая форма `info`:**

```json
{
  "total": 312,
  "count": 2,
  "detailed": {
    "keys": 10,
    "values": 280,
    "metadata": 22
  }
}
```

Точное число байтов зависит от устройства и содержимого строк; важно, что все три поля `detailed` есть и они неотрицательны.

---

### 3.4 Filesystem {#34-filesystem}

**Нативная основа:** по одному файлу JSON на ключ, в выделенной подпапке изолированного хранилища приложения:

- iOS: файл `<NSDocumentsDirectory>/strata_storage/<sanitised-key>.json`
- Android: файл `<Context.getFilesDir()>/strata_storage/<sanitised-key>.json`

Полная обёртка `StorageValue` сериализуется в JSON и записывается как содержимое файла. `keys()` перечисляет папку. `size()` складывает размеры файлов.

```typescript
async function testFilesystem() {
  const fsAdapter = new FilesystemAdapter();

  // Confirm the adapter reports itself as available on-device
  const available = await fsAdapter.isAvailable();
  console.assert(available === true, 'FAIL filesystem: isAvailable() returned false — plugin not wired?');

  const storage = defineStorage({
    defaultStorages: ['filesystem'],
  });
  storage.registerAdapter(fsAdapter);
  await storage.refreshAdapters();

  // --- set / get ---
  const testValue = { report: 'q1-2026', lines: 42 };
  await storage.set('fs_doc', testValue, { storage: 'filesystem' });

  const got = await storage.get<typeof testValue>('fs_doc', { storage: 'filesystem' });
  console.assert(got?.report === 'q1-2026', 'FAIL filesystem: get after set — report field wrong');
  console.assert(got?.lines === 42, 'FAIL filesystem: get after set — lines field wrong');

  // --- keys ---
  await storage.set('fs_doc_b', 'extra', { storage: 'filesystem' });
  const keys = await storage.keys(undefined, { storage: 'filesystem' });
  console.assert(keys.includes('fs_doc'), 'FAIL filesystem: keys missing fs_doc');
  console.assert(keys.includes('fs_doc_b'), 'FAIL filesystem: keys missing fs_doc_b');

  // --- remove ---
  await storage.remove('fs_doc_b', { storage: 'filesystem' });
  const afterRemove = await storage.keys(undefined, { storage: 'filesystem' });
  console.assert(!afterRemove.includes('fs_doc_b'), 'FAIL filesystem: key present after remove');

  // --- size ---
  const sizeInfo = await fsAdapter.size();
  console.assert(typeof sizeInfo.total === 'number' && sizeInfo.total > 0, 'FAIL filesystem: size().total not positive');
  console.assert(sizeInfo.count >= 1, 'FAIL filesystem: size().count is 0 after writing');

  // --- clear ---
  await storage.clear({ storage: 'filesystem' });
  const afterClear = await storage.keys(undefined, { storage: 'filesystem' });
  console.assert(afterClear.length === 0, 'FAIL filesystem: keys not empty after clear');

  console.log('PASS filesystem');
}
```

**Проверка файла на диске (необязательна, но полезна):**

В симуляторе iOS убедиться, что файл существует, можно через окно устройств Xcode: **Window > Devices and Simulators**, выберите симулятор, нажмите значок настроек рядом с приложением и выберите **Download Container**. Распакуйте `.xcappdata` и найдите `AppData/Documents/strata_storage/fs_doc.json`.

В эмуляторе Android откройте **Device File Explorer** в Android Studio (панель внизу справа) и перейдите в `data/data/<your.app.id>/files/strata_storage/`. После успешного `set` там должен появиться `fs_doc.json`.

---

### 3.5 `isAvailable` для каждого типа хранилища {#35-isavailable-per-storage-type}

Прежде чем проходить всю матрицу, вызовите `isAvailable()` для каждого адаптера и убедитесь, что мост плагина подключён. Если где-то неожиданно вернулось `false`, см. §5 «Устранение неполадок».

```typescript
async function testIsAvailable() {
  const prefs = new PreferencesAdapter();
  const secure = new SecureAdapter();
  const sqlite = new SqliteAdapter();
  const fs = new FilesystemAdapter();

  const results = {
    preferences: await prefs.isAvailable(),
    secure: await secure.isAvailable(),
    sqlite: await sqlite.isAvailable(),
    filesystem: await fs.isAvailable(),
  };

  console.log('isAvailable results:', results);

  // All four must be true on both platforms
  Object.entries(results).forEach(([name, val]) => {
    console.assert(val === true, `FAIL isAvailable: ${name} returned false`);
  });

  console.log('PASS isAvailable');
}
```

**Ожидаемая матрица платформ:**

| Тип хранилища | Симулятор iOS | Реальное устройство iOS | Эмулятор Android | Реальное устройство Android |
|---|:---:|:---:|:---:|:---:|
| `preferences` | `true` | `true` | `true` | `true` |
| `secure` | `true` | `true` | `true` | `true` |
| `sqlite` | `true` | `true` | `true` | `true` |
| `filesystem` | `true` | `true` | `true` | `true` |

На веб-платформе (без Capacitor) `isAvailable()` намеренно возвращает `false`: проверку закрывает `isCapacitor()`. Во вкладке браузера эти тесты всегда вернут `false`.

---

## 4. Контрольный список: ожидаемое и фактическое {#4-expected-vs-actual-checklist}

Распечатайте или скопируйте таблицу. Отмечайте ячейки, проходя матрицу на каждой платформе. Ячейка зелёная, если все вызовы `console.assert` прошли и в журнале появилось `PASS <section>`.

| Тест | Симулятор iOS | Реальное устройство iOS | Эмулятор Android | Реальное устройство Android |
|---|:---:|:---:|:---:|:---:|
| **isAvailable: preferences** | ☐ | ☐ | ☐ | ☐ |
| **isAvailable: secure** | ☐ | ☐ | ☐ | ☐ |
| **isAvailable: sqlite** | ☐ | ☐ | ☐ | ☐ |
| **isAvailable: filesystem** | ☐ | ☐ | ☐ | ☐ |
| **Preferences: set / get** | ☐ | ☐ | ☐ | ☐ |
| **Preferences: keys** | ☐ | ☐ | ☐ | ☐ |
| **Preferences: remove** | ☐ | ☐ | ☐ | ☐ |
| **Preferences: clear** | ☐ | ☐ | ☐ | ☐ |
| **Preferences: сохранность после перезапуска** | ☐ | ☐ | ☐ | ☐ |
| **Secure: set / get** | ☐ | ☐ | ☐ | ☐ |
| **Secure: remove** | ☐ | ☐ | ☐ | ☐ |
| **Secure: сохранность после перезапуска** | ☐ | ☐ | ☐ | ☐ |
| **Secure: значение, записанное версией 4.x, читается после обновления** | — | — | ☐ | ☐ |
| **Secure: после восстановления из копии `get` выбрасывает ошибку, а не возвращает null** | — | — | ☐ | ☐ |
| **SQLite: значение записано и прочитано (форма обёртки)** | ☐ | ☐ | ☐ | ☐ |
| **SQLite: по истечении TTL возвращается null** | ☐ | ☐ | ☐ | ☐ |
| **SQLite: изоляция хранилищ** | ☐ | ☐ | ☐ | ☐ |
| **SQLite: форма size(true)** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem: isAvailable** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem: set / get** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem: keys / remove** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem: size** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem: clear** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem: файл виден в папке Documents** | ☐ | ☐ | ☐ | ☐ |

---

## 5. Устранение неполадок {#5-troubleshooting}

### Плагин не зарегистрирован: каждый вызов возвращает `undefined` {#plugin-not-registered--every-call-returns-undefined}

Слой JavaScript получает `undefined` от всех нативных вызовов, если в макросе `CAP_PLUGIN` файла `StrataStoragePlugin.m` нет метода или файл не вошёл в нативную сборку. Проверьте:

1. Откройте `ios/Plugin/StrataStoragePlugin.m` и убедитесь, что вызываемый метод есть в блоке `CAP_PLUGIN(StrataStoragePlugin, "StrataStorage", ...)`. Полный список должен быть таким:
   ```
   isAvailable, get, set, remove, clear, keys, size, query, cleanupExpired,
   getUserDefaults, setUserDefaults, getKeychain, setKeychain
   ```
   Операции с файловой системой идут через общие методы `get/set/remove/clear/keys/size` с `storage: 'filesystem'`; отдельные записи CAP_PLUGIN им не нужны.
2. Ещё раз запустите `npx cap sync ios`, чтобы принудительно скопировать обновлённый файл `.m` в проект Xcode, затем очистите сборку (**Product > Clean Build Folder**, ⇧⌘K) и пересоберите.

### iOS: `pod install` не проходит или плагин не найден {#ios-pod-install-fails-or-plugin-not-found}

- Убедитесь, что после `cap sync` пакет `strata-storage` есть в `ios/App/Podfile` (для проектов на CocoaPods). Если его нет, проверьте, что `node_modules/strata-storage/StrataStorage.podspec` существует и корректен.
- Если кэш репозитория устарел, запустите `pod repo update`, затем снова `pod install`.
- Для SPM: проверьте, что локальная ссылка в списке пакетов Xcode указывает на нужную папку `strata-storage`. После повторного `yarn build` может понадобиться сбросить кэш SPM через **File > Packages > Reset Package Caches**.

### Android: `isAvailable()` возвращает `false` для `secure` {#android-isavailable-returns-false-for-secure}

Strata Storage 5.x требует API 26 или новее. Проверьте итоговый минимальный SDK приложения и возьмите образ эмулятора с API 26+.

Если приложение всё ещё собирается с API ниже 37, обновите его конфигурацию Android и синхронизируйте снова:

```groovy
// android/app/build.gradle
android {
    compileSdkVersion 37
    defaultConfig {
        minSdkVersion 26
    }
}
```

### Android: `StorageReadError` с текстом «not on this device» {#android-storagereaderror-for-a-key-that-is-not-on-this-device}

Данные приложения вернулись из резервной копии, а ключ, которым они зашифрованы, Android никогда не копирует. Прочитать эти значения больше нельзя. Очистите защищённое хранилище и попросите пользователя войти ещё раз:

```typescript
await storage.clear({ storage: 'secure' });
```

### Несколько хранилищ SQLite: оба возвращают одно значение {#sqlite-multi-store-both-stores-return-the-same-value}

Нативные обработчики `get`/`set`/`clear`/`keys` получают `database` и `table` из объекта опций JS. Если хранилища всё же пересекаются, выведите в нативном обработчике исходные опции вызова Capacitor и убедитесь, что параметры доходят. На Android это `call.getString("database")` в обработчике на Java, на iOS — `call.getString("database")` в обработчике на Swift. Если вернулось `nil`, адаптер JS параметр не передаёт.

### Filesystem: `isAvailable()` возвращает `false` {#filesystem-isavailable-returns-false}

`FilesystemAdapter.isAvailable()` вызывает через плагин `StrataStorage.isAvailable({ storage: 'filesystem' })`. Нативный обработчик должен явно обработать случай `'filesystem'` и вернуть `{ available: true }`. Если ветки `filesystem` в нём нет, вызов закончится ошибкой или вернёт `false`. Убедитесь, что нативная таблица вызовов охватывает все четыре типа хранилищ.

### Xcode: класс `StrataStoragePlugin` не найден при запуске {#xcode-stratastorageplugin-class-not-found-at-runtime}

Очистите производные данные: в Xcode выберите **Product > Clean Build Folder** (⇧⌘K), удалите `~/Library/Developer/Xcode/DerivedData` и пересоберите. Если класс всё ещё не найден, проверьте, что `StrataStoragePlugin.swift` включён в этап сборки **Compile Sources**.

