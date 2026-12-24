---
description: "Strata Storage en apps web: una SPA, una PWA, una app sin conexión, un sitio de varias páginas, una tienda y un panel; el servidor conserva sesión y pagos."
---

# Ejemplos de aplicaciones web

Estos ejemplos usan Strata Storage para estado de clave y valor en el cliente. La autenticación, los pagos y los registros compartidos siguen siendo del servidor.

## Aplicación de una sola página (SPA) {#single-page-application-spa}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  namespace: 'my-web-app',
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await storage.set('draft:123', { title: 'First pass' }, {
  storage: 'indexedDB',
});
const draft = await storage.get<{ title: string }>('draft:123', {
  storage: 'indexedDB',
});
```

Deja las decisiones de acceso en el servidor. Un valor guardado localmente no prueba que el usuario haya iniciado sesión.

## Aplicación web progresiva (PWA) {#progressive-web-app-pwa}

El adaptador Cache actual de Strata necesita `window`, así que no está disponible dentro de un service worker. Usa directamente la API Cache del navegador en el worker para guardar peticiones y respuestas, y Strata en la página para los datos de la aplicación.

```typescript
// In the page, not the service worker:
const storage = defineStorage({ namespace: 'pwa-drafts' });
await storage.set('draft', draft, { storage: 'indexedDB' });
```

## App que funciona primero sin conexión {#offline-first-app}

```typescript
async function loadDraft(id: string) {
  const cached = await storage.get(`draft:${id}`, {
    storage: 'indexedDB',
  });
  if (!navigator.onLine) return cached;

  const response = await fetch(`/api/drafts/${encodeURIComponent(id)}`);
  if (!response.ok) return cached;
  const current = await response.json();
  await storage.set(`draft:${id}`, current, { storage: 'indexedDB' });
  return current;
}
```

Esta es una lectura en caché. Las escrituras sin conexión necesitan una cola de salida propia de la aplicación, ID de operación estables e idempotencia en el servidor; guardar un borrador en caché no lo sincroniza después por sí solo.

## Aplicación de varias páginas {#multi-page-application}

```typescript
const storage = defineStorage({ namespace: 'site-preferences' });
await storage.set('theme', 'dark', { storage: 'localStorage' });
```

Las páginas del mismo origen pueden leer la preferencia con el mismo espacio de nombres. El prefijo físico `strata:` se aplica de forma predeterminada a las áreas compartidas de web storage.

## Ejemplo de tienda en línea {#e-commerce-example}

El borrador de un carrito puede vivir localmente hasta que la persona inicie sesión o vaya a pagar:

```typescript
const storage = defineStorage({ namespace: 'cart-draft' });
await storage.set('items', cartItems, { storage: 'localStorage' });
```

El servidor debe volver a calcular el precio, las existencias, los descuentos y el estado del pago. Nunca tomes el total de un carrito local como el importe que se cobra.

## Aplicación de panel {#dashboard-application}

```typescript
const storage = defineStorage({
  namespace: 'dashboard-ui',
  sync: { enabled: true, storages: ['localStorage'] },
});

await storage.set('layout', layout, { storage: 'localStorage' });
```

`sync` es una configuración de la instancia, no una opción de cada llamada a `set()`. El servidor sigue siendo la fuente de verdad de los datos del panel que comparten los usuarios.

## Optimización del rendimiento {#performance-optimization}

Usa Strata para datos, no para JavaScript ejecutable. Carga los módulos por la vía de importación normal del navegador y guarda en caché solo resultados serializables cuando sea útil:

```typescript
const module = await import('./report-view.js');
const result = module.calculate(reportInput);
await storage.set('report-summary', result, {
  storage: 'indexedDB',
  ttl: 300_000,
});
```

## Ver también {#see-also}

- [Ejemplo de Capacitor](./capacitor-app.md)
- [Guía de la plataforma web](../guides/platforms/web.md)
- [Patrones de estado de sesión](../guides/patterns/sessions.md)
