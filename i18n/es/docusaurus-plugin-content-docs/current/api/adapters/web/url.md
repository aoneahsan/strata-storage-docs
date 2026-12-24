---
title: "Adaptador de URL para estado de interfaz compartible"
sidebar_label: "Adaptador URL"
description: "Guarda en la URL el estado de interfaz que quieras compartir con el adaptador url de Strata Storage: modo query o hash, navegación, opciones y cuándo usarlo."
---
# Adaptador URL

Guarda el estado en la URL de la página: estado de interfaz que se puede compartir, marcar como favorito y que sobrevive a una recarga.

## Resumen {#overview}

El adaptador URL (`URLAdapter`, tipo de almacenamiento `'url'`) guarda cada clave como un parámetro de la URL, ya sea en la cadena de consulta (`?strata.tab=pending`) o en el fragmento hash (`#strata.tab=pending`). Está hecho para estado de interfaz pequeño y serializable que debe sobrevivir a una recarga y a la navegación: la pestaña activa, los filtros, la paginación, el elemento elegido. Se agregó en `2.5.0`.

El acceso a la URL es síncrono por naturaleza, así que este adaptador funciona con la [API síncrona](../../core/strata.md#synchronous-api). También escucha `popstate` (modo query) o `hashchange` (modo hash), de modo que ir atrás o adelante y editar la URL a mano avisan a los suscriptores como cambios `'remote'`.

### Capacidades {#capabilities}

| Función | Compatibilidad |
|---------|---------|
| Persistencia | ❌ No (vive solo mientras viva la URL) |
| Síncrono | ✅ Sí |
| Observable | ✅ Sí (`popstate` / `hashchange`) |
| Permite búsquedas | ✅ Sí (recorriendo las claves) |
| Iterable | ✅ Sí |
| Capacidad | Unos 2 KB de URL en la práctica |
| Entre pestañas | ❌ No |
| Cifrado | ❌ No |
| Transacciones | ❌ No |

## Uso {#usage}

El adaptador URL no forma parte del conjunto web predeterminado, así que regístralo de forma explícita:

```typescript
import { defineStorage, URLAdapter } from 'strata-storage';

const storage = defineStorage();
storage.registerAdapter(new URLAdapter());

// Write (no await needed — URL access is synchronous)
storage.setSync('tab', 'pending', { storage: 'url' });
storage.setSync('page', 3, { storage: 'url' });

// Read it back, e.g. on reload
const tab = storage.getSync<string>('tab', { storage: 'url' });

// The async API works too and delegates to the synchronous core
await storage.set('q', 'invoices', { storage: 'url' });
```

## Configuración {#configuration}

Configura el adaptador directamente antes de registrarlo. `StrataConfig.adapters` no tiene un campo `url`.

```typescript
import { URLAdapter } from 'strata-storage';

const storage = defineStorage();
const url = new URLAdapter();
url.configure({ mode: 'hash', history: 'push' });
storage.registerAdapter(url);
```

### Opciones de configuración {#configuration-options}

| Opción | Tipo | Predeterminado | Significado |
|--------|------|---------|---------|
| `mode` | `'query'` \| `'hash'` | `'query'` | Guarda los parámetros en la cadena de consulta o en el fragmento hash. |
| `prefix` | `string` | `'strata.'` | Prefijo en cada nombre de parámetro para no chocar con tus propios parámetros de consulta. |
| `history` | `'push'` \| `'replace'` | `'replace'` | Agrega una entrada al historial por cada escritura, o reemplaza la entrada actual. |
| `maxLength` | `number` | `2000` | Umbral de aviso (en caracteres) para la longitud total de la URL. |

## Funciones {#features}

### Reaccionar a la navegación {#reacting-to-navigation}

El adaptador emite eventos de cambio cuando la URL cambia fuera de tu código: atrás o adelante en el navegador, o alguien que edita la barra de direcciones. Suscríbete para reaccionar a esos cambios:

```typescript
storage.subscribe((change) => {
  if (change.key === 'tab') applyTab(change.newValue);
}, { storage: 'url' });
```

### Modo query o modo hash {#query-vs-hash-mode}

El modo query (`?strata.tab=...`) se comparte con el servidor en cada navegación y va bien para estado que SSR necesita leer. El modo hash (`#strata.tab=...`) mantiene el estado por completo en el cliente: el fragmento nunca se envía al servidor.

```typescript
import { defineStorage, URLAdapter } from 'strata-storage';

// Choose one mode for an instance. Query is the default.
const queryStorage = defineStorage();
queryStorage.registerAdapter(new URLAdapter());

// For fragment state, configure a separate adapter before registration.
const hashStorage = defineStorage();
const hashAdapter = new URLAdapter();
hashAdapter.configure({ mode: 'hash' });
hashStorage.registerAdapter(hashAdapter);
```

## Casos de uso {#use-cases}

### 1. Filtros de lista para compartir {#1-shareable-list-filters}

```typescript
function applyFilter(status: string, page: number) {
  storage.setSync('status', status, { storage: 'url' });
  storage.setSync('page', page, { storage: 'url' });
}

// On load, restore the filters from the URL so a shared link reproduces the view
const status = storage.getSync<string>('status', { storage: 'url' }) ?? 'all';
const page = storage.getSync<number>('page', { storage: 'url' }) ?? 1;
```

### 2. Pestaña activa que sobrevive a una recarga {#2-active-tab-that-survives-reload}

```typescript
function selectTab(tab: string) {
  storage.setSync('tab', tab, { storage: 'url' });
}

window.addEventListener('load', () => {
  selectTab(storage.getSync<string>('tab', { storage: 'url' }) ?? 'overview');
});
```

## Limitaciones {#limitations}

Lo contamos tal cual es para que elijas el almacén correcto:

- **Límites de longitud.** Las URL tienen límites prácticos (~2000 caracteres en algunos navegadores y servidores). Este adaptador es para estado pequeño, simple y serializable, no para datos en volumen. Las escrituras que pasan de `maxLength` se hacen igual, pero dejan un aviso de nivel debug que sugiere otro almacenamiento.
- **Visibilidad en el servidor.** En modo `'query'`, los datos se envían al servidor en cada navegación y aparecen en los registros del servidor, del proxy y del referrer. Usa el modo `'hash'` para estado que solo es del cliente. Nunca guardes secretos en la URL, en ningún modo.
- **Solo en el navegador.** Fuera de un navegador (SSR/Node), `isAvailable()` devuelve `false` y el adaptador se omite.
- **No es duradero.** El estado vive solo mientras viva la URL. No es almacenamiento persistente: combínalo con `localStorage`/IndexedDB si el valor debe durar más que la URL.
- **Sin cifrado ni compresión.** Como en todos los almacenes, cifrar y comprimir requieren la vía asíncrona; en el adaptador URL, de todos modos, no se recomienda guardar valores grandes o sensibles.

## Ver también {#see-also}

- [Resumen de los adaptadores de almacenamiento](../README.md)
- [API síncrona](../../core/strata.md#synchronous-api): leer y escribir la URL sin `await`
- [Adaptador LocalStorage](./localstorage.md): almacenamiento duradero solo en el cliente
- [Adaptador Cookie](./cookies.md): almacenamiento pequeño que el servidor puede leer
