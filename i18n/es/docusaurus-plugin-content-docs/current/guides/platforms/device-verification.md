---
title: "Verificación del almacenamiento nativo en dispositivos"
topics: [capacitor, ios, android, testing]
description: "Verifica los adaptadores nativos de Strata Storage en una app instalada de iOS o Android: app anfitriona con Capacitor 9, sincronización y pruebas."
---

# Comprobar el almacenamiento nativo en un dispositivo

> **Para quién:** quien mantiene el paquete (o alguien que contribuye y tiene Xcode y Android Studio).
>
> **Propósito:** los controles de calidad (typecheck + build + lint) cubren la capa JS/TS, pero no pueden llegar al puente nativo. Cada cambio en el código Swift de iOS o Java de Android debe verificarse a mano en un simulador o un dispositivo real. Esta guía da los pasos exactos y los resultados esperados para que no se omita nada.
>
> **Cubre 5.x:** una app anfitriona con Capacitor 9, API 26 de Android o más reciente y SDK de compilación 37, o iOS 16 o posterior.

---

## Contenido {#contents}

1. [Por qué la verificación nativa no se puede automatizar](#1-why-native-verification-cannot-be-automated)
2. [Preparar la app anfitriona](#2-host-app-setup)
3. [Matriz de pruebas](#3-test-matrix)
   - [3.1 Preferences (UserDefaults / SharedPreferences)](#31-preferences-userdefaults--sharedpreferences)
   - [3.2 Secure (Keychain / Android Keystore)](#32-secure-keychain--android-keystore)
   - [3.3 SQLite](#33-sqlite)
   - [3.4 Filesystem](#34-filesystem)
   - [3.5 `isAvailable` por tipo de almacenamiento](#35-isavailable-per-storage-type)
4. [Lista de resultados esperados y obtenidos](#4-expected-vs-actual-checklist)
5. [Solución de problemas](#5-troubleshooting)

---

## 1. Por qué la verificación nativa no se puede automatizar {#1-why-native-verification-cannot-be-automated}

El puente de Capacitor serializa cada llamada de JavaScript a un método nativo registrado en `StrataStoragePlugin.m`. En cualquier entorno web o de Node, `isCapacitor()` devuelve `false` y toda llamada a `StrataStorage.*` va al respaldo web: no hay forma de arrancar un entorno de iOS o Android fuera de un dispositivo real o un simulador.

Eso significa que cuatro cosas no se pueden verificar fuera de un dispositivo real:

- **Varios almacenes SQLite**: si dos instancias de `SqliteAdapter` con valores distintos de `database`/`table` producen tablas físicamente separadas en el disco.
- **Forma del valor al volver**: si el `get` nativo devuelve el envoltorio `StorageValue` completo (con `created`, `updated`, `expires`, `tags`, `metadata`) y no solo el valor interior.
- **`size(true)`**: si el lado nativo rellena el desglose de bytes `detailed.keys / values / metadata`.
- **Filesystem**: si las lecturas y escrituras llegan de verdad al directorio de documentos de la app en ambas plataformas.

La macro CAP_PLUGIN de `StrataStoragePlugin.m` es el punto de registro: si falta un método en esa lista, cada llamada a él desde JS devuelve `undefined` sin avisar. Revisa primero esa lista cuando un método parezca no estar disponible.

---

## 2. Preparar la app anfitriona {#2-host-app-setup}

Necesitas una app de Capacitor que tenga `strata-storage` como dependencia local. La app de demostración en `example-apps/demo-app/` es la opción de referencia. Si prefieres una app limpia, los pasos de abajo crean una desde cero.

### 2.1 Crear (o reutilizar) una app anfitriona de Capacitor {#21-create-or-reuse-a-capacitor-host-app}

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

### 2.2 Apuntar a tu compilación local de strata-storage {#22-point-to-your-local-build-of-strata-storage}

Compila primero el paquete y luego usa una referencia `file:` para que la app anfitriona vea exactamente tu código nativo.

```bash
# From the strata-storage root
yarn build

# In your host app's package.json, add:
# "strata-storage": "file:../../"   (adjust the relative path)
yarn install
```

### 2.3 Agregar las plataformas nativas (omítelo si ya existen) {#23-add-native-platforms-skip-if-they-already-exist}

```bash
npx cap add ios
npx cap add android
```

### 2.4 Sincronizar {#24-sync}

Hay que sincronizar cada vez que vuelvas a compilar `strata-storage` o toques un archivo nativo.

```bash
npx cap sync ios
npx cap sync android
```

`cap sync` copia el bundle JS compilado y el plugin nativo a los proyectos de Xcode y Gradle. No instala CocoaPods.

### 2.5 iOS: CocoaPods / SPM {#25-ios--cocoapods--spm}

```bash
cd ios/App
pod install
cd ../..
```

Si el proyecto usa Swift Package Manager en lugar de CocoaPods, abre `ios/App/App.xcodeproj` en Xcode, ve a **File > Packages > Resolve Package Versions** y espera a que termine.

Con CocoaPods, abre el workspace, nunca el `.xcodeproj`:

```bash
npx cap open ios
# or, with CocoaPods: open ios/App/App.xcworkspace
```

Elige un simulador o un dispositivo conectado en la barra de Xcode y pulsa **Run** (⌘R).

### 2.6 Android: sincronización de Gradle {#26-android--gradle-sync}

```bash
npx cap open android
```

Se abre Android Studio. Espera a que termine **Gradle sync** (barra de progreso en la parte inferior). Si falla, prueba **Build > Sync Project with Gradle Files** y revisa los errores en el panel de salida **Build**.

Elige un emulador o un dispositivo conectado en la lista de dispositivos y pulsa **Run** (el triángulo verde).

### 2.7 Conectar el script de prueba a la app {#27-plumbing-the-test-script-into-the-app}

Lo más simple es agregar un botón en la app anfitriona que llame a una función `runStorageTests()` y muestre los resultados en un elemento `<pre>` visible o en el registro nativo. Los fragmentos del §3 son funciones asíncronas independientes que puedes llamar desde ese botón. Usa `console.log` (visible en la consola del dispositivo de Xcode y en `adb logcat`) para anotar los resultados mientras recorres la matriz.

---

## 3. Matriz de pruebas {#3-test-matrix}

Todos los fragmentos usan `defineStorage()` de `strata-storage`. Impórtalo al principio de tu archivo de prueba:

```typescript
import { defineStorage } from 'strata-storage';
import { PreferencesAdapter } from 'strata-storage/capacitor';
import { SecureAdapter } from 'strata-storage/capacitor';
import { SqliteAdapter } from 'strata-storage/capacitor';
import { FilesystemAdapter } from 'strata-storage/capacitor';
```

Cada sección es independiente. Puedes ejecutarlas en cualquier orden y por separado.

---

### 3.1 Preferences (UserDefaults / SharedPreferences) {#31-preferences-userdefaults--sharedpreferences}

**Almacén nativo:** `NSUserDefaults` en iOS, `SharedPreferences` en Android. Los datos se conservan entre reinicios de la app, pero no están cifrados. No guardes aquí tokens ni credenciales.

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

**Resultados esperados:**

| Paso | Esperado |
|------|----------|
| `get` después de `set` | Devuelve `'hello-native'` (cadena, no null) |
| `keys` | El arreglo incluye las dos claves escritas |
| `keys` después de `remove` | `pref_key_a` ausente; las demás claves presentes |
| `keys` después de `clear` | Arreglo vacío `[]` |

**Comprobar la persistencia:** cierra la app por completo (desliza en iOS, fuerza la detención en Android), ábrela de nuevo y llama a `storage.get('pref_test_key', { storage: 'preferences' })` antes de llamar a `clear`. Debe seguir devolviendo `'hello-native'`.

---

### 3.2 Secure (Keychain / Android Keystore) {#32-secure-keychain--android-keystore}

**Almacén nativo:** Keychain de iOS (`SecItemAdd`/`SecItemCopyMatching`); en Android, AES-256-GCM con claves generadas en Android Keystore. Tu app no proporciona ninguna clave.

**Nota sobre Android:** Strata Storage 5.x compila con la API 37. Si falla la sincronización de Gradle, revisa las herramientas de Capacitor 9 y el SDK de compilación de la app anfitriona antes de volver a probar **File > Sync Project with Gradle Files** en Android Studio.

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

**Persistencia tras reiniciar la app:** esta es la propiedad más importante del adaptador Secure. Después de llamar a `set`, fuerza el cierre de la app y ábrela de nuevo. Luego:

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

**Resultados esperados:**

| Paso | Esperado |
|------|----------|
| `get` después de `set` | Devuelve la cadena secreta exacta |
| `keys` | Contiene `'secure_token'` |
| `get` después de `remove` | Devuelve `null` |
| `get` después de reiniciar la app | Devuelve la cadena secreta exacta (Keychain / Android Keystore sobrevivió al reinicio) |

#### 3.2b Android: actualizar desde 4.x {#32b-android-upgrading-from-4x}

La versión 4.x guardaba los valores seguros en `EncryptedSharedPreferences` de Jetpack. 5.x los guarda en su propio archivo, cifrado con claves de Android Keystore, y mueve cada valor anterior la primera vez que se lee.

1. Instala una versión de la app anfitriona que use `strata-storage@4.0.1` y escribe `secure_token` con el fragmento de arriba.
2. Instala encima una versión que use 5.x. No desinstales entre una y otra, porque eso borra los datos.
3. Lee `secure_token`. Debe devolver el mismo secreto.
4. Fuerza la detención de la app, ábrela de nuevo y vuelve a leer. Ahora el valor viene del archivo nuevo.

#### 3.2c Android: después de una restauración {#32c-android-after-a-restore}

Una copia de seguridad puede traer de vuelta el archivo cifrado, pero nunca su clave. Lee un valor seguro en la instalación restaurada: `get()` debe rechazarse con `StorageReadError` (`code: 'STORAGE_READ_FAILED'`). Un `null` aquí significaría "no hay nada guardado", y eso no es cierto.

---

### 3.3 SQLite {#33-sqlite}

Hay cuatro cosas que verificar: (a) el envoltorio `StorageValue` completo sobrevive a la escritura y la lectura, (b) el TTL devuelve null pasado el plazo, (c) dos instancias del adaptador con distinto `database`/`table` no comparten datos y (d) `size(true)` devuelve el desglose `detailed`.

#### 3.3a Escribir y leer un valor con etiquetas, TTL y metadatos {#33a-value-round-trip-with-tags-ttl-and-metadata}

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

**Qué se verifica:** el `get` nativo devuelve el objeto `StorageValue<T>` completo, no los bytes de la columna. El adaptador JS hace `result.value as StorageValue<T>`: si el lado nativo devuelve solo el valor interior, fallan todas las comprobaciones de forma de arriba.

#### 3.3b Vencimiento por TTL {#33b-ttl-expiry}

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

#### 3.3c Aislamiento entre almacenes {#33c-multi-store-isolation}

Este es el centro del contrato de varios almacenes: dos instancias de `SqliteAdapter` con parámetros `database` o `table` distintos deben corresponder a tablas físicas separadas y nunca mezclar sus datos.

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

**Qué se verifica:** el código nativo usa el `database` y la `table` que recibe, así que `alpha.db` y `beta.db` son archivos distintos en el disco. Si los ignorara, ambos almacenes devolverían el último valor escrito.

#### 3.3d Forma de `size(true)` {#33d-sizetrue-shape}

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

**Forma esperada de `info`:**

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

Los bytes exactos varían según el dispositivo y el contenido; lo que importa es que los tres campos de `detailed` estén presentes y no sean negativos.

---

### 3.4 Filesystem {#34-filesystem}

**Almacén nativo:** un archivo JSON por clave, escrito en un subdirectorio propio del almacenamiento aislado de la app:

- iOS: `<NSDocumentsDirectory>/strata_storage/<sanitised-key>.json`
- Android: `<Context.getFilesDir()>/strata_storage/<sanitised-key>.json`

El envoltorio `StorageValue` completo se serializa en JSON y se escribe como contenido del archivo. `keys()` enumera el directorio. `size()` suma los tamaños de los archivos.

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

**Verificar el archivo físico (opcional, pero recomendable):**

En el simulador de iOS puedes confirmar que el archivo existe en la ventana de dispositivos y simuladores de Xcode: **Window > Devices and Simulators**, elige tu simulador, pulsa el icono de ajustes junto a la app y selecciona **Download Container**. Descomprime el `.xcappdata` y busca `AppData/Documents/strata_storage/fs_doc.json`.

En el emulador de Android, usa **Device File Explorer** de Android Studio (panel inferior derecho): ve a `data/data/<your.app.id>/files/strata_storage/`. Después de un `set` correcto, `fs_doc.json` debería verse ahí.

---

### 3.5 `isAvailable` por tipo de almacenamiento {#35-isavailable-per-storage-type}

Llama a `isAvailable()` en cada adaptador antes de ejecutar la matriz completa para confirmar que el puente del plugin está conectado. Si alguno devuelve `false` sin que lo esperes, consulta el §5, Solución de problemas.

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

**Matriz de plataformas esperada:**

| Tipo de almacenamiento | Simulador de iOS | Dispositivo iOS real | Emulador de Android | Dispositivo Android real |
|---|:---:|:---:|:---:|:---:|
| `preferences` | `true` | `true` | `true` | `true` |
| `secure` | `true` | `true` | `true` | `true` |
| `sqlite` | `true` | `true` | `true` | `true` |
| `filesystem` | `true` | `true` | `true` | `true` |

`isAvailable()` devuelve `false` en la plataforma web (sin Capacitor) a propósito: `isCapacitor()` protege la comprobación. Ejecutar estas pruebas en una pestaña del navegador siempre devolverá `false`.

---

## 4. Lista de resultados esperados y obtenidos {#4-expected-vs-actual-checklist}

Imprime o copia esta tabla. Marca cada celda mientras recorres la matriz de pruebas en cada plataforma. Una celda está en verde cuando pasan todas las llamadas a `console.assert` y el registro muestra `PASS <section>`.

| Prueba | Simulador de iOS | Dispositivo iOS real | Emulador de Android | Dispositivo Android real |
|---|:---:|:---:|:---:|:---:|
| **isAvailable: preferences** | ☐ | ☐ | ☐ | ☐ |
| **isAvailable: secure** | ☐ | ☐ | ☐ | ☐ |
| **isAvailable: sqlite** | ☐ | ☐ | ☐ | ☐ |
| **isAvailable: filesystem** | ☐ | ☐ | ☐ | ☐ |
| **Preferences: set / get** | ☐ | ☐ | ☐ | ☐ |
| **Preferences: keys** | ☐ | ☐ | ☐ | ☐ |
| **Preferences: remove** | ☐ | ☐ | ☐ | ☐ |
| **Preferences: clear** | ☐ | ☐ | ☐ | ☐ |
| **Preferences: persistencia tras reiniciar** | ☐ | ☐ | ☐ | ☐ |
| **Secure: set / get** | ☐ | ☐ | ☐ | ☐ |
| **Secure: remove** | ☐ | ☐ | ☐ | ☐ |
| **Secure: persistencia tras reiniciar** | ☐ | ☐ | ☐ | ☐ |
| **Secure: un valor escrito por 4.x se lee después de actualizar** | — | — | ☐ | ☐ |
| **Secure: tras una restauración, `get` lanza un error y no devuelve null** | — | — | ☐ | ☐ |
| **SQLite: escribir y leer un valor (forma del envoltorio)** | ☐ | ☐ | ☐ | ☐ |
| **SQLite: el vencimiento por TTL devuelve null** | ☐ | ☐ | ☐ | ☐ |
| **SQLite: aislamiento entre almacenes** | ☐ | ☐ | ☐ | ☐ |
| **SQLite: forma de size(true)** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem: isAvailable** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem: set / get** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem: keys / remove** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem: size** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem: clear** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem: archivo visible en el directorio Documents** | ☐ | ☐ | ☐ | ☐ |

---

## 5. Solución de problemas {#5-troubleshooting}

### Plugin sin registrar: cada llamada devuelve `undefined` {#plugin-not-registered--every-call-returns-undefined}

La capa de JavaScript recibe `undefined` de todas las llamadas nativas cuando a la macro `CAP_PLUGIN` de `StrataStoragePlugin.m` le falta un método o el archivo no se compiló en el target nativo. Comprueba:

1. Abre `ios/Plugin/StrataStoragePlugin.m` y confirma que el método que llamas aparece en el bloque `CAP_PLUGIN(StrataStoragePlugin, "StrataStorage", ...)`. La lista completa debería ser:
   ```
   isAvailable, get, set, remove, clear, keys, size, query, cleanupExpired,
   getUserDefaults, setUserDefaults, getKeychain, setKeychain
   ```
   Las operaciones de Filesystem pasan por los métodos genéricos `get/set/remove/clear/keys/size` con `storage: 'filesystem'`; no necesitan entradas CAP_PLUGIN aparte.
2. Ejecuta de nuevo `npx cap sync ios` para copiar el archivo `.m` actualizado al proyecto de Xcode, limpia la compilación (**Product > Clean Build Folder**, ⇧⌘K) y vuelve a compilar.

### iOS: falla `pod install` o no se encuentra el plugin {#ios-pod-install-fails-or-plugin-not-found}

- Confirma que `strata-storage` aparece en `ios/App/Podfile` (proyectos con CocoaPods) después de `cap sync`. Si no aparece, comprueba que `node_modules/strata-storage/StrataStorage.podspec` existe y es válido.
- Ejecuta `pod repo update` y luego `pod install` otra vez si la caché del repositorio está desactualizada.
- Con SPM: asegúrate de que la referencia local en la lista de paquetes de Xcode apunta al directorio correcto de `strata-storage`. Después de volver a ejecutar `yarn build`, puede que haya que restablecer la caché de SPM en **File > Packages > Reset Package Caches**.

### Android: `isAvailable()` devuelve `false` para `secure` {#android-isavailable-returns-false-for-secure}

Strata Storage 5.x necesita la API 26 o una más reciente. Confirma el SDK mínimo combinado de la app anfitriona y usa una imagen de emulador con API 26 o superior.

Si la app anfitriona todavía compila por debajo de la API 37, actualiza su configuración de Android y sincroniza de nuevo:

```groovy
// android/app/build.gradle
android {
    compileSdkVersion 37
    defaultConfig {
        minSdkVersion 26
    }
}
```

### Android: `StorageReadError` para una clave que "no está en este dispositivo" {#android-storagereaderror-for-a-key-that-is-not-on-this-device}

Los datos de la app volvieron desde una copia de seguridad, y Android nunca respalda la clave que los cifró. Esos valores ya no se pueden leer. Vacía el almacén seguro y pide a la persona que inicie sesión una vez más:

```typescript
await storage.clear({ storage: 'secure' });
```

### Varios almacenes SQLite: ambos devuelven el mismo valor {#sqlite-multi-store-both-stores-return-the-same-value}

Los métodos nativos `get`/`set`/`clear`/`keys` reciben `database` y `table` del objeto de opciones de JS. Si los dos almacenes siguen chocando, registra las opciones de la llamada de Capacitor en el código nativo para confirmar que llegan los parámetros. En Android es `call.getString("database")` en el código Java; en iOS es `call.getString("database")` en el código Swift. Un `nil` significa que el adaptador JS no está pasando el parámetro.

### Filesystem: `isAvailable()` devuelve `false` {#filesystem-isavailable-returns-false}

`FilesystemAdapter.isAvailable()` llama a `StrataStorage.isAvailable({ storage: 'filesystem' })` a través del plugin. El código nativo debe tratar el caso `'filesystem'` de forma explícita y devolver `{ available: true }`. Si no tiene una rama `filesystem`, terminará en un error o devolverá `false`. Confirma que la tabla de despacho nativa cubre los cuatro tipos de almacenamiento.

### Xcode: no se encuentra la clase `StrataStoragePlugin` al ejecutar {#xcode-stratastorageplugin-class-not-found-at-runtime}

Limpia los datos derivados: en Xcode, ve a **Product > Clean Build Folder** (⇧⌘K), borra `~/Library/Developer/Xcode/DerivedData` y vuelve a compilar. Si la clase sigue sin aparecer, confirma que `StrataStoragePlugin.swift` está incluido en la fase **Compile Sources** del target.

