---
title: "Solución de problemas de Strata Storage"
topics: [troubleshooting, capacitor]
description: "Resuelve problemas de Strata Storage: instalación y avisos peer, errores de ejecución, navegador, iOS y Android, lentitud, datos perdidos y TypeScript."
---

# Solución de problemas

Problemas frecuentes al usar Strata Storage y cómo resolverlos.

## Contenido {#table-of-contents}

- [Problemas de instalación](#installation-issues)
- [Errores de ejecución](#runtime-errors)
- [Problemas de cada plataforma](#platform-specific-issues)
- [Problemas de rendimiento](#performance-issues)
- [Problemas de persistencia de datos](#data-persistence-issues)
- [Problemas de TypeScript](#typescript-issues)

## Problemas de instalación {#installation-issues}

### No se encuentra el paquete {#package-not-found}

**Problema**: `npm install strata-storage` falla con un error de paquete no encontrado.

**Solución**:
```bash
# Clear npm cache
npm cache clean --force

# Try installing again
npm install strata-storage

# Or use specific version
npm install strata-storage@latest
```

### Avisos de dependencias peer {#peer-dependency-warnings}

**Problema**: aparecen avisos de dependencias peer que faltan.

**Solución**: las dependencias peer son opcionales. Instala solo lo que necesites:

```bash
# For React projects
npm install react

# For Vue projects
npm install vue

# For Angular projects
npm install @angular/core

# For Capacitor projects
npm install @capacitor/core
```

### Errores de compilación durante la instalación {#build-errors-during-installation}

**Problema**: errores al compilar el módulo nativo en iOS o Android.

**Solución**:
```bash
# iOS: Update CocoaPods
cd ios && pod update && cd ..

# Android: Clean gradle cache
cd android && ./gradlew clean && cd ..

# Sync Capacitor
npx cap sync
```

## Errores de ejecución {#runtime-errors}

### "Storage not initialized" {#storage-not-initialized}

**Problema**: una instancia `Strata` creada a mano no tiene adaptadores registrados, o el adaptador pedido no está disponible.

**Solución**: usa `defineStorage()` para los adaptadores web estándar. Se inicializa de forma diferida:

```typescript
import { defineStorage } from 'strata-storage';
const storage = defineStorage();

await storage.set('key', 'value');
```

### "Failed to get key … is not valid JSON" en la consola {#failed-to-get-key--is-not-valid-json-in-the-console}

**Síntoma.** En cada carga de página, uno o más de estos:

```
[strata-storage] Failed to get key _cltk from sessionStorage: SyntaxError: Unexpected token 's', "ts3hsf" is not valid JSON
[strata-storage] Failed to get key logger-level from localStorage: SyntaxError: Unexpected token 'w', "warn" is not valid JSON
```

**Corregido en 2.9.0: actualiza.** `yarn up strata-storage` (o `npm i strata-storage@latest`). Sin cambios de código ni migración: tus claves se quedan exactamente donde están.

**Qué pasaba.** `localStorage` y `sessionStorage` se comparten con todos los demás scripts del origen, y el prefijo de clave de los adaptadores web estaba vacío antes de 3.0.0, así que la prueba por nombre del adaptador coincidía con todas las claves del origen, incluidas las de terceros. Luego interpretaba cada una como JSON e informaba del fallo en nivel `error`. `_cltk` es la clave de sesión de Microsoft Clarity; la causa suele ser una etiqueta de analítica, no tu código. Quienes enviaban su logger a Sentry recibían un informe por cada clave ajena en cada barrido.

Había dos consecuencias más, y el mismo arreglo cierra ambas: `keys()` devolvía claves que la biblioteca nunca escribió, y el barrido del TTL podía **borrar** una clave ajena cuyo JSON llevara un `expires` vencido.

**Desde 2.9.0**, un adaptador trata una clave como propia solo cuando el valor guardado es un sobre `StorageValue`. Las claves ajenas se omiten en silencio: un valor que no es nuestro indica que la clave es de otra persona, no que haya un error. Para ver qué se omite:

```typescript
import { setLogLevel } from 'strata-storage';
setLogLevel('debug');
// [strata-storage] sessionStorage: skipping key "_cltk" — value is not readable as
// sessionStorage data (not written by this adapter).
```

**Si todavía no puedes actualizar**, sube el nivel mínimo del registro para que no aparezca la salida `error` (`setLogLevel('silent')`; ten en cuenta que también calla los errores reales), o crea `Strata` directamente y registra solo los adaptadores que usas. Ninguna de las dos cosas hace falta en 2.9.0.

### "Operation 'subscribe' is not supported by indexedDB adapter" {#operation-subscribe-is-not-supported-by-indexeddb-adapter}

**Síntoma.** `storage.subscribe(cb)` sin opciones lanza un error y a menudo impide que la aplicación arranque:

```
NotSupportedError: Operation 'subscribe' is not supported by indexedDB adapter
```

**Corregido en 2.9.0: actualiza.** La forma sin alcance se repartía entre todos los adaptadores registrados, e `indexedDB`, `cookies` y `cache` no pueden emitir eventos de cambio, así que la forma documentada de "escuchar a todos los adaptadores" fallaba en cualquier instancia predeterminada. Ahora se omiten los almacenes que no se pueden observar, y obtienes un observador conectado a los que sí avisan.

**Alternativa antes de 2.9.0** (sigue siendo válida, y más precisa cuando solo te interesa un almacén):

```typescript
storage.subscribe(cb, { storage: 'localStorage' });
```

### QuotaExceededError {#quotaexceedederror}

**Problema**: se superó la cuota de almacenamiento del navegador.

**Solución**: `localStorage` y `sessionStorage` guardan unos 5 MB por origen. Pon los valores más grandes en IndexedDB y quita lo que ha vencido antes de intentarlo otra vez:

```typescript
import { QuotaExceededError } from 'strata-storage';

try {
  await storage.set('data', largeData, { storage: 'localStorage' });
} catch (error) {
  if (!(error instanceof QuotaExceededError)) throw error;
  await storage.cleanupExpired();
  await storage.set('data', largeData, { storage: 'indexedDB' });
}
```

### EncryptionError {#encryptionerror}

**Problema**: falla el cifrado o el descifrado.

**Solución**:

```typescript
// Ensure encryption is properly configured
const storage = defineStorage({
  encryption: {
    enabled: true,
    password: 'your-password' // Use consistent password
  }
});

// Don't change password after storing encrypted data
// or you won't be able to decrypt it
```

### StorageNotAvailableError {#storagenotavailableerror}

**Problema**: el adaptador de almacenamiento pedido no está disponible.

**Solución**:

```typescript
// Check available storage types first
const storage = defineStorage();

const available = storage.getAvailableStorageTypes();
console.log('Available:', available);

// Use available storage type
if (available.includes('indexedDB')) {
  await storage.set('key', 'value', { storage: 'indexedDB' });
} else {
  // Fallback to default
  await storage.set('key', 'value');
}
```

## Problemas de cada plataforma {#platform-specific-issues}

### Problemas en navegadores web {#web-browser-issues}

#### Modo privado o de incógnito {#privateincognito-mode}

**Problema**: el almacenamiento no funciona en la navegación privada.

**Solución**: usa el adaptador de memoria como respaldo:

```typescript
const storage = defineStorage({
  defaultStorages: ['localStorage', 'indexedDB', 'memory']
});
```

#### localStorage desactivado en Safari {#safari-localstorage-disabled}

**Problema**: localStorage está desactivado en los ajustes de privacidad de Safari.

**Solución**: el respaldo automático ya viene incluido, o configúralo a mano:

```typescript
const storage = defineStorage({
  defaultStorages: ['indexedDB', 'memory'] // Skip localStorage
});
```

#### Problemas entre orígenes {#cross-origin-issues}

**Problema**: no se puede acceder al almacenamiento desde otro origen.

**Solución**: el navegador mantiene separado el almacenamiento de cada origen. Pasa el valor con `postMessage`, indica el origen al que envías y comprueba el origen de lo que recibes:

```typescript
// In the iframe
window.parent.postMessage({ theme: 'dark' }, 'https://app.example.com');

// In the parent
window.addEventListener('message', async (event) => {
  if (event.origin !== 'https://widget.example.com') return;
  await storage.set('theme', event.data.theme);
});
```

### Problemas en iOS {#ios-issues}

#### Falla la lectura de Keychain tras un reinicio {#keychain-read-fails-after-a-restart}

**Problema**: el adaptador `secure` lanza `StorageReadError` en iOS.

**Solución**: los elementos de Keychain no se pueden leer hasta que el dispositivo se desbloquea una vez después de reiniciarse. Si tu app se ejecuta en segundo plano, vuelve a intentarlo cuando pase al frente. No trates el error como "no hay nada guardado". Strata no pide permiso para Face ID, así que `Info.plist` no necesita una entrada para eso.

#### Datos perdidos tras actualizar la app {#data-lost-after-app-update}

**Problema**: los datos desaparecen después de actualizar la app.

**Solución**: el sistema puede borrar los valores que guarda el propio WebView. En una app nativa, conserva lo que debe durar en un adaptador nativo:

```typescript
await storage.set('key', 'value', { storage: 'preferences' });
```

#### No se puede abrir la base de datos SQLite {#sqlite-database-cant-be-opened}

**Problema**: no se puede crear la base de datos SQLite ni acceder a ella.

**Solución**: Strata crea la base de datos en el directorio de documentos de la app, así que no hay una ruta que configurar. Ejecuta `npx cap sync`, vuelve a compilar la app y lee el mensaje nativo del error.

### Problemas en Android {#android-issues}

#### Falla el cifrado de SharedPreferences {#sharedpreferences-encryption-fails}

**Problema**: el adaptador `secure` lanza un error.

**Solución**: Strata Storage 5.x necesita la API 26 de Android o una más reciente. Comprueba la versión de Android donde está instalada la app y el `minSdk` combinado, y luego revisa la excepción nativa del adaptador seguro. No reintentes guardar datos sensibles con un adaptador sin cifrar.

Un `StorageReadError` que dice que los datos se cifraron con una clave que "not on this device" significa que los datos de la app se restauraron desde una copia de seguridad; Android nunca incluye la clave en la copia. Llama a `await storage.clear({ storage: 'secure' })` y pide a la persona que vuelva a iniciar sesión.

#### Base de datos SQLite bloqueada {#sqlite-database-locked}

**Problema**: aparece un error de base de datos bloqueada.

**Solución**: crea una sola instancia e impórtala donde la necesites:

```typescript
// storage.ts
export const storage = defineStorage();
```

## Problemas de rendimiento {#performance-issues}

### Escrituras lentas {#slow-writes}

**Problema**: escribir datos es lento.

**Solución**: inicia juntas las escrituras independientes y desactiva la compresión en los valores pequeños:

```typescript
await Promise.all([
  storage.set('key1', 'value1'),
  storage.set('key2', 'value2'),
  storage.set('key3', 'value3')
]);

await storage.set('small', 'value', { compress: false });
```

### Lecturas lentas {#slow-reads}

**Problema**: leer datos es lento.

**Solución**: lee juntas las claves independientes y conserva en el estado de tu app un valor que lees a menudo. Una consulta lee todos los registros del almacén, así que usa `get()` cuando sepas la clave:

```typescript
const values = await Promise.all(
  ['key1', 'key2', 'key3'].map((key) => storage.get(key))
);
```

### Uso alto de memoria {#high-memory-usage}

**Problema**: la app usa demasiada memoria.

**Solución**: pon un límite en bytes al adaptador de memoria y guarda los valores grandes en IndexedDB o SQLite:

```typescript
const storage = defineStorage({
  adapters: { memory: { maxSize: 5 * 1024 * 1024 } }
});

await storage.set('large', bigData, { storage: 'indexedDB' });
```

## Problemas de persistencia de datos {#data-persistence-issues}

### Los datos no persisten {#data-not-persisting}

**Problema**: los datos desaparecen al recargar la página.

**Solución**:

```typescript
// Don't use sessionStorage or memory for persistent data
await storage.set('key', 'value', {
  storage: 'localStorage' // Persists across sessions
});

// Or use default (picks best persistent storage)
await storage.set('key', 'value');
```

### Datos perdidos tras actualizar el navegador {#data-lost-after-browser-update}

**Problema**: una actualización del navegador borra el almacenamiento.

**Solución**: usa varios lugares de almacenamiento:

```typescript
// Store in both localStorage and IndexedDB
await storage.set('important', value, { storage: 'localStorage' });
await storage.set('important', value, { storage: 'indexedDB' });

// Implement backup
async function backupData() {
  const keys = await storage.keys(undefined, { storage: 'indexedDB' });
  const data = Object.fromEntries(await Promise.all(
    keys.map(async (key) => [key, await storage.get(key, { storage: 'indexedDB' })])
  ));
  return data; // Encrypt and transfer through your own authenticated backup API.
}
```

### El TTL no hace vencer los datos {#ttl-not-expiring-data}

**Problema**: los datos no se quitan automáticamente después del TTL.

**Solución**: comprueba que la limpieza por TTL esté activada:

```typescript
const storage = defineStorage({
  ttl: {
    autoCleanup: true,
    cleanupInterval: 60000 // Check every minute
  }
});

// Verify TTL is set correctly
await storage.set('temp', 'value', {
  ttl: 5000 // 5 seconds
});

// Wait and check
setTimeout(async () => {
  const value = await storage.get('temp'); // Should be null
  console.log(value);
}, 6000);
```

## Problemas de TypeScript {#typescript-issues}

### Errores de tipos {#type-errors}

**Problema**: errores de tipos de TypeScript.

**Solución**:

```typescript
// Use generic types
interface User {
  id: number;
  name: string;
}

const storage = defineStorage();

// Type-safe operations
await storage.set<User>('user', { id: 1, name: 'John' });
const user = await storage.get<User>('user');

// user is typed as User | null
if (user) {
  console.log(user.name); // Type-safe
}
```

### Faltan definiciones de tipos {#missing-type-definitions}

**Problema**: errores de importación o tipos que faltan.

**Solución**:

```typescript
// Ensure types are imported correctly
import { defineStorage, type StrataConfig } from 'strata-storage';

// Or use namespace imports
import * as StrataStorage from 'strata-storage';
const storage = StrataStorage.defineStorage();
```

### Tipos de las integraciones con frameworks {#framework-integration-types}

**Problema**: errores de tipos en React, Vue o Angular.

**Solución**:

```typescript
// React
import { useStorage } from 'strata-storage/react';

function MyComponent() {
  const [value, setValue, loading] = useStorage<string>('key');
  // value is typed as string | null
}

// Vue
import { useStorage } from 'strata-storage/vue';

interface MyData {
  value: string;
}

const { value, loading } = useStorage<MyData>('key');
// value is Ref<MyData | null>
```

## ¿El problema sigue? {#still-having-issues}

Si todavía tienes problemas:

1. **Mira las preguntas frecuentes**: [Preguntas frecuentes](./faq.md)
2. **Consulta la documentación**: [Documentación](https://stratastorage-docs.aoneahsan.com)
3. **Activa el modo de depuración**:
   ```typescript
   const storage = defineStorage({
     debug: { enabled: true, verbosity: 'verbose' }
   });
   ```
4. **Contáctanos**: [Informar de un problema](https://stratastorage.aoneahsan.com/contact)

Cuando informes de un problema, incluye:
- Versión de Strata Storage
- Plataforma (web, iOS o Android)
- Versión del navegador o del sistema operativo
- Código mínimo que lo reproduzca
- Mensajes de error y trazas de la pila
- Lo que ya has probado

## Obtener ayuda {#getting-help}

- **Contacto o informe de un problema**: [stratastorage.aoneahsan.com/contact](https://stratastorage.aoneahsan.com/contact)
- **Documentación**: [stratastorage-docs.aoneahsan.com](https://stratastorage-docs.aoneahsan.com)
- **Correo electrónico**: aoneahsan@gmail.com
