---
description: "Compara los adaptadores de Strata Storage: dónde guarda los valores cada uno, qué plataforma puede leerlos y qué límites conviene revisar antes de elegir."
---

# Adaptadores de almacenamiento

Strata Storage ofrece las mismas operaciones de clave y valor sobre distintos almacenes. El adaptador elegido determina dónde viven los valores y qué plataforma puede leerlos.

## Mapa de adaptadores {#adapter-map}

| Adaptador | Dónde se ejecuta | Qué guarda | Preparación |
|---|---|---|---|
| [Memory](./web/memory.md) | Entorno de JavaScript | Valores temporales que se borran al recargar | Incluido en el conjunto web predeterminado |
| [LocalStorage](./web/localstorage.md) | Página del navegador | Valores persistentes de un origen | Incluido en el conjunto web predeterminado |
| [SessionStorage](./web/sessionstorage.md) | Página del navegador | Valores de la sesión de una pestaña | Incluido en el conjunto web predeterminado |
| [IndexedDB](./web/indexeddb.md) | Página del navegador | Datos persistentes de clave y valor | Incluido en el conjunto web predeterminado |
| [Cookies](./web/cookies.md) | Página del navegador | Valores pequeños en cookies del navegador | Incluido en el conjunto web predeterminado |
| [Cache](./web/cache.md) | Página del navegador | Datos de clave y valor serializables en JSON sobre la API Cache | Incluido en el conjunto web predeterminado |
| [URL](./web/url.md) | Página del navegador | Estado de interfaz pequeño y compartible, en la consulta o el hash | Registra `URLAdapter` de forma explícita |
| [Preferences](./capacitor/preferences.md) | Capacitor en iOS/Android | Preferencias nativas de la app | Registra los adaptadores de Capacitor |
| [Secure](./capacitor/secure.md) | Capacitor en iOS/Android | Valores mediante Keychain o el cifrado con Android Keystore | Registra los adaptadores de Capacitor |
| [SQLite](./capacitor/sqlite.md) | Capacitor en iOS/Android | Datos nativos de clave y valor sobre SQLite | Registra los adaptadores de Capacitor |
| [Filesystem](./capacitor/filesystem.md) | Capacitor en iOS/Android | Un archivo JSON por clave | Registra los adaptadores de Capacitor |

La cuota del navegador, los límites del almacenamiento nativo y la latencia varían según el navegador, el dispositivo, el tamaño de los datos y la operación. La tabla no promete una capacidad ni un rendimiento. Prueba la ruta de lectura en cada plataforma que publiques; la [verificación en dispositivos](../../guides/platforms/device-verification.md) sigue siendo obligatoria para los adaptadores nativos.

## Elegir un adaptador {#choose-an-adapter}

`defineStorage()` registra el conjunto estándar del navegador y se inicializa en la primera operación. Sin una opción `storage` explícita, Strata prueba en orden los `defaultStorages` configurados y usa el primer adaptador registrado que esté disponible. No ordena los adaptadores por velocidad, fiabilidad ni capacidad.

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await storage.set('draft', { title: 'Working copy' });
const draft = await storage.get<{ title: string }>('draft');
```

Para usar un adaptador concreto, indica su nombre. Una lista de respaldo se prueba en el orden que elijas:

```typescript
await storage.set('draft', { title: 'Working copy' }, { storage: 'indexedDB' });
await storage.set('session-note', 'editing', {
  storage: ['sessionStorage', 'memory'],
});
```

Registra los adaptadores nativos antes de elegir `preferences`, `secure`, `sqlite` o `filesystem`:

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const nativeStorage = defineStorage();
await registerCapacitorAdapters(nativeStorage);
await nativeStorage.set('device-setting', 'on', { storage: 'preferences' });
```

El ejemplo nativo necesita un entorno de Capacitor y una verificación en el dispositivo. El adaptador Secure usa los recursos de la plataforma, pero las opciones públicas de Strata no piden autenticación biométrica ni prometen claves respaldadas por hardware. No tomes una prueba en el navegador como prueba del comportamiento nativo.

## Límite de las capacidades {#capability-boundary}

La API de Strata expone operaciones de clave y valor. Sus adaptadores IndexedDB y SQLite usan el sistema de almacenamiento que tienen debajo, pero Strata no expone transacciones nativas de base de datos, índices ni SQL directo a través de `storage`. Usa directamente una API de la plataforma cuando necesites esas funciones. El adaptador Cache guarda valores serializables, no objetos `Request`/`Response` ni cachés de peticiones de un service worker; para eso usa directamente la API Cache del navegador.

`storage.getCapabilities(name)` informa las capacidades que declara un adaptador después de registrarlo. Los indicadores de capacidad describen la interfaz del adaptador; no reemplazan una comprobación de disponibilidad en ejecución ni una prueba de leer, escribir y leer.

Para crear y registrar un adaptador propio, sigue la [guía de adaptadores personalizados](../../guides/advanced/custom-adapters.md). Para los adaptadores opcionales de Firebase, sigue la [guía de Firebase](../../guides/platforms/firebase.md) y selecciónalos de forma explícita después de configurarlos.
