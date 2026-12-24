---
description: "La referencia de la clase Strata: defineStorage(), la instancia storage predeterminada y new Strata(), y cada método con sus parámetros, retornos y límites."
---

# API de la clase Strata

La clase principal para trabajar con Strata Storage.

## Crear una instancia {#creating-an-instance}

Hay tres formas de obtener una instancia lista. La mayoría de las apps debería usar `defineStorage()` o el `storage` ya preparado de `strata-storage/default`: ambos registran los adaptadores web estándar y se inicializan en el primer uso, así que nunca tienes que llamar a `initialize()` tú mismo.

### `defineStorage(config?)` (recomendado) {#definestorageconfig--recommended}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage'],
});
```

Devuelve una instancia `Strata` lista para usar, con memory, `localStorage`, `sessionStorage`, IndexedDB, cookies y la API Cache ya registrados: el punto de entrada independiente del framework, al estilo de Zustand. Créala una vez en cualquier lugar e impórtala donde quieras; no hace falta un Provider. Se inicializa de forma diferida (cada operación espera internamente a que esté lista), así que puedes llamar a `get`/`set`/`subscribe` de inmediato.

### Instancia única `storage` predeterminada {#default-storage-singleton}

```typescript
import { storage } from 'strata-storage/default';

await storage.set('key', 'value'); // works immediately
```

Se crea con la misma fábrica que `defineStorage()`. Importarla no hace ninguna E/S: la inicialización ocurre en el primer uso. Junto a ella se exporta `ensureInitialized()`, por si quieres forzar que esté lista antes de una ráfaga de llamadas (es opcional e idempotente).

### `new Strata(config?)` (manual) {#new-strataconfig--manual}

```typescript
import { Strata, MemoryAdapter } from 'strata-storage';

const storage = new Strata({ defaultStorages: ['memory'] });
storage.registerAdapter(new MemoryAdapter());
await storage.initialize();
```

Usa el constructor directamente cuando quieras control total sobre los adaptadores que se registran. `registerWebAdapters(strata)` se exporta para registrar el mismo conjunto web predeterminado en una instancia propia.

#### Parámetros {#parameters}

- `config` (opcional): objeto de configuración. Consulta [StrataConfig](./types.md#strataconfig). Los campos de recuperación nuevos en `2.5.0` (`integrity`, `durableWrites`, `mirror`, `autoBackup`) se documentan en [Recuperación e integridad](../features/recovery.md).

## Métodos {#methods}

### initialize() {#initialize}

```typescript
async initialize(): Promise<void>
```

Inicializa una instancia de forma explícita. `defineStorage()` y la instancia exportada se inicializan en el primer uso; las instancias manuales necesitan adaptadores registrados antes de usarse.

```typescript
import { Strata, registerWebAdapters } from 'strata-storage';

const storage = registerWebAdapters(new Strata());
await storage.initialize();
```

### get() {#get}

```typescript
async get<T = unknown>(key: string, options?: StorageOptions): Promise<T | null>
```

Obtiene un valor del almacenamiento.

#### Parámetros {#parameters-1}
- `key`: la clave que se quiere obtener
- `options` (opcional): opciones de almacenamiento

#### Devuelve {#returns}
El valor guardado, o `null` si no se encuentra

#### Ejemplo {#example}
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

Guarda un valor en el almacenamiento.

#### Parámetros {#parameters-2}
- `key`: la clave bajo la que se guarda
- `value`: el valor que se guarda
- `options` (opcional): opciones de almacenamiento

#### Ejemplo {#example-1}
```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('username', 'john_doe');

