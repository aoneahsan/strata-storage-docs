---
slug: /ai
sidebar_label: "Para agentes de IA"
sidebar_position: 99
title: "Para agentes de IA y LLM"
keywords: [AI, LLM, agent, integration, strata-storage, machine-readable, recipes]
description: "Un mapa de strata-storage en una página para agentes de IA que programan: entradas, adaptadores, funciones opcionales, bindings, recetas y llamadas más usadas."
---

# Para agentes de IA y LLM

Esta página es un mapa denso, en una sola pantalla, de `strata-storage` para agentes de IA que programan (Claude Code, Cursor, Copilot, etc.). Existe para que puedas integrar el paquete en **cualquier** proyecto relacionando lo que el proyecto necesita con los adaptadores y las funciones correctas, sin leer todo el sitio.

> **Paquete:** `strata-storage` · versión principal actual **5.x** · MIT · **sin dependencias de ejecución**. Instalación: `npm i strata-storage` (o `yarn add strata-storage`). Node ≥ 24.13.

> Versiones para máquinas: [`/llms.txt`](https://stratastorage-docs.aoneahsan.com/llms.txt) (índice) y [`/llms-full.txt`](https://stratastorage-docs.aoneahsan.com/llms-full.txt) (toda la documentación en un solo archivo, para leerla de una vez). El paquete de npm también incluye una guía [`AI-INTEGRATION-GUIDE.md`](https://www.npmjs.com/package/strata-storage).

## Qué es {#what-it-is}

Una sola API de clave y valor, **asíncrona y síncrona**, sobre muchos almacenes: web (localStorage, IndexedDB, cookies, API Cache, memoria, URL), móvil nativo mediante Capacitor (Preferences, Keychain/Keystore, SQLite, Filesystem) y remoto opcional (Firebase). **Sin dependencias de ejecución**; las de frameworks, nativas y de Firebase son dependencias peer opcionales. Las funciones (cifrado, compresión, TTL, consultas, sincronización, integridad y recuperación) se activan si las quieres y se combinan sobre cualquier almacén.

## Puntos de entrada (mapa de importaciones) {#entry-points-import-map}

| Importación | Ofrece |
|--------|----------|
| `strata-storage` | `Strata`, `defineStorage`, todos los adaptadores web, `URLAdapter` y utilidades de las funciones. |
| `strata-storage/default` | La instancia `storage` ya preparada y `ensureInitialized`. |
| `strata-storage/capacitor` | `PreferencesAdapter`, `SecureAdapter`, `SqliteAdapter`, `FilesystemAdapter`. |
| `strata-storage/firebase` | `enableFirebaseSync`, `isFirebaseAvailable`. |
| `strata-storage/react` | `createStrataHooks` (sin provider) + `<StrataProvider>`. |
| `strata-storage/vue` | `createStrataComposables` + `StrataPlugin`. |
| `strata-storage/angular` | `provideStrata` / `StrataService` (RxJS). |

## Adaptadores (se eligen con `{ storage: '...' }`) {#adapters-pick-by--storage--}

| `storage` | Plataforma | ¿API síncrona? | Observable | Consultable | Úsalo para |
|-----------|----------|-----------|------------|-----------|----------|
| `memory` | todas | ✅ | ✅ | ✅ | pruebas, caché efímera |
| `localStorage` | web | ✅ | ✅ | ✅ | datos persistentes pequeños |
| `sessionStorage` | web | ✅ | ✅ | ✅ | datos de una sesión |
| `indexedDB` | web | ❌ | ❌ | ✅ | datos grandes o estructurados |
| `cookies` | web | ✅ | ❌ | ✅ | datos pequeños que el servidor puede leer |
| `cache` | web | ❌ | ❌ | ✅ | recursos sin conexión / blobs grandes |
| `url` | web | ✅ | ✅ | ✅ | estado de interfaz compartible en la URL |
| `preferences` | Capacitor | ❌ | ❌ | ✅ | ajustes nativos simples |
| `secure` | Capacitor | ❌ | ❌ | ✅ | secretos (Keychain/Keystore) |
| `sqlite` | Capacitor | ❌ | ❌ | ✅ | datos estructurados / varios almacenes (`database`+`table`) |
| `filesystem` | Capacitor | ❌ | ❌ | ✅ | valores con forma de documento |
| `firestore` | Firebase | ❌ | ✅ | ✅ | sincronizar documentos entre dispositivos o usuarios |
| `realtime` | Firebase | ❌ | ✅ | ❌ | estado compartido de baja latencia |

Los adaptadores con API síncrona admiten `getSync/setSync/...`; el resto son solo asíncronos. Consulta la [referencia de adaptadores](./api/adapters/README.md).

`defineStorage()` registra solo los adaptadores web, **excepto `url`**: llama a `storage.registerAdapter(new URLAdapter())` (importado de `strata-storage`) antes de usar `{ storage: 'url' }`. Los adaptadores nativos necesitan `registerCapacitorAdapters()`; `firestore`/`realtime` necesitan `enableFirebaseSync()`.

## Funciones (opcionales, se combinan sobre cualquier almacén) {#features-opt-in-compose-on-any-backend}

| Función | Se activa con |
|---------|-------------|
| Cifrado | configuración `encryption: { enabled, password, algorithm }`, o por operación `{ encrypt: true, encryptionPassword }` |
| Compresión | `{ compress: true }` (algoritmo `'lz'`) |
| TTL / vencimiento | `{ ttl: ms }`; `getTTL`/`extendTTL`/`persist` |
| Consulta | `query(condition)` compara los campos propios del valor guardado (operadores al estilo de MongoDB) |
| Etiquetas | `{ tags: [...] }` agrupa valores; filtra con `clear({ tags })` (las etiquetas NO se pueden consultar con `query()`) |
| Sincronización entre pestañas | `sync: { enabled: true, storages: ['localStorage'] }` |
| Sincronización entre dispositivos | `enableFirebaseSync(storage, config)` |
| Integridad / recuperación | `{ integrity, durableWrites, mirror, autoBackup }`; `snapshot()`/`restore()` |
| Espacios de nombres | `namespace` (en la configuración o por operación) aísla las claves |

Cifrado (2.7.0): `AES-GCM` (predeterminado, AEAD) o `AES-CBC` (autenticado con Encrypt-then-MAC); PBKDF2 con 600,000 iteraciones de forma predeterminada. Consulta la [API de cifrado](./api/features/encryption.md).

## Bindings de frameworks (sin provider) {#framework-bindings-provider-free}

```ts
// React
import { createStrataHooks } from 'strata-storage/react';
export const { useStorage } = createStrataHooks(defineStorage());

// Vue
import { createStrataComposables } from 'strata-storage/vue';
export const { useStorage } = createStrataComposables(defineStorage());

// Angular
import { provideStrata } from 'strata-storage/angular'; // providers: [provideStrata(defineStorage())]
```

## Recetas {#recipes}

**App web, almacén persistente rápido**
```ts
import { defineStorage } from 'strata-storage';
export const storage = defineStorage({ defaultStorages: ['indexedDB', 'localStorage'] });
await storage.set('cart', items);
```

**Valor seguro en móvil (Capacitor)**
```ts
import { defineStorage } from 'strata-storage';
import { SecureAdapter } from 'strata-storage/capacitor';
const storage = defineStorage();
storage.registerAdapter(new SecureAdapter());
await storage.set('token', jwt, { storage: 'secure' });
```

**Sincronización entre dispositivos (Firebase)**
```ts
import { enableFirebaseSync } from 'strata-storage/firebase';
await enableFirebaseSync(storage, { apiKey, authDomain, projectId, appId, firestore: true });
await storage.set('profile', data, { storage: 'firestore' });
```

**Secreto cifrado y con vencimiento**
```ts
await storage.set('otp', code, { encrypt: true, encryptionPassword: pw, ttl: 300_000 });
```

**Consultar valores guardados** (la condición se compara con los campos propios del valor guardado)
```ts
const rows = await storage.query({ status: 'active', score: { $gte: 10 } });
// => Array<{ key: string; value: T }>
```

## Paquete y contacto {#package--contact}

- **Documentación:** <https://stratastorage-docs.aoneahsan.com> · **Sitio web:** <https://stratastorage.aoneahsan.com> · **npm:** <https://www.npmjs.com/package/strata-storage>
- Hecho con ❤️ por el **equipo de Strata Storage** y mantenido por [Ahsan Mahmood](https://aoneahsan.com).
- Preguntas, problemas o ayuda con la integración: **aoneahsan@gmail.com**.

> Advertencias para agentes: el cifrado en el navegador necesita un **contexto seguro** (HTTPS/localhost) para `crypto.subtle`; `getSync`/`setSync` lanzan un error en adaptadores solo asíncronos y con valores cifrados o comprimidos: usa ahí la API asíncrona.

## La API más usada {#most-used-api}

`get<T>` · `set<T>` · `remove` · `has` · `keys` · `clear` · `query<T>` · `subscribe` · `getSync`/`setSync`/… · `snapshot`/`restore` · `getTTL`/`extendTTL`/`persist` · `cleanupExpired` · `registerAdapter`. Firmas completas: [API principal](./api/core/strata.md).

## Ver también {#see-also}

- [Instalación](./installation.md) · [Inicio rápido](./quick-start.md) · [Configuración](./configuration.md)
- [Capacitor](./guides/platforms/capacitor.md) · [Firebase](./guides/platforms/firebase.md)
- [Registro de cambios](./reference/changelog.md)
