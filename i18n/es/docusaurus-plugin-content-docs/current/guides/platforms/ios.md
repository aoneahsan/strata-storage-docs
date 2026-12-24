---
title: "Guía de la plataforma iOS"
topics: [ios, capacitor]
description: "Strata Storage en iOS: instala y prepara el plugin de Capacitor, elige entre UserDefaults, Keychain, SQLite y archivos, y verifica en un dispositivo real."
---

# Guía de la plataforma iOS

El plugin de Capacitor de Strata Storage ofrece en iOS los adaptadores `preferences` (UserDefaults), `secure` (Keychain), `sqlite` y `filesystem`.

Strata Storage 5.x está hecho para Capacitor 9 e iOS 16 o posterior.

## Instalación {#installation}

```bash
yarn add strata-storage
yarn cap sync ios
```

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
await storage.set('session_token', token, {
  storage: 'secure',
  ttl: 3_600_000,
});
```

La función registra los adaptadores nativos solo dentro de una app de Capacitor. Usa la instancia `storage` ya preparada en toda la aplicación.

## Opciones de almacenamiento {#storage-choices}

| Adaptador | Úsalo para | Límite |
|---|---|---|
| `preferences` | Ajustes pequeños de la app | Sin cifrar; sin opción de sincronización con iCloud en `StrataConfig` |
| `secure` | Datos sensibles de clave y valor | Sin opción de aviso biométrico ni de accesibilidad de Keychain en `StorageOptions` |
| `sqlite` | Conjuntos más grandes de clave y valor estructurados | `Strata` no tiene una API atómica `transaction()` en su nivel principal |
| `filesystem` | Valores JSON en archivos | El adaptador nativo fija el directorio |

Las definiciones del plugin de Capacitor incluyen métodos de bajo nivel para Keychain y UserDefaults, pero las opciones del adaptador de `Strata` no exponen App Groups, un requisito biométrico, la sincronización con iCloud ni un directorio por llamada. Si tu app necesita alguno de esos comportamientos, usa una integración nativa que verifiques aparte.

## Verificación {#verification}

Ejecuta la [matriz de pruebas nativas](./device-verification.md) en un simulador o un dispositivo. Comprueba los valores después de forzar el cierre y abrir de nuevo la app, y luego confirma la ruta de almacenamiento nativo que usa cada adaptador. Una prueba en el navegador no puede demostrar la persistencia en Keychain, UserDefaults, SQLite o el sistema de archivos.

## Ver también {#see-also}

- [Guía de Capacitor](./capacitor.md)
- [Adaptador SQLite](../../api/adapters/capacitor/sqlite.md)
- [Adaptador secure](../../api/adapters/capacitor/secure.md)
