---
title: "Registro de cambios de Strata Storage"
topics: [releases, capacitor]
description: "Todas las versiones de Strata Storage por número y fecha, desde la 5.0, donde una lectura fallida lanza un error en vez de devolver null, hasta la primera."
---

# Registro de cambios

Aquí se documentan todos los cambios importantes de Strata Storage.

El formato se basa en [Keep a Changelog](https://keepachangelog.com/en/1.0.0/), y este proyecto sigue el [Versionado Semántico](https://semver.org/spec/v2.0.0.html).

## [5.0.1] - 2026-12-25 {#501---2026-12-25}

### Corregido {#fixed}

- **La caché de claves de cifrado tiene un límite.** Cada escritura cifrada usa una sal nueva, así que cada una añadía una clave derivada que se quedaba en memoria hasta cerrar la página. Ahora se conservan las 100 más recientes.
- `rxjs`, que importa `strata-storage/angular`, se declara como dependencia peer opcional.
- Los enlaces del README y de la guía para IA abren la página de la documentación directamente, sin redirección.

### Cambiado {#changed}

- Los archivos de código más grandes se dividen en otros más pequeños. Lo que exporta el paquete y cómo se comporta no cambian.

### En desuso {#deprecated}

- **Las opciones que nunca hicieron nada quedan marcadas como tales** (ISSUE-33): `native`, `cache` en el nivel superior, `performance`, `debug.logOperations`, `debug.logPerformance` y `sync.interval`. Siguen pasando la comprobación de tipos y siguen sin efecto; la próxima versión principal las elimina.

## [5.0.0] - 2026-12-24 {#500---2026-12-24}

Cinco arreglos para casos en los que Strata seguía adelante en silencio mientras los datos no se podían alcanzar o estaban sin cifrar. Cuatro cambian lo que ve tu código, así que esta es una versión principal.

### Cambios incompatibles {#breaking}

- **Una lectura fallida lanza un error.** En los cuatro almacenes nativos, `localStorage`, `sessionStorage` y la API Cache, `get()` respondía `null` tanto si no había nada guardado como si la lectura fallaba. Ahora un fallo se rechaza con el nuevo `StorageReadError` (`code: 'STORAGE_READ_FAILED'`); `null` significa que no hay nada guardado. Si tratas `null` como "sesión cerrada", ya no cerrarás la sesión de nadie porque el almacén de claves esté bloqueado.
- **`secure` nunca recurre a un almacén sin cifrar.** Con `defaultStorages: ['secure', 'localStorage']` y sin adaptadores nativos registrados, 4.x escribía el valor en `localStorage`. 5.0 lanza un error. Define `allowInsecureFallback: 'web'` para permitirlo solo en navegadores, o `true` para permitirlo en todas partes. Cualquier otro almacén de la lista que nadie haya registrado se sigue omitiendo, con un aviso en la consola.
- **La instancia `storage` ya preparada pasó a `strata-storage/default`,** con `ensureInitialized` y la exportación predeterminada. Importar `strata-storage` ya no crea una instancia. Tomar de él una sola exportación pequeña ahora cuesta 0.3 kB con gzip, frente a 20.4 kB antes. Una app que llama a `defineStorage()` sigue incluyendo los adaptadores web y crece 0.9 kB.
- **`strata-storage/capacitor` importa `@capacitor/core` por sí mismo.** Antes buscaba el plugin en `window.Capacitor`, lo que solo funciona después de que la app haya cargado `@capacitor/core`. Antes de eso, todos los almacenes nativos se declaraban no disponibles, para siempre.
- **La versión del plugin para navegador ya no ofrece `secure`.** Guardaba esos valores en IndexedDB sin cifrar.

### Cambiado {#changed-1}

- **El cifrado en Android usa claves guardadas en Android Keystore** (AES-256-GCM para las entradas, HMAC-SHA256 para sus nombres) en lugar de `EncryptedSharedPreferences` de Jetpack, que está en desuso. Los valores escritos por 4.x pasan al archivo nuevo la primera vez que se lee cada uno; la copia anterior se borra solo después de que la nueva está en el disco. El aviso de Gradle sobre la API en desuso ya no aparece. Si tu propio código nativo abre el archivo anterior directamente, lee esos valores con Strata.
- Los errores nativos incluyen su causa en el mensaje.
- Las dependencias de desarrollo y la app de demostración usan versiones actuales.

### Corregido {#fixed-1}

- Una pestaña cuya conexión de IndexedDB o Cache cerró otra pestaña la vuelve a abrir en la siguiente llamada. Antes fallaba hasta recargar la página.
- iOS: las clases de almacenamiento ya no marcan con `@objc` métodos que Objective-C no puede representar, algo que el compilador de Swift rechaza. El código de iOS de esta versión no se ha compilado; si tu compilación muestra un error, abre un issue.
- Android e iOS informan de una fila de SQLite o un archivo dañados en lugar de tratarlos como ausentes.

### En desuso {#deprecated-1}

- **4.x está cerrada y no recibe más versiones.** Usa 5.x. Pasos: [guía de migración](../migration.md#from-4x-to-50)

## [4.0.1] - 2026-12-03 {#401---2026-12-03}

### Cambiado {#changed-2}

- Las dependencias de desarrollo y la app de demostración se actualizaron a las versiones admitidas actuales, incluidos Android Gradle Plugin 9.5.3, Gradle 9.9.3, Google Services 4.6.0 y AndroidX WebKit 1.18.0.
- El lint de la biblioteca de Android ahora falla si hay errores. La versión de publicación de la demo reduce los recursos para que el informe de lint de AGP termine sin el aviso anterior.

La API de almacenamiento, los formatos de datos, el rango peer de Capacitor 9 y la ausencia de dependencias de ejecución no cambian.

## [4.0.0] - 2026-12-01 {#400---2026-12-01}

### Cambiado {#changed-3}

- El plugin nativo está hecho para Capacitor 9, la API 26 de Android o una más reciente e iOS 16 o posterior. Las apps con Capacitor 8 pueden quedarse en 3.x, que ya no recibe versiones.
- Android proporciona las reglas de R8 a las apps anfitrionas. El plugin se compila con Android Gradle Plugin 9.4.1 y la API 37.
- Las dependencias de desarrollo se actualizaron a las versiones estables admitidas actuales. TypeScript sigue en 6.0.3 mientras el analizador de lint no admita TypeScript 7.

## [3.1.7] - 2026-11-20 {#317---2026-11-20}

### Documentación {#documentation}

- El README enumera el paquete de npm, el sitio web, la documentación y cada plataforma publicada. Sin cambios de código.

## [3.1.6] - 2026-11-17 {#316---2026-11-17}

### Cambiado {#changed-4}

- `Strata` carga los gestores de cifrado, compresión y sincronización cuando esas funciones se activan durante `initialize()`. Las apps que no los usan evitan llevar ese código en el bundle inicial. La API pública y el comportamiento en ejecución no cambian.

## [3.1.5] - 2026-11-16 {#315---2026-11-16}

Versión de mantenimiento: sin cambios en la API ni en la ejecución. Se actualizaron el requisito de Node del README y las herramientas de desarrollo.

## [3.1.4] - 2026-10-31 {#314---2026-10-31}

### Corregido {#fixed-2}

- La opción pública `storage` de TypeScript acepta ahora los nombres de los adaptadores opcionales de Firebase, `firestore` y `realtime`, después de que la integración los registre. El comportamiento en ejecución no cambia.
- El resumen de versiones del README y el flujo de trabajo de mantenimiento coinciden con el proceso actual.

## [3.1.3] - 2026-10-31 {#313---2026-10-31}

Solo documentación: sin cambios de código, API ni `dist/`.

### Cambiado {#changed-5}

- **README:** la insignia de CI ya no está (las versiones se compilan y verifican localmente; no hay CI alojada), y la sección de limitaciones dice que los controles se ejecutan antes de cada versión.

## [3.1.2] - 2026-10-30 {#312---2026-10-30}

Sin cambios de JavaScript ni de API: `dist/` equivale al de 3.1.1.

### Eliminado {#removed}

- **El script `postinstall`.** Instalar el paquete ya no ejecuta nada en tu proyecto; los pasos de preparación que mostraba (incluido `npx cap sync` para apps de Capacitor) están en el inicio rápido del README.

### Cambiado {#changed-6}

- **La CLI `npx strata-storage` pasó de `scripts/` a `bin/`.** El comando no cambia.
- **Android:** los `compileSdkVersion` y `targetSdkVersion` de respaldo (que se usan solo cuando tu app no los define) son ahora 36. Los valores de tu app siguen teniendo prioridad.
- **Compilación y controles:** `tsc` + `tsc-alias` reemplazan el script de compilación propio, y `yarn gates` ejecuta typecheck, lint, build y una suite de Vitest sobre el `dist/` compilado (la regla que decide a quién pertenece una clave y la fila de versión del README).

## [3.1.1] - 2026-10-21 {#311---2026-10-21}

### Corregido {#fixed-3}

- **Importar sobre la misma clave conserva el valor migrado** (ISSUE-14). Cuando `keyPrefix: false` hace que el origen y el destino indicados sean la misma clave física, `importRawSync` conserva ahora el sobre de Strata recién escrito en lugar de borrarlo. Con claves distintas, el origen se sigue quitando solo después de que la escritura en el destino sale bien.

## [3.1.0] - 2026-09-24 {#310---2026-09-24}

### Agregado {#added}

- **`importRawSync(rawKey, key, options)`**: adopta UNA entrada ajena de `localStorage` / `sessionStorage`, indicada por su clave física exacta, en una clave de Strata, y borra la original. Es la vía de migración para datos escritos por algo distinto de esta biblioteca (un store de zustand anterior a Strata, un `setItem` directo), que las vías implícitas no adoptan nunca, a propósito. La cadena original se conserva tal cual; un valor existente en `key` tiene prioridad y no se mueve nada. Surgió al pasar los 22 stores de zustand de ZTools a Strata.

### Corregido {#fixed-4}

- **Las claves de `sessionStorage` no llevaban prefijo** (ISSUE-13). 3.0.0 documentaba que ambas áreas web se escriben con `strata:`, pero el constructor de `SessionStorageAdapter` dejaba su prefijo en `''` de forma predeterminada y anulaba el valor compartido. Ahora usa `DEFAULT_WEB_KEY_PREFIX`; las claves con sobre y sin prefijo que ya existían se migran solas al leerlas.

## [3.0.1] - 2026-09-24 {#301---2026-09-24}

### Corregido {#fixed-5}

- **Android: las apps con un AGP actual no podían configurar `:strata-storage`** (ISSUE-12). `android/build.gradle` usaba `getDefaultProguardFile('proguard-android.txt')`, que las versiones actuales de Android Gradle Plugin rechazan al configurar porque incluye `-dontoptimize`, así que fallaba la compilación de toda la app aunque la biblioteca defina `minifyEnabled false`. Ahora usa `proguard-android-optimize.txt`, como todos los plugins oficiales de Capacitor. Sin cambios de JavaScript ni de API.

## [3.0.0] - 2026-09-01 {#300---2026-09-01}

:::danger Incompatible: las claves de los adaptadores web ahora llevan prefijo
Las claves de `localStorage` y `sessionStorage` se escriben con **`strata:`**. Los datos existentes se migran solos al leerlos, así que la mayoría no tiene que hacer nada, pero **define `keyPrefix: false` si algo fuera de esta biblioteca lee una clave física directamente** (un script de tema previo al pintado, un logger que lee su propio nivel). La migración mantiene los datos accesibles a través de esta biblioteca; no puede arreglar un lector con la clave escrita a mano.
:::

### Cambios incompatibles {#breaking-1}

- **`localStorage`/`sessionStorage` usan de forma predeterminada el prefijo de clave `strata:`** (`DEFAULT_WEB_KEY_PREFIX`, exportado). 2.9.0 hizo *seguro* un espacio de claves sin prefijo (una clave es nuestra solo si su valor es un sobre `StorageValue`), y esto además lo ordena: nuestras claves se reconocen por el nombre. `cookies` (ya usa `strata_`), `indexedDB`, `cache`, `memory` y `url` no cambian: ninguno comparte espacio de claves con otros scripts. `namespace` no se ve afectado y se combina como `<keyPrefix><namespace>:<key>`.

### Agregado {#added-1}

- **`keyPrefix`**: `false` (o `''`) recupera el comportamiento anterior a 3.0; una cadena define tu propio prefijo. Un `adapters.localStorage.prefix` por adaptador sigue teniendo prioridad.
- **`migrateLegacyKeys`** (predeterminado `true`): adopta al leer las entradas sin prefijo anteriores a 3.0.

### Migration {#migration}

Si no hay nada en `strata:<key>`, se busca en `<key>` sin prefijo; si el valor es uno de los nuestros, se mueve bajo el prefijo y se devuelve. Tres propiedades, cada una verificada en un navegador:

- **Clave por clave, al leer; nunca en un barrido masivo.** Un barrido adoptaría todos los sobres sin prefijo del origen, incluidas las claves de una instancia que renunció al prefijo o de una app vecina que sigue en 2.x.
- **Nunca adopta un valor que no es nuestro.** Una clave de terceros, como `_cltk` de Microsoft Clarity, se queda exactamente donde está.
- **Nunca sobrescribe.** Un valor que ya está en la clave con prefijo tiene prioridad; la entrada antigua no se toca.

Si dos aplicaciones comparten un origen y una sigue en 2.x: define `migrateLegacyKeys: false` en la actualizada o, mejor, da a cada una un `namespace`; ya chocaban antes de esta versión.

### Corregido {#fixed-6}

- **Un temporizador activo ya no mantiene vivo un proceso de Node.** Un script breve que creaba una instancia y nunca llamaba a `close()` no terminaba; medimos que seguía colgado hasta cerrarlo a los 120 s, y ahora termina de inmediato.

## [2.9.0] - 2026-09-01 {#290---2026-09-01}

**Cierra toda la cola de problemas informados por quienes usan el paquete.** Sin cambios de API ni migración de datos: cada clave se queda exactamente donde está.

### Corregido {#fixed-7}

- **Los adaptadores web ya no tratan como propias las claves de otras aplicaciones.** `localStorage`, `sessionStorage` y las cookies se comparten con todos los scripts del origen, y el prefijo de clave predeterminado está vacío, así que una prueba por nombre coincidía con todas las claves. Ahora un adaptador reconoce sus propios datos por su **forma**: una clave es suya solo cuando el valor guardado es un sobre `StorageValue`. Esto termina con la avalancha de errores `Failed to get key … is not valid JSON` (el `_cltk` de Microsoft Clarity era el causante habitual), limita `keys()` a las claves que escribió esta biblioteca y cierra dos vías de pérdida de datos: el barrido del TTL que borraba una clave ajena cuyo JSON llevaba un `expires` vencido, y un `clear()` sin filtro que vaciaba el origen. Consulta [Solución de problemas](./troubleshooting.md) y [Configuración ▸ a quién pertenece una clave](../configuration.md#key-ownership).
- **Un `subscribe()` sin alcance ya no lanza un error.** Se repartía entre todos los adaptadores registrados e `indexedDB` lanzaba `NotSupportedError`, lo que a menudo impedía que la aplicación arrancara. Los almacenes que no se pueden observar se omiten. Consulta [`subscribe()`](../api/core/strata.md#subscribe).
- **La configuración por adaptador llega al adaptador.** `defineStorage({ adapters: { localStorage: { prefix: 'app:' } } })` no hacía nada en la vía síncrona, que se puede usar antes de que se resuelva `initialize()`. Ahora la configuración se aplica de forma síncrona al registrar.
- **`defaultStorages` también protege la vía síncrona**: si `localStorage` no está disponible, `setSync` pasa ahora al siguiente almacén de la lista en lugar de lanzar un error.
- **`clear({ expiredOnly: true })` nunca hacía nada** en `localStorage`, `sessionStorage` y cookies, y **`cleanupExpired()` informaba `0`** aunque hiciera el trabajo. Ambos están corregidos.
- **`setLogLevel` / `getLogLevel` ahora se exportan.** Estaban documentados, pero no se podían alcanzar, y ahora importan porque las claves ajenas omitidas se informan en nivel `debug`.
- **Correcciones en la documentación.** La página del adaptador `localStorage` decía que el valor predeterminado de `prefix` es `'strata_'`; es `''`. La página de `preferences` de Capacitor documentaba una opción `prefix` que no existe.

### Cambiado {#changed-7}

- `adapters: { <name>: false }` ahora omite el **registro**, no solo la inicialización. Ten en cuenta que `defaultStorages` *no* es una lista de registro: elige el adaptador predeterminado, mientras que las operaciones sobre varios adaptadores abarcan todo lo registrado.

### Llega en 3.0.0 {#coming-in-300}

Un prefijo de clave predeterminado de verdad para los adaptadores web, sobre la comprobación por forma de esta versión, con migración al leer y una opción para renunciar a él cuando los nombres físicos de las claves no pueden cambiar.

## [2.8.5] - 2026-07-25 {#285---2026-07-25}

Revisión del README, el empaquetado y los metadatos. La fila de versión del resumen ya no se publica desactualizada, `CHANGELOG.md` se incluye en el paquete, se agregaron `funding` y una `repository.url` canónica, y `homepage` apunta a este sitio de documentación. `dist/package.json` se redujo a un marcador de módulo de dos campos para que publicar desde `dist/` no pueda subir el árbol equivocado. Sin cambios de código en ejecución entre 2.8.2 y 2.8.5.

:::caution 2.8.2 fue una versión defectuosa
`2.8.2` se publicó desde un árbol desactualizado: a su documentación incluida le faltaba el paso nativo obligatorio `npx cap sync`. Está marcada como obsoleta en npm. Usa 2.8.3 o posterior.
:::

## [2.8.1] - 2026-06-30 {#281---2026-06-30}

Versión de documentación y metadatos: **sin cambios de código en ejecución ni de API**. Los informes de errores van ahora a [GitHub Issues](https://github.com/aoneahsan/strata-storage/issues); la guía de integración para IA documenta el paso nativo `npx cap sync`, la función `registerCapacitorAdapters()` y el requisito de TypeScript `moduleResolution: "bundler" | "nodenext"` para los tipos por subruta. La lista completa está en el `CHANGELOG.md` de la raíz.

## [2.8.0] - 2026-06-27 {#280---2026-06-27}

**Cambio de licencia: Apache-2.0 → MIT.** Son condiciones más flexibles que no te exigen cambios de código; la única condición es conservar el aviso de copyright y de licencia. Las versiones 2.7.1 y anteriores siguen disponibles con Apache-2.0; 2.8.0 y las posteriores usan MIT.

## [2.7.0] - 2026-06-24 {#270---2026-06-24}

Versión de corrección y veracidad a partir de una auditoría. No se quitó ninguna parte de la API pública, salvo configuración muerta; el objetivo es que el comportamiento documentado coincida con el código. La lista detallada está en el `CHANGELOG.md` de la raíz.

### Corregido {#fixed-8}
- La combinación de `compress` + `encrypt` ahora escribe y lee bien.
- `clear({ olderThan })`, la validación de claves y valores y el restablecimiento de estado de `close()` se comportan como está documentado.
- `import()`/`snapshot()` conservan los metadatos; la copia automática ya no se anida a sí misma.
- `QueryOptions` (`limit`/`skip`/`sort`/`select`) se respetan y `query()` decodifica los resultados; funcionan la limpieza de TTL en varios adaptadores y el aislamiento de claves por espacio de nombres.
- El cifrado funciona en entornos Node/SSR.

### Cambiado {#changed-8}
- El orden predeterminado de almacenes ahora pone primero los persistentes.
- **La compresión se limita al algoritmo `lz`**: `gzip` nunca se implementó y el tipo de la opción es ahora `algorithm?: 'lz'`.

### Eliminado {#removed-1}
- La configuración muerta `strategy` y el tipo sin uso `StorageStrategy` (limpieza de tipos).

## [2.6.1] - 2026-05-29 {#261---2026-05-29}

### Cambiado {#changed-9}
- Versión de documentación: el README y la guía de integración para IA se actualizaron para cubrir la paridad nativa de 2.6.0.
- Solo actualizaciones de parche de dependencias de desarrollo; el comportamiento en ejecución y la API no cambian respecto a 2.6.0.

## [2.6.0] - 2026-05-27 {#260---2026-05-27}

### Agregado {#added-2}
- **Varios almacenes SQLite**: las opciones `database` y `table` ahora se respetan en iOS y Android, así que varios almacenes SQLite independientes (archivos o tablas distintos) ya no terminan en una sola tabla física. Usa instancias `defineStorage` separadas (o una configuración `database`/`table` distinta) para mantenerlos aislados.
- **Almacén nativo en el sistema de archivos**: `FilesystemAdapter` ahora funciona en iOS y Android (antes no estaba disponible en ninguna plataforma). Un archivo por clave en el directorio de documentos o archivos de la app (`strata_storage/`), con el envoltorio completo del valor en JSON y escrituras atómicas; `isAvailable()` ahora devuelve `true`.
- **`size(true)`**: los almacenes nativos SQLite y de sistema de archivos ahora devuelven el desglose de bytes `{ keys, values, metadata }` (antes se ignoraba el indicador y solo se devolvía `{ total, count }`).

### Corregido {#fixed-9}
- **Valores completos en SQLite**: el `get` nativo ahora devuelve el envoltorio `StorageValue` completo (`{ value, created, updated, expires, tags, metadata }`) en lugar de un blob, así que el TTL, las etiquetas y los metadatos sobreviven a escribir y leer en iOS y Android. Las filas dañadas o antiguas se tratan como ausentes en lugar de lanzar un error.
- **Choque entre claves y archivos temporales**: los archivos temporales en uso ahora están en un subdirectorio reservado, así que una clave cuyo nombre se parece a un archivo temporal (por ejemplo, `"backup.tmp"`) nunca queda fuera de `keys()`/`size()` ni la borra `clear()` por error.
- **Coherencia de `size().total`**: los almacenes nativos ahora incluyen los bytes de las claves en `total`, igual que los adaptadores web.
- **Seguridad de memoria en SQLite de iOS**: los valores de texto y blob usan `SQLITE_TRANSIENT`, lo que elimina un posible uso de memoria ya liberada con buffers temporales de Swift.

### Cambiado {#changed-10}
- **`androidx.security:security-crypto`** se actualizó de `1.1.0-alpha06` → `1.1.0` (estable). La API `EncryptedSharedPreferences` / `MasterKey` no cambia.
- El archivo de la base de datos SQLite nativa ahora sale de la opción `database` (predeterminado `strata_storage` → `strata_storage.db`); los nombres de tabla se limitan a `[A-Za-z0-9_]`. Los valores guardados siguen siendo parámetros enlazados.
- Las herramientas del sitio web pasaron a Yarn 4 (Corepack).

### Notas {#notes}
- Los cambios nativos de iOS y Android de esta versión están terminados y revisados, pero necesitan verificación en dispositivos: sigue `docs/guides/platforms/device-verification.md`. El funcionamiento en web y navegador se valida con los controles de calidad (typecheck + build + lint); el proyecto no incluye un ejecutor de pruebas automáticas.

## [2.5.0] - 2026-05-26 {#250---2026-05-26}

### Agregado {#added-3}
- **Uso independiente del framework y sin provider**: `defineStorage()` devuelve una instancia lista que creas una vez y usas donde quieras, sin Provider ni inyección de dependencias (al estilo de Zustand). `createStrataHooks(instance)` (React), `createStrataComposables(instance)` (Vue) y `provideStrata(instance)` (Angular) se conectan a una instancia creada; las API de Provider, Plugin y Service siguen siendo opcionales.
- **API síncrona**: `getSync`/`setSync`/`removeSync`/`hasSync`/`keysSync`/ `clearSync` para los adaptadores que lo admiten (memory, localStorage, sessionStorage, cookies, url). Los almacenes solo asíncronos (indexedDB, cache, nativos) lanzan un error claro; una escritura síncrona con cifrado o compresión también lanza un error (son asíncronos).
- **Adaptador de estado en la URL** (`URLAdapter`): conserva el estado en la cadena de consulta (predeterminado) o en el fragmento hash, con eventos de cambio `popstate`/`hashchange`.
- **Recuperación ante desastres** (todo opcional): sumas de verificación FNV-1a que detectan daños, escrituras duraderas que se vuelven a leer, espejos en adaptadores de respaldo con reparación al leer, y `snapshot()`/`restore()` más `autoBackup` programado.
- Se exportan las utilidades de integridad (`computeChecksum`/`verifyChecksum`) y las clases de error (por ejemplo, `IntegrityError`) para usarlas con `instanceof`.

### Corregido {#fixed-10}
- **Las entradas de React, Vue y Angular ahora se compilan y se publican de verdad**: `strata-storage/react|vue|angular` apuntaban a archivos que nunca se compilaban en `dist/`, así que fallaba toda importación de un framework.
- Las operaciones sobre varios adaptadores (`keys`/`clear`/`size`/`subscribe` sin un `storage` explícito) ahora abarcan todos los adaptadores registrados y no solo el predeterminado.
- La sincronización entre pestañas ahora aplica los cambios recibidos a los adaptadores locales memory, IndexedDB y cache (antes los avisos se enviaban, pero nunca se aplicaban).
- AES-CBC ahora usa un IV correcto de 16 bytes.
- Seguridad: protección contra contaminación de prototipos al fusionar, importar y restaurar, expresiones regulares limitadas contra ReDoS, y cookies con `SameSite=Lax` + `Secure` automático de forma predeterminada.
- El plugin nativo de iOS ahora se registra en Capacitor (no tenía registro y no funcionaba); se agregaron los métodos nativos que faltaban en iOS y Android; se reforzó la accesibilidad de Keychain.

### Cambiado {#changed-11}
- Toda la salida de diagnóstico pasa ahora por un logger interno con niveles (predeterminado `warn`); la biblioteca ya no escribe en la consola de quien la usa de forma predeterminada. Se cambia con `new Strata({ debug: { enabled: true } })`.
- Dependencias actualizadas a la última versión estable (incluidos TypeScript 6 y ESLint 10). La instancia predeterminada se inicializa de forma diferida, así que importar el paquete no hace ninguna E/S. Los controles de calidad actuales son typecheck, build, lint y CI; el proyecto ya no incluye un ejecutor de pruebas automáticas.

## [2.4.1] - 2024-12-26 {#241---2024-12-26}

### Agregado {#added-4}
- Exportaciones de integración para React, Vue y Angular
- README.md completo en la raíz
- Documentación de referencia completa (registro de cambios, solución de problemas, preguntas frecuentes)
- Documentación de funciones de la API que faltaba
- Política de recursos SVG en CLAUDE.md

### Corregido {#fixed-11}
- Las exportaciones de package.json ahora incluyen las integraciones con frameworks
- Requisito de versión de Node.js alineado con la documentación (18.0.0+)
- Enlaces rotos en la documentación

### Cambiado {#changed-12}
- Estructura de la documentación actualizada para navegar mejor
- Instrucciones de instalación mejoradas

## [2.4.0] - 2024-12-20 {#240---2024-12-20}

### Agregado {#added-5}
- Integración del adaptador de Firebase
- Tipos de TypeScript mejorados
- Estructura del plugin de Capacitor

### Cambiado {#changed-13}
- Mejor manejo de errores en todos los adaptadores
- Rendimiento de IndexedDB optimizado

### Corregido {#fixed-12}
- Problemas de sincronización entre pestañas en Safari
- Casos límite del vencimiento por TTL

## [2.3.0] - 2024-12-15 {#230---2024-12-15}

### Agregado {#added-6}
- Motor de consultas avanzado con filtros por etiquetas
- Utilidades de migración de datos
- Configuración del umbral de compresión
- Serialización personalizada

### Cambiado {#changed-14}
- Rendimiento del cifrado mejorado
- Mejor gestión de memoria con conjuntos de datos grandes

### Corregido {#fixed-13}
- Fuga de memoria en el sistema de suscripciones
- Casos límite en la limpieza de TTL

## [2.2.0] - 2024-12-10 {#220---2024-12-10}

### Agregado {#added-7}
- Función de sincronización entre pestañas
- BroadcastChannel en navegadores modernos
- Respaldo con eventos de almacenamiento para navegadores antiguos

### Cambiado {#changed-15}
- API de suscripción mejorada
- Mejor manejo de eventos

### Corregido {#fixed-14}
- Condiciones de carrera en operaciones simultáneas
- Detección de la cuota de almacenamiento en navegación privada

## [2.1.0] - 2024-12-05 {#210---2024-12-05}

### Agregado {#added-8}
- Compresión con el algoritmo LZ-string
- Umbral de compresión configurable
- Compresión automática de objetos grandes

### Cambiado {#changed-16}
- Serialización y deserialización optimizadas
- Seguridad de tipos mejorada

### Corregido {#fixed-15}
- Problemas con valores null/undefined
- Tratamiento de referencias circulares

## [2.0.0] - 2024-12-01 {#200---2024-12-01}

### Agregado {#added-9}
- Reescritura completa sin dependencias
- Compatibilidad con móvil nativo mediante Capacitor
- Cifrado con la API Web Crypto
- TTL (tiempo de vida)
- Sistema de varios adaptadores de almacenamiento

### Cambiado {#changed-17}
- **INCOMPATIBLE**: nuevo diseño de la API para que sea coherente
- **INCOMPATIBLE**: se quitó la dependencia de @capacitor/preferences
- **INCOMPATIBLE**: cambió la estructura de la configuración

### Eliminado {#removed-2}
- Todas las dependencias de ejecución externas

### Guía de migración {#migration-guide}
Consulta [MIGRATION.md](../migration.md) para ver las instrucciones detalladas de migración de v1.x a v2.x.

## [1.5.0] - 2024-11-15 {#150---2024-11-15}

### Agregado {#added-10}
- Adaptador de almacenamiento en cookies
- Adaptador de la API Cache
- Adaptador FileSystem para Capacitor

### Corregido {#fixed-16}
- Manejo de transacciones de IndexedDB
- Detección de la navegación privada de Safari

## [1.4.0] - 2024-11-01 {#140---2024-11-01}

### Agregado {#added-11}
- Adaptador SQLite para plataformas móviles
- Almacenamiento seguro con Keychain (iOS) y EncryptedSharedPreferences (Android)
- Operaciones por lotes

### Cambiado {#changed-18}
- Mensajes de error mejorados
- Mejores tipos de TypeScript

## [1.3.0] - 2024-10-15 {#130---2024-10-15}

### Agregado {#added-12}
- Integración de hooks de React
- Composables de Vue
- Servicios de Angular

### Corregido {#fixed-17}
- Problemas de persistencia de datos del adaptador de memoria
- Casos límite del respaldo de localStorage

## [1.2.0] - 2024-10-01 {#120---2024-10-01}

### Agregado {#added-13}
- Adaptador IndexedDB con una API basada en Promise
- Cadena de respaldo automática
- Detección de disponibilidad del almacenamiento

### Cambiado {#changed-19}
- Detección de plataforma mejorada
- Manejo de errores mejorado

## [1.1.0] - 2024-09-15 {#110---2024-09-15}

### Agregado {#added-14}
- Adaptador SessionStorage
- Adaptador de almacenamiento en memoria
- Validación de la configuración

### Corregido {#fixed-18}
- Tratamiento de la cuota superada en localStorage
- Casos límite en la serialización de tipos

## [1.0.0] - 2024-09-01 {#100---2024-09-01}

### Agregado {#added-15}
- Primera versión
- Adaptador localStorage básico
- Compatibilidad con TypeScript
- Clase principal Strata
- Operaciones simples get/set/remove/clear

## Numeración de versiones {#version-numbering}

- **Versión principal** (X.0.0): cambios incompatibles, cambios en la API
- **Versión menor** (0.X.0): funciones nuevas, compatible con lo anterior
- **Versión de parche** (0.0.X): correcciones, compatible con lo anterior

## Política de soporte {#support-policy}

Solo la versión principal actual, 5.x, recibe publicaciones: funciones, correcciones y actualizaciones de dependencias. Todas las versiones principales anteriores están cerradas. Si usas una de ellas, actualiza con la [guía de migración](../migration.md).

## Informar de problemas {#reporting-issues}

¿Encontraste un error o quieres pedir una función? [Contáctanos](https://stratastorage.aoneahsan.com/contact).

## Enlaces {#links}

- [Sitio web](https://stratastorage.aoneahsan.com)
- [Paquete de npm](https://www.npmjs.com/package/strata-storage)
- [Documentación](https://stratastorage-docs.aoneahsan.com)
