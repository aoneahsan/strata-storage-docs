---
description: "Guarda datos JSON en caché con Strata Storage y deja que el TTL quite lo antiguo: caché de lectura, invalidar una familia de claves y medir si ayuda."
---

# Ejemplos de gestión de caché

Una caché solo sirve cuando un fallo se puede recuperar. Estos ejemplos guardan datos JSON en un adaptador del navegador y dejan que el TTL quite las entradas antiguas. El adaptador Cache de Strata guarda datos de clave y valor serializables en JSON; no es la caché de `Request`/`Response` del navegador.

## Caché de lectura {#read-through-cache}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ namespace: 'api-cache' });

type Profile = { id: string; name: string };

async function getProfile(id: string): Promise<Profile> {
  const key = `profile:${id}`;
  const cached = await storage.get<Profile>(key, { storage: 'indexedDB' });
  if (cached !== null) return cached;

  const response = await fetch(`/api/profiles/${encodeURIComponent(id)}`);
  if (!response.ok) throw new Error('Profile request failed');
  const profile = await response.json() as Profile;

  await storage.set(key, profile, {
    storage: 'indexedDB',
    ttl: 5 * 60 * 1000,
  });
  return profile;
}
```

El endpoint y la forma de la respuesta son de tu aplicación. Valida la respuesta del servidor antes de confiar en ella y muestra un error si falla la lectura de red o la escritura local. Un perfil en caché puede estar desactualizado hasta que venza su TTL; elige un TTL adecuado para tus datos.

## Invalidar una familia de claves {#invalidate-a-key-family}

```typescript
await storage.clear({ storage: 'indexedDB', prefix: 'profile:' });
```

`clear()` acepta filtros como `prefix`, `pattern` y `olderThan`. No acepta un callback `filter`. Para revisar primero las claves, usa `storage.keys(/^profile:/, { storage: 'indexedDB' })`.

## Medir tu caché {#measure-your-cache}

Un resultado de `query()` contiene `{ key, value }`, no los metadatos del TTL. No puede decir cuántas entradas guardadas han vencido. Cuenta los aciertos y los fallos en tu aplicación si esa métrica te importa. Para estimar los bytes, `storage.size(true)` informa los totales por adaptador; prueba su resultado en el adaptador y el entorno que publicas en lugar de suponer una capacidad o una latencia fijas.

Si necesitas guardar en caché objetos HTTP `Response` en un service worker, usa directamente la API Cache del navegador. El adaptador Cache de Strata necesita `window` por ahora y no funciona en el ámbito de un service worker.