await storage.set('draft', { status: 'editing' }, {
  storage: 'indexedDB',
  ttl: 3_600_000,
});
```

El almacenamiento nativo `secure` necesita registrar los adaptadores de Capacitor. El cifrado y la compresión necesitan una instancia configurada para esas transformaciones; consulta las guías de [preparación nativa](../../guides/platforms/capacitor.md), [cifrado](../features/encryption.md) y [compresión](../features/compression.md).

### remove() {#remove}

```typescript
async remove(key: string, options?: StorageOptions): Promise<void>
```

Quita un valor del almacenamiento.

#### Parámetros {#parameters-3}
- `key`: la clave que se quita
- `options` (opcional): opciones de almacenamiento

#### Ejemplo {#example-2}
```typescript
await storage.remove('tempData');
await storage.remove('draft', { storage: 'indexedDB' });
```

### has() {#has}

```typescript
async has(key: string, options?: StorageOptions): Promise<boolean>
```

Comprueba si una clave existe en el almacenamiento.

#### Parámetros {#parameters-4}
- `key`: la clave que se comprueba
- `options` (opcional): opciones de almacenamiento

#### Devuelve {#returns-1}
`true` si la clave existe; `false` en caso contrario

#### Ejemplo {#example-3}
```typescript
if (await storage.has('authToken')) {
  // User is authenticated
}
```

### clear() {#clear}

```typescript
async clear(options?: ClearOptions & StorageOptions): Promise<void>
```

Borra los datos guardados.

#### Parámetros {#parameters-5}
- `options` (opcional): opciones de borrado y de almacenamiento

#### Ejemplo {#example-4}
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

Obtiene todas las claves, con un filtro opcional por patrón.

#### Parámetros {#parameters-6}
- `pattern` (opcional): patrón String o RegExp para filtrar las claves
- `options` (opcional): opciones de almacenamiento

#### Devuelve {#returns-2}
Arreglo de las claves que coinciden

#### Ejemplo {#example-5}
```typescript
// Get all keys
const allKeys = await storage.keys();

// Filter by prefix
const userKeys = await storage.keys('user_');

