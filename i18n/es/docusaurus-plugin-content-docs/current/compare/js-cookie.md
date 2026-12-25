---
title: "Pasar de js-cookie a Strata Storage"
sidebar_label: "Desde js-cookie"
description: "Cambia las lecturas y escrituras de js-cookie por el adaptador de cookies de Strata Storage, y por qué las cookies que lee un servidor deben seguir en js-cookie."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# Pasar desde js-cookie

Lee esto antes de cambiar nada: el adaptador de cookies de Strata guarda un sobre JSON con el prefijo `strata_`, no tu valor tal cual. Un servidor, o cualquier otro script que lea `theme=dark`, no lo encontrará. Las cookies que lee algo más deben seguir en js-cookie. Mueve solo las que lee únicamente tu código de cliente.

## Cada llamada de js-cookie y su forma en Strata {#each-js-cookie-call-and-its-strata-form}

| js-cookie | Strata Storage |
|---|---|
| `Cookies.set(name, value)` | `storage.set(name, value, { storage: 'cookies' })` |
| `Cookies.get(name)` | `storage.get(name, { storage: 'cookies' })` |
| `Cookies.remove(name)` | `storage.remove(name, { storage: 'cookies' })` |
| `Cookies.set(name, value, { expires: 7 })` | `storage.set(name, value, { storage: 'cookies', ttl: 7 * 86_400_000 })` |
| `{ secure, sameSite }` | `adapters: { cookies: { secure, sameSite } }`, una sola vez en la instancia |
| `{ domain, path }` | `new CookieAdapter('strata_', { domain, path })` ([adaptador de cookies](../api/adapters/web/cookies.md)) |

El `expires` de js-cookie cuenta días; `ttl` cuenta milisegundos. Aquí, `secure` y `sameSite` no son opciones de cada llamada.

## Mover cookies por su nombre {#move-named-cookies}

`Cookies.get()` devuelve todas las cookies que la página puede ver, incluso las que no son tuyas, así que enumera las tuyas por nombre.

```ts
import Cookies from 'js-cookie';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ adapters: { cookies: { secure: true, sameSite: 'lax' } } });

const OURS = ['theme', 'language'];

export async function moveCookies(): Promise<void> {
  for (const name of OURS) {
    const value = Cookies.get(name);
    if (value === undefined) continue;
    await storage.set(name, value, { storage: 'cookies', ttl: 30 * 86_400_000 });
    Cookies.remove(name);
  }
}
```

js-cookie no informa cuándo vence una cookie, así que la copia tiene que elegir un vencimiento. Quitar la cookie anterior en la misma pasada hace que el bucle se pueda repetir sin riesgo. Si definiste un `path` o un `domain` al escribirla, pasa los mismos a `Cookies.remove`, o la cookie anterior seguirá ahí.

El adaptador indica un límite de 4 KB por cookie, y el sobre ocupa una parte, así que prueba con tu valor más largo. JavaScript no puede escribir cookies `HttpOnly` con ninguna de las dos bibliotecas, y los secretos de sesión no deben ir en estas.

## js-cookie en el papel {#js-cookie-on-paper}

Comprobado el 24 dic 2026. El README de js-cookie trata de cookies y nada más, así que no dice nada sobre localStorage, IndexedDB, sessionStorage, la URL, los almacenes nativos ni una sola API para web y nativo. Quitamos esas filas en lugar de llenarlas con "no se indica". [Comprueba js-cookie por tu cuenta](https://github.com/js-cookie/js-cookie) o mira las dos lado a lado en la [página comparativa](https://stratastorage.aoneahsan.com/compare/js-cookie).

| Almacén o capacidad | js-cookie | Strata Storage |
|---|---|---|
| Cookies | Sí ([fuente](https://github.com/js-cookie/js-cookie/blob/main/README.md), 24 dic 2026) | Sí |
| Sin dependencias de ejecución | Sí ([fuente](https://registry.npmjs.org/js-cookie/latest), 24 dic 2026) | Sí |

| Dato del paquete | js-cookie | Strata Storage |
|---|---|---|
| Licencia | MIT ([fuente](https://registry.npmjs.org/js-cookie/latest)) | MIT ([fuente](https://registry.npmjs.org/strata-storage/latest)) |
| Versión en npm | 3.0.8 | 5.0.1 |
| Tamaño del bundle | 876 bytes con gzip, 1,639 minificado, versión 3.0.8, 24 dic 2026 | 23,285 bytes con gzip, 83,954 minificado, versión 5.0.1, 25 dic 2026 |
| Descargas semanales | 48,285,252, del 16 dic 2026 al 22 dic 2026 ([fuente](https://api.npmjs.org/downloads/point/last-week/js-cookie)) | 220, del 16 dic 2026 al 22 dic 2026 ([fuente](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Medimos ambos tamaños el 24 dic 2026: esbuild 0.28.2, la entrada principal completa, minificada, sin las dependencias peer y luego con gzip.
