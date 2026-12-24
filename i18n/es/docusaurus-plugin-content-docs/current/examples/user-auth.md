---
description: "Guarda el estado de interfaz del inicio de sesión en Strata Storage mientras el servidor controla la credencial y la autorización: flujo, estado y prácticas."
---

# Ejemplo de autenticación de usuarios

Strata Storage guarda datos de clave y valor en el cliente. No autentica a un usuario, no emite una sesión ni aplica la autorización del servidor. Eso le corresponde a la aplicación anfitriona. En una app de navegador, guarda la credencial de sesión en una cookie `HttpOnly` emitida por el servidor; ni JavaScript ni el adaptador de cookies de Strata pueden crear una.

## Flujo básico de autenticación {#basic-authentication-flow}

Los endpoints siguientes pertenecen a la aplicación del ejemplo, no a Strata Storage. El servidor valida las credenciales, crea o borra su cookie de sesión y devuelve al navegador solo datos de la cuenta que no son secretos.

```typescript
import { defineStorage } from 'strata-storage';

const uiStorage = defineStorage({
  namespace: 'account-ui',
  defaultStorages: ['sessionStorage', 'memory'],
});

async function signIn(email: string, password: string) {
  const response = await fetch('/api/session', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!response.ok) throw new Error('Sign-in failed');

  const account = await response.json();
  await uiStorage.set('lastAccountView', account.defaultView, {
    storage: 'sessionStorage',
  });
  return account;
}

async function signOut() {
  const response = await fetch('/api/session', {
    method: 'DELETE',
    credentials: 'include',
  });
  if (!response.ok) throw new Error('Sign-out failed');
  await uiStorage.clear({ storage: 'sessionStorage' });
}
```

La preferencia de interfaz es un valor de comodidad, no una prueba de que alguien haya iniciado sesión. Lee la sesión del servidor al arrancar y exige el acceso en cada ruta protegida del servidor.

## Estado de la sesión {#session-state}

```typescript
async function loadAccount() {
  const response = await fetch('/api/session', {
    credentials: 'include',
  });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error('Could not load the session');
  return response.json();
}
```

Si la aplicación usa el almacenamiento nativo de Capacitor para una credencial local, registra primero los adaptadores nativos y verifica la lectura de `secure` en un dispositivo. El adaptador `secure` no es un sistema de autenticación del servidor y no expone un requisito biométrico en `StorageOptions`.

## Buenas prácticas de seguridad {#security-best-practices}

- Haz que el servidor sea la autoridad para iniciar y cerrar sesión, los roles y la eliminación de cuentas.
- No guardes un token de acceso o de renovación en `localStorage`, `sessionStorage` o una cookie escrita con JavaScript solo porque el valor se pueda cifrar.
- Trata los valores de Strata como entrada no confiable cuando los envíes a un servidor.
- Borra los datos temporales de interfaz de la cuenta cuando el servidor confirme el cierre de sesión.
- Prueba el vencimiento y la recuperación con la API de sesión real de la aplicación anfitriona.

## Ver también {#see-also}

- [Patrones de estado de sesión](../guides/patterns/sessions.md)
- [Adaptador secure](../api/adapters/capacitor/secure.md)
- [Guía de cifrado](../guides/features/encryption.md)