// Filter by regex
const tempKeys = await storage.keys(/^temp_.*$/);
```

## API síncrona {#synchronous-api}

Para el código de interfaz que debe leer o escribir sin `await`, Strata ofrece las operaciones principales también de forma síncrona. Se agregó en `2.5.0`.

```typescript
getSync<T = unknown>(key: string, options?: StorageOptions): T | null
setSync<T = unknown>(key: string, value: T, options?: StorageOptions): void
removeSync(key: string, options?: StorageOptions): void
hasSync(key: string, options?: StorageOptions): boolean
keysSync(pattern?: string | RegExp, options?: StorageOptions): string[]
clearSync(options?: ClearOptions & StorageOptions): void
```

Funcionan solo con adaptadores síncronos: **`memory`, `localStorage`, `sessionStorage`, `cookies` y `url`**. Sin un `storage` explícito, `keysSync`/`clearSync` reúnen todos los adaptadores que admiten llamadas síncronas. La búsqueda recurre al registro, así que las llamadas síncronas funcionan incluso antes de que termine el `initialize()` asíncrono.

```typescript
storage.setSync('lastTab', 'inbox');
const tab = storage.getSync<string>('lastTab'); // 'inbox'
storage.setSync('filters', { status: 'open' }, { storage: 'localStorage', ttl: 60_000 });
storage.keysSync();      // string[] across memory/localStorage/sessionStorage/cookies/url
storage.clearSync();
```

### Restricciones {#constraints}

- Elegir un adaptador solo asíncrono (`indexedDB`, `cache`, `sqlite`, `filesystem`, `secure`, `preferences`) lanza un `StorageError`: usa la API asíncrona.
- `setSync` con `{ encrypt: true }` o `{ compress: true }` lanza un error: el cifrado y la compresión son asíncronos por naturaleza. Usa `await storage.set(...)`.
- `getSync` sobre un valor guardado con cifrado o compresión lanza un error. Léelo con `await storage.get(...)`.
- La API síncrona admite TTL, etiquetas y metadatos.

### importRawSync() {#importrawsync}

Adopta UNA entrada ajena de `localStorage` / `sessionStorage`, indicada por su clave física exacta, en una clave de Strata, y elimina la original. Es la vía de migración para datos escritos por algo distinto de esta biblioteca (un `localStorage.setItem` directo, un store de zustand anterior a Strata), que la migración implícita de claves antiguas no adopta nunca, a propósito. Se agregó en `3.1.0`.

```typescript
importRawSync(rawKey: string, key: string, options?: StorageOptions): string | null
```

```typescript
// Before: the app wrote localStorage.setItem('app-theme', 'dark') itself.
storage.importRawSync('app-theme', 'app-theme', { storage: 'localStorage' }); // 'dark'
storage.getSync<string>('app-theme', { storage: 'localStorage' });            // 'dark'
```

- La cadena original se conserva tal cual (no se interpreta).
- Devuelve la cadena adoptada, o `null` cuando no había nada que adoptar o `key` ya tiene un valor. Un valor existente en `key` tiene prioridad, y no se mueve nada.
- Solo `localStorage` y `sessionStorage` pueden importar. Cualquier otro adaptador lanza un `StorageError`.
- El origen se elimina solo después de que la escritura en el destino sale bien. Desde `3.1.1`, cuando `keyPrefix: false` hace que origen y destino sean la misma clave física, se conserva el sobre recién escrito (ISSUE-14).

### size() {#size}

```typescript
async size(detailed?: boolean): Promise<SizeInfo>
```

Obtiene información del tamaño del almacenamiento.

#### Parámetros {#parameters-7}
- `detailed` (opcional): incluye un desglose detallado

#### Devuelve {#returns-3}
Objeto con la información de tamaño

#### Ejemplo {#example-6}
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

Consulta el almacenamiento con condiciones avanzadas. Las condiciones se comparan con el **valor decodificado** usando **nombres de campo simples** (por ejemplo, `{ age: { $gte: 18 } }`); los campos del envoltorio, como `key`, `tags`, `created` y `expires`, **no** se pueden consultar. Consulta la [API de consultas](../features/query.md) para ver el modelo completo y los operadores (`$eq $ne $gt $gte $lt $lte $in $nin $regex $exists $type $and $or $not`).

#### Parámetros {#parameters-8}
- `condition`: condiciones de consulta que se comparan con el valor guardado
- `options` (opcional): opciones de almacenamiento más opciones de consulta (`sort`, `skip`, `limit`, `select`)

#### Devuelve {#returns-4}
Arreglo de los pares de clave y valor que coinciden

#### Ejemplo {#example-7}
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

Se suscribe a los cambios del almacenamiento.

#### Parámetros {#parameters-9}
- `callback`: función que se llama cuando hay cambios
- `options` (opcional): opciones de almacenamiento

#### Devuelve {#returns-5}
Función para cancelar la suscripción

#### Ejemplo {#example-8}
```typescript
const unsubscribe = storage.subscribe((change) => {
  console.log(`Key ${change.key} changed`);
  console.log('Old value:', change.oldValue);
  console.log('New value:', change.newValue);
});

