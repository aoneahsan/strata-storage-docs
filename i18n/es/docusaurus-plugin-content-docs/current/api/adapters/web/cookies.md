---
description: "Guarda valores pequeños y no sensibles en cookies con el adaptador cookies de Strata Storage, y por qué conviene poco volumen: viajan en cada petición."
---

# Adaptador Cookie

Guarda valores pequeños y no sensibles en las cookies del navegador.

:::info Área de almacenamiento compartida
El adaptador usa de forma predeterminada el prefijo `strata_` en el nombre de las cookies. Solo enumera y borra los valores escritos en el sobre de almacenamiento de Strata. Consulta [a quién pertenece una clave](../../../configuration.md#key-ownership).
:::

## Preparación {#setup}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  adapters: { cookies: { secure: true, sameSite: 'lax' } },
});

await storage.set('language', 'en', {
  storage: 'cookies',
  ttl: 86_400_000,
});
const language = await storage.get<string>('language', { storage: 'cookies' });
```

`StrataConfig.adapters.cookies` acepta `secure` y `sameSite` (`'strict'`, `'lax'` o `'none'`). Son ajustes de la instancia, no opciones para pasar a `set()` o `get()`. El navegador limita el tamaño de las cookies; este adaptador informa un límite de 4 KB por cookie.

Para definir un dominio o una ruta, crea y registra directamente un `CookieAdapter`:

```typescript
import { Strata, CookieAdapter } from 'strata-storage';

const storage = new Strata({ defaultStorages: ['cookies'] });
storage.registerAdapter(new CookieAdapter('strata_', {
  domain: '.example.com',
  path: '/',
  secure: true,
  sameSite: 'lax',
}));
await storage.initialize();
```

Las cookies escritas con JavaScript no pueden ser `HttpOnly`, así que no guardes secretos de sesión con este adaptador. Si un servidor necesita una cookie de sesión `HttpOnly`, debe enviar él mismo el encabezado `Set-Cookie`.

## Ver también {#see-also}

- [Adaptadores de almacenamiento](../README.md)
- [Configuración](../../../configuration.md)
- [Ejemplo de autenticación de usuarios](../../../examples/user-auth.md)
