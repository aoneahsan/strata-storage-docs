---
title: "Sincronización entre pestañas"
topics: [sync, web]
description: "Avisa a otras pestañas cuando cambia un valor de Strata Storage: BroadcastChannel, el evento storage como respaldo de localStorage, configuración y límites."
---

# Guía de sincronización entre pestañas

Strata Storage puede avisar a otra pestaña del navegador cuando cambia un valor. `BroadcastChannel` es la vía principal. El evento `storage` del navegador es un respaldo para `localStorage`; `sessionStorage` no pasa de una pestaña a otra con ese evento.

## Inicio rápido {#quick-start}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['localStorage', 'memory'],
  sync: { enabled: true, storages: ['localStorage'] },
});

const unsubscribe = storage.subscribe((change) => {
  if (change.source === 'remote' && change.key === 'draft') {
    // Reload this key into your own UI state.
  }
});

await storage.set('draft', { title: 'First draft' }, {
  storage: 'localStorage',
});

// When the screen or app shell is removed:
unsubscribe();
```

La pestaña que recibe el aviso debe volver a leer la clave. Un aviso no es una fusión atómica de dos escrituras simultáneas.

## Configuración {#configuration}

```typescript
const storage = defineStorage({
  sync: {
    enabled: true,
    storages: ['localStorage', 'indexedDB'],
    conflictResolution: 'latest',
  },
});
```

`sync` acepta `enabled`, `storages` y `conflictResolution` (`'latest'`, `'merge'` o una función). No hay una opción `syncEnabled` por llamada ni un `onLog` de nivel superior. Si una clave debe quedarse local, ponla en un tipo de almacenamiento fuera de la lista de sincronización o usa otra instancia.

## Límites {#limits}

- `sessionStorage` pertenece a una pestaña; no lo uses como respaldo entre pestañas.
- Un evento de almacenamiento en `localStorage` lo provocan las escrituras de otra pestaña, no las de la actual.
- El comportamiento del almacenamiento nativo en iOS y Android necesita verificación en dispositivos; esta guía de navegador no demuestra una sincronización entre dispositivos.

## Ver también {#see-also}

- [Referencia de la API de sincronización](../../api/features/sync.md)
- [Guía de la plataforma web](../platforms/web.md)
- [Carrito de compras local](../../examples/shopping-cart.md)
- [Ejemplos de hooks de React](../../examples/react-hooks.md)