// Later...
unsubscribe();
```

#### Qué almacenes avisan de verdad {#which-backends-actually-deliver}

Si omites `options`, se conecta a todos los adaptadores registrados **que pueden emitir eventos de cambio**: `memory`, `localStorage`, `sessionStorage` y `url`. `indexedDB`, `cookies` y `cache` no tienen avisos de cambio nativos y se omiten, así que una suscripción sin alcance escucha menos almacenes de los que están registrados. Ese es el resultado buscado: un observador que oye a todo el que puede hablar.

Nombrar de forma explícita un almacén que no se puede observar deja un aviso, porque una suscripción que nunca puede dispararse casi seguro no es lo que querías:

```typescript
storage.subscribe(cb, { storage: 'indexedDB' });
// [strata-storage] subscribe: storage "indexedDB" does not support change events,
// so this subscription will never fire.
```

:::note Antes de 2.9.0
La forma sin alcance **lanzaba** `NotSupportedError: Operation 'subscribe' is not supported by indexedDB adapter`, porque el reparto no omitía los almacenes que no pueden suscribirse, y `indexedDB` está registrado en toda instancia predeterminada. Como el error se propagaba desde lo que preparaba la suscripción, a menudo impedía que la app arrancara. Limitarla a `{ storage: 'localStorage' }` era la solución provisional; sigue funcionando y es más precisa cuando solo importa un almacén.
:::

### export() {#export}

```typescript
async export(options?: ExportOptions): Promise<string>
```

Exporta los datos guardados.

#### Parámetros {#parameters-10}
- `options` (opcional): opciones de exportación

#### Devuelve {#returns-6}
Los datos exportados como cadena

#### Ejemplo {#example-9}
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

Importa datos al almacenamiento.

#### Parámetros {#parameters-11}
- `data`: los datos que se importan
- `options` (opcional): opciones de importación

#### Ejemplo {#example-10}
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

Crea una copia de seguridad portátil y con integridad verificada de todos los datos guardados. Se agregó en `2.5.0`. La cadena devuelta incluye un manifiesto (versión, marca de tiempo, suma de verificación FNV-1a y la exportación completa con metadatos) para que [`restore()`](#restore) pueda detectar una copia dañada. Combínalo con `config.autoBackup` para instantáneas programadas.

#### Devuelve {#returns-7}
Una cadena JSON con el manifiesto de la suma de verificación y los datos.

#### Ejemplo {#example-11}
```typescript
const backup = await storage.snapshot();
// Persist `backup` to a file, server, or another storage type.
```

### restore() {#restore}

```typescript
async restore(snapshot: string, options?: ImportOptions): Promise<void>
```

Restaura los datos de una cadena de [`snapshot()`](#snapshot). Se agregó en `2.5.0`. Valida la suma de verificación del manifiesto y lanza `IntegrityError` si la copia está dañada. También acepta una cadena de exportación simple (sin manifiesto) y la importa directamente. Los datos de una instantánea se vuelven a escribir con sus envoltorios de valor completos, así que se conservan el TTL, las etiquetas, los indicadores de cifrado y las sumas de verificación.

#### Parámetros {#parameters-12}
- `snapshot`: una cadena creada por `snapshot()` (o una cadena directa de `export()`)
- `options` (opcional): opciones de importación

#### Ejemplo {#example-12}
```typescript
try {
  await storage.restore(backup);
} catch (error) {
  if (error instanceof IntegrityError) {
    // The backup is corrupted — checksum mismatch.
  }
}
```

Consulta [Recuperación e integridad](../features/recovery.md) para ver todas las herramientas de recuperación (integridad, escrituras duraderas, espejos, copia automática).

### getTTL() {#getttl}

```typescript
async getTTL(key: string, options?: StorageOptions): Promise<number | null>
```

Obtiene el tiempo de vida de una clave.

#### Parámetros {#parameters-13}
- `key`: la clave que se comprueba
- `options` (opcional): opciones de almacenamiento

#### Devuelve {#returns-8}
Milisegundos hasta el vencimiento, o `null` si no tiene TTL

#### Ejemplo {#example-13}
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

Amplía el TTL de una clave.

#### Parámetros {#parameters-14}
- `key`: la clave que se amplía
- `extension`: milisegundos que se suman al TTL actual
- `options` (opcional): opciones de almacenamiento

#### Ejemplo {#example-14}
```typescript
// Extend by 1 hour
await storage.extendTTL('session', 3600000);
```

### persist() {#persist}

```typescript
async persist(key: string, options?: StorageOptions): Promise<void>
```

Hace persistente una clave (quita el TTL).

#### Parámetros {#parameters-15}
- `key`: la clave que se hace persistente
- `options` (opcional): opciones de almacenamiento

#### Ejemplo {#example-15}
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

Obtiene los elementos que vencen dentro de un plazo.

#### Parámetros {#parameters-16}
- `timeWindow`: milisegundos hacia adelante
- `options` (opcional): opciones de almacenamiento

#### Devuelve {#returns-9}
Arreglo de los elementos que van a vencer

#### Ejemplo {#example-16}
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

Inicia a mano la limpieza de los elementos vencidos.

#### Parámetros {#parameters-17}
- `options` (opcional): opciones de almacenamiento

#### Devuelve {#returns-10}
Número de elementos eliminados

#### Ejemplo {#example-17}
```typescript
const removed = await storage.cleanupExpired();
console.log(`Cleaned up ${removed} expired items`);
```

### generatePassword() {#generatepassword}

```typescript
generatePassword(length?: number): string
```

Genera una contraseña aleatoria segura.

#### Parámetros {#parameters-18}
- `length` (opcional): longitud de la contraseña (predeterminado: 32)

#### Devuelve {#returns-11}
La contraseña generada

#### Ejemplo {#example-18}
```typescript
const password = storage.generatePassword(16);
```

### hash() {#hash}

```typescript
async hash(data: string): Promise<string>
```

Calcula el hash SHA-256 de unos datos.

#### Parámetros {#parameters-19}
- `data`: los datos de los que se calcula el hash

#### Devuelve {#returns-12}
Hash codificado en hexadecimal

#### Ejemplo {#example-19}
```typescript
const hash = await storage.hash('sensitive-data');
```

### getAvailableStorageTypes() {#getavailablestoragetypes}

```typescript
getAvailableStorageTypes(): StorageType[]
```

Obtiene la lista de tipos de almacenamiento disponibles.

#### Devuelve {#returns-13}
Arreglo con los nombres de los tipos disponibles

#### Ejemplo {#example-20}
```typescript
const types = storage.getAvailableStorageTypes();
// ['indexedDB', 'localStorage', 'sessionStorage', 'memory']
```

### getCapabilities() {#getcapabilities}

```typescript
getCapabilities(storage?: StorageType): StorageCapabilities | Record<string, StorageCapabilities>
```

Obtiene las capacidades de los adaptadores de almacenamiento.

#### Parámetros {#parameters-20}
- `storage` (opcional): un tipo de almacenamiento concreto

#### Devuelve {#returns-14}
Objeto de capacidades, o un mapa con todas

#### Ejemplo {#example-21}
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

Cierra todas las conexiones de almacenamiento y libera los recursos.

#### Ejemplo {#example-22}
```typescript
// Clean shutdown
await storage.close();
```

## Funciones de fábrica {#factory-functions}

Son exportaciones del módulo (no métodos estáticos de la clase).

### defineStorage() {#definestorage}

```typescript
function defineStorage(config?: StrataConfig): Strata
```

Crea una instancia `Strata` con los adaptadores web estándar ya registrados. Es el punto de entrada recomendado; consulta [Crear una instancia](#creating-an-instance).

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ encryption: { enabled: true, password: '…' } });
```

