---
description: "Mantén al día una vista de tema entre pestañas con los eventos de cambio de Strata Storage. Un aviso no hace atómicas las escrituras ni sincroniza sesiones."
---

# Ejemplos de cambios entre pestañas

Strata puede avisar a otra pestaña del navegador de un cambio en un adaptador compartido que lo admita. Un aviso ayuda a refrescar una vista; no hace atómicas dos escrituras simultáneas ni sincroniza una sesión iniciada.

## Mantener al día una vista de tema {#keep-a-theme-view-current}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  sync: { enabled: true, storages: ['localStorage'] },
});

async function applySavedTheme(): Promise<void> {
  const theme = await storage.get<'light' | 'dark'>('theme', {
    storage: 'localStorage',
  });
  document.documentElement.dataset.theme = theme ?? 'light';
}

const unsubscribe = storage.subscribe(change => {
  if (change.key === 'theme' && change.source === 'remote') {
    void applySavedTheme();
  }
});

await applySavedTheme();
await storage.set('theme', 'dark', { storage: 'localStorage' });
// Call unsubscribe() when this view is removed.
```

Una pestaña que recibe un evento remoto vuelve a leer el valor; el evento en sí no es un registro duradero. Prueba con dos pestañas reales y una recarga en el navegador al que apuntas.

## Límite de la autenticación {#authentication-boundary}

Deja las credenciales y la validez de la sesión en manos de tu servidor o tu proveedor de identidad. No pongas un token de acceso en `localStorage` ni lo difundas con Strata. Si ya hay una sesión que controla el servidor, puedes publicar un indicio que no sea secreto y volver a consultar al servidor en las otras pestañas:

```typescript
const stopSessionHints = storage.subscribe(change => {
  if (change.key === 'session-check' && change.source === 'remote') {
    void refreshSessionFromServer();
  }
});

await storage.set('session-check', Date.now(), {
  storage: 'localStorage',
});
// Call stopSessionHints() when this view is removed.
```

El indicio no inicia ni cierra la sesión de una pestaña. Solo la respuesta del servidor determina el estado de la sesión.

## Límites {#limits}

- La memoria es local de una página o un proceso, así que no sirve para comunicar pestañas.
- Una suscripción debe limpiarse cuando desaparece quien la creó.
- Varias pestañas que cambian un mismo valor pueden seguir compitiendo entre sí. Usa una operación en el servidor u otro protocolo coordinado cuando importen el orden y la unicidad.
- `StorageOptions` no tiene un interruptor `syncEnabled` por llamada. Configura la sincronización en la instancia y elige los adaptadores a conciencia.

Consulta la [referencia de sincronización](../api/features/sync.md) para ver las opciones de configuración.
