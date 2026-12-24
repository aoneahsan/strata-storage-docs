---
title: "Guía de la plataforma Android"
topics: [android, capacitor]
description: "Strata Storage en Android: instala y prepara el plugin de Capacitor, elige entre preferences, secure, sqlite y filesystem, y verifica en un dispositivo."
---

# Guía de la plataforma Android

El plugin de Capacitor de Strata Storage ofrece en Android los adaptadores `preferences` (SharedPreferences), `secure` (preferencias cifradas), `sqlite` y `filesystem`.

## Instalación {#installation}

```bash
yarn add strata-storage
yarn cap sync android
```

Strata Storage 5.x está hecho para Capacitor 9. Su biblioteca de Android compila con la API 37 y necesita la API 26 o una más reciente. El adaptador `secure` cifra con AES-256-GCM y claves guardadas en Android Keystore; los valores que escribió 4.x pasan al archivo nuevo la primera vez que se lee cada uno. La biblioteca incluye las reglas de R8 para quien la usa. La app anfitriona elige su SDK de destino; revisa la configuración combinada antes de publicar.

## Preparación nativa {#native-setup}

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: ['sqlite', 'preferences', 'memory'],
});
await registerCapacitorAdapters(storage);

await storage.set('theme', 'dark', { storage: 'preferences' });
await storage.set('draft:1', { title: 'First draft' }, { storage: 'sqlite' });
await storage.set('token', token, { storage: 'secure' });
```

Los adaptadores nativos necesitan una app de Capacitor en ejecución en Android. El adaptador Filesystem usa el directorio interno de la app, así que esta API no requiere permisos amplios de almacenamiento externo. No agregues `MANAGE_EXTERNAL_STORAGE` ni los permisos antiguos de lectura y escritura para estas operaciones.

## Opciones de almacenamiento {#storage-choices}

| Adaptador | Úsalo para | Límite |
|---|---|---|
| `preferences` | Ajustes pequeños de la app | Sin cifrar |
| `secure` | Datos sensibles de clave y valor | Sin opción de aviso biométrico en `StorageOptions` |
| `sqlite` | Conjuntos más grandes de clave y valor estructurados | `Strata` no tiene una API atómica `transaction()` en su nivel principal |
| `filesystem` | Un valor JSON en archivo por clave | Sin opción de directorio por llamada |

Los campos de configuración `adapters.preferences` y `adapters.secure` son booleanos. Opciones por llamada como `directory`, `allowBackup`, `keyAlias` y `userAuthenticationRequired` no están en la API pública de TypeScript. Define la política de copias de seguridad de Android en la configuración nativa de la app anfitriona, no en una opción de `set()` de Strata.

## Verificación {#verification}

Ejecuta la [matriz de pruebas nativas](./device-verification.md) después de sincronizar el paquete. Comprueba la lectura y la escritura, la persistencia tras forzar el cierre, el aislamiento de SQLite y las operaciones con archivos en un dispositivo o emulador. Un navegador web no ejercita el puente nativo.

## Ver también {#see-also}

- [Guía de Capacitor](./capacitor.md)
- [Adaptador SQLite](../../api/adapters/capacitor/sqlite.md)
- [Adaptador secure](../../api/adapters/capacitor/secure.md)