### registerWebAdapters() {#registerwebadapters}

```typescript
function registerWebAdapters(strata: Strata): Strata
```

Registra los adaptadores memory, `localStorage`, `sessionStorage`, IndexedDB, cookies y API Cache en una instancia existente y la devuelve para encadenar llamadas. `defineStorage()` la usa internamente; llámala directamente para agregar el conjunto web predeterminado a un `new Strata(...)` que hayas configurado tú.

### ensureInitialized() {#ensureinitialized}

```typescript
function ensureInitialized(): Promise<void>
```

Se exporta desde `strata-storage/default`. Fuerza la inicialización de la instancia `storage` predeterminada y espera a que esté lista. Es opcional (cada operación espera por sí sola) e idempotente.

## Eventos {#events}

La clase Strata emite eventos a través del sistema de suscripciones:

- `set` - Cuando se guarda un valor
- `remove` - Cuando se quita un valor  
- `clear` - Cuando se borra el almacenamiento
- `expire` - Cuando vence un elemento

## Manejo de errores {#error-handling}

Todos los métodos asíncronos pueden lanzar errores. Consulta los detalles en [Clases de error](./errors.md).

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

## Siguientes pasos {#next-steps}

- Conoce las [opciones de almacenamiento](./types.md#storageoptions)
- Explora los [adaptadores de almacenamiento](../adapters/README.md)
- Lee sobre el [manejo de errores](./errors.md)
