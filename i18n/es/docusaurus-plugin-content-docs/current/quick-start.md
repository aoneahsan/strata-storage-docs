---
sidebar_position: 3
title: "Inicio rápido: escribir y leer un valor"
sidebar_label: "Inicio rápido"
description: "Instala Strata Storage y escribe, lee y quita tu primer valor con los adaptadores web incluidos, configura una instancia para tu app y elige una guía."
---

# Inicio rápido

Tu primer `set()` necesita un adaptador disponible. La instancia `storage` de `strata-storage/default` registra los adaptadores web estándar y se inicializa en el primer uso. No tienes que construirla ni inicializarla.

<a id="install"></a>
## 📦 Instalar {#install}

```bash
yarn add strata-storage
```

El paquete es solo ESM y necesita [Node 24.13 o posterior](https://github.com/aoneahsan/strata-storage/blob/main/package.json) en tus herramientas. No tiene dependencias de ejecución. Las integraciones con React, Vue, Angular, Firebase y Capacitor son importaciones opcionales por subruta, con sus propios requisitos peer.

<a id="write-and-read-a-value"></a>
## 🛠️ Escribir y leer un valor {#write-and-read-a-value}

```typescript
import { storage } from 'strata-storage/default';

await storage.set('draft', { title: 'First pass' });
const draft = await storage.get<{ title: string }>('draft');

console.log(draft?.title); // First pass

await storage.remove('draft');
console.log(await storage.has('draft')); // false
```

El orden de preferencia predeterminado es `localStorage`, `indexedDB`, `sessionStorage` y luego `memory`. La instancia también registra `cookies` y `cache`; `keys()`, `clear()` y `size()` sin una opción de almacenamiento abarcan todos los adaptadores registrados. `subscribe()` escucha a los adaptadores registrados que admiten eventos de cambio. El adaptador URL se exporta, pero hay que registrarlo de forma explícita. Consulta la [elección del almacén](/configuration#storage-selection) antes de llamar a un `clear()` amplio.

`get<T>()` devuelve `T | null` cuando indicas `T`; sin él, el resultado es `unknown | null`. El parámetro de tipo describe tus datos a TypeScript. No valida los datos guardados al ejecutar.

<a id="configure-one-instance-for-your-app"></a>
## ⚙️ Configurar una instancia para tu app {#configure-one-instance-for-your-app}

Usa `defineStorage()` cuando necesites otra preferencia de adaptadores u otras funciones. Registra los adaptadores web estándar y se inicializa de forma diferida, igual que `storage`.

```typescript
import { defineStorage } from 'strata-storage';

export const appStorage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await appStorage.set('theme', 'dark');
const theme = await appStorage.get<string>('theme');
```

`defaultStorages` define el orden de preferencia; **no** limita qué adaptadores se registran. Para excluir un adaptador, usa `adapters: { <name>: false }` en la configuración. [Configuración](/configuration) explica las opciones de los adaptadores y el prefijo de clave `strata:` que usan `localStorage` y `sessionStorage` desde 3.0.

<a id="choose-a-framework-or-native-guide"></a>
## 📱 Elegir una guía de framework o nativa {#choose-a-framework-or-native-guide}

La API principal funciona sin un provider. Para un framework, crea una instancia con `defineStorage()` y conéctala:

- [React](/examples/frameworks/react): conecta los hooks con `createStrataHooks()`.
- [Vue](/examples/frameworks/vue): conecta los composables con `createStrataComposables()`.
- [Angular](/examples/frameworks/angular): proporciona una instancia con `provideStrata()`.

En iOS y Android, registra los adaptadores de Capacitor, ejecuta `yarn cap sync` y verifica las lecturas y escrituras en un dispositivo. Una prueba en el navegador no ejercita Keychain, el cifrado de Android Keystore, SQLite ni el sistema de archivos nativo. Sigue la [guía de verificación en dispositivos](/guides/platforms/device-verification).

<a id="explore-feature-guides-and-limits"></a>
## 🎛️ Explorar las guías de funciones y sus límites {#explore-feature-guides-and-limits}

- El [cifrado](/guides/features/encryption) y la [compresión](/guides/features/compression) son opcionales y usan la API asíncrona.
- El [vencimiento](/api/features/ttl) admite TTL absoluto o deslizante.
- Las [consultas](/guides/features/queries) filtran valores guardados; Strata Storage sigue siendo almacenamiento de clave y valor en el cliente, no una base de datos multiusuario.
- La [migración del prefijo de clave](/configuration#key-prefix) mueve al leer las claves de `localStorage` y `sessionStorage` de 2.x que cumplen los requisitos, no en un barrido masivo.
- Si una app de navegador solo necesita `localStorage`, úsalo directamente.

<a id="api-reference"></a>
## ➡️ Referencia de la API {#api-reference}

Abre la [referencia de la API](/api/core/strata) para ver los contratos de métodos y opciones, o prueba los [ejemplos de uso básico](/examples/basic-usage) para otra escritura y lectura.
