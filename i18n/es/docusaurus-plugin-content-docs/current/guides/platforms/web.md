---
description: "Strata Storage en el navegador: empieza con una instancia lista, sigue los cambios entre pestañas, convive con service workers y gestiona la cuota."
---

# Guía de la plataforma web

Los adaptadores de navegador de Strata Storage dan una sola API de clave y valor sobre varios almacenes del navegador. El adaptador que elijas sigue determinando la persistencia, la cuota y la disponibilidad.

## Empezar con una instancia lista para el navegador {#start-with-a-browser-ready-instance}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await storage.set('draft', { title: 'First pass' });
const draft = await storage.get<{ title: string }>('draft');
```

`defineStorage()` registra memory, localStorage, sessionStorage, IndexedDB, cookies y el adaptador Cache. Se inicializa de forma diferida. Sin una opción `storage` explícita, Strata recorre tus `defaultStorages` en orden y usa el primer adaptador registrado disponible; no mide ni elige el almacén más rápido.

Para elegir un almacén a propósito:

```typescript
await storage.set('setting', 'dark', { storage: 'localStorage' });
await storage.set('temporary', 'editing', { storage: 'memory' });
await storage.set('draft', { title: 'First pass' }, {
  storage: ['indexedDB', 'localStorage'],
});
```

La disponibilidad y la cuota de web storage dependen del navegador, sus ajustes de almacenamiento, el modo de navegación y el dispositivo. Prueba cada navegador al que apuntas y una lectura después de recargar. Consulta el [mapa de adaptadores](../../api/adapters/README.md) para ver qué guarda cada uno.

## Cambios entre pestañas {#cross-tab-changes}

```typescript
const sharedStorage = defineStorage({ sync: { enabled: true } });
const unsubscribe = sharedStorage.subscribe(change => {
  if (change.source === 'remote') {
    // Refresh the affected view from storage.
  }
});

// Call unsubscribe() when this view is removed.
```

Los avisos entre pestañas no hacen atómica una escritura. Usa un servidor o un protocolo coordinado para las operaciones que no deben duplicarse.

## Service workers {#service-workers}

El adaptador Cache de Strata necesita `window` y es para datos de clave y valor serializables en JSON en páginas del navegador. No es la interfaz de caché de peticiones y respuestas del navegador dentro de un service worker. En ese ámbito, usa la API Cache del navegador para el armazón de una app o para respuestas HTTP:

```javascript
// In a service worker
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open('app-shell-v1');
    await cache.add('/index.html');
  })());
});
```

Elige una versión de caché y una política de actualización para tu app. El ejemplo solo muestra la instalación y no ofrece un respaldo sin conexión ni un flujo de actualización.

## Cuota y almacenamiento persistente {#quota-and-persistent-storage}

```typescript
if (navigator.storage?.estimate) {
  const estimate = await navigator.storage.estimate();
  // Inspect estimate.usage and estimate.quota for this browser.
}
```

`navigator.storage.persist()` es una solicitud de permiso al navegador, no una garantía de que los datos de IndexedDB o Cache sobrevivan a todo lo que haga el usuario. Trata los fallos de escritura y conserva una vía de recuperación para los datos importantes.

Para la cola de salida de una aplicación, mira el [ejemplo de funcionamiento sin conexión](../../examples/offline-support.md). El servidor debe eliminar los duplicados de las operaciones reenviadas.
