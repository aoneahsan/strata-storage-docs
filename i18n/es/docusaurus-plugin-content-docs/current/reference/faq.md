---
description: "Respuestas sobre Strata Storage: entornos admitidos, si hay que llamar a initialize(), qué valores caben y cuánto, cifrado, dispositivos y migración."
---

# Preguntas frecuentes

## ¿Qué ofrece Strata Storage? {#what-does-strata-storage-provide}

Una sola API de clave y valor sobre adaptadores de navegador y de Capacitor. El adaptador elegido determina la persistencia y las plataformas disponibles. El paquete principal no tiene dependencias de ejecución; las integraciones con React, Vue, Angular, Firebase y Capacitor tienen dependencias peer opcionales.

## ¿Qué entornos se admiten? {#which-runtimes-are-supported}

La instancia estándar para navegador registra memory, localStorage, sessionStorage, IndexedDB, cookies y un adaptador de valores JSON sobre Cache. Las apps de Capacitor en iOS y Android pueden registrar los adaptadores Preferences, Secure, SQLite y Filesystem. React Native no es un entorno admitido para los adaptadores nativos. El código en Node o SSR no puede suponer que existen los objetos globales del navegador o de Capacitor.

## ¿Tengo que llamar a `initialize()`? {#do-i-call-initialize}

`defineStorage()` y la instancia única `storage` de `strata-storage/default` registran los adaptadores web estándar y se inicializan en el primer uso. Una instancia `new Strata()` creada a mano necesita que registres adaptadores antes de inicializarla o de usarla.

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('draft', 'First pass');
```

## ¿Qué valores puedo guardar? {#what-values-can-i-store}

Usa cadenas, números, booleanos, arreglos, objetos simples y `null` que se puedan serializar en JSON. `undefined`, las funciones, los símbolos y las referencias circulares no se admiten. Una `Date` se convierte en una cadena JSON; reconstruye la `Date` en tu aplicación si la necesitas.

## ¿Cuánto cabe? {#how-much-fits}

No hay una sola cuota para todo el paquete. La política del navegador, el modo de navegación, el tamaño de los datos y el espacio disponible en el dispositivo afectan los límites; el almacenamiento nativo tiene los suyos. Se puede configurar `maxSize` en el adaptador de memoria, pero eso no reserva esa cantidad de RAM. Trata los fallos de escritura y prueba valores representativos en cada plataforma.

## ¿Los datos se cifran de forma predeterminada? {#is-data-encrypted-by-default}

No. Para cifrar un valor, configura el cifrado en la instancia y proporciona una contraseña de cifrado al escribir. Un `encrypt: true` en una escritura, sobre una instancia sin el cifrado activado, no crea un cifrador. Nunca incluyas una contraseña fija en el JavaScript del navegador. El almacenamiento nativo Secure usa Keychain de iOS o el cifrado de Android Keystore después del registro en Capacitor; Strata no expone un requisito biométrico. Consulta la [guía de cifrado](../guides/features/encryption.md).

## ¿Una escritura aparece en todos los dispositivos? {#does-one-write-appear-on-every-device}

No. Los adaptadores de navegador, iOS y Android guardan los valores localmente. La sincronización entre pestañas del navegador puede avisar a otra pestaña de los cambios admitidos, pero no crea una cuenta entre dispositivos ni resuelve escrituras simultáneas. Firebase es una integración opcional con su propia preparación y autenticación.

## ¿Puedo consultar las claves o etiquetas del envoltorio? {#can-i-query-wrapper-keys-or-tags}

`query()` compara campos de cada valor decodificado. No trata la clave de almacenamiento ni los metadatos del envoltorio de Strata como campos. Si un valor contiene `{ tags: ['work'], score: 80 }`, una condición admitida es:

```typescript
const matches = await storage.query({
  tags: { $in: ['work'] },
  score: { $gte: 80 },
});
```

Usa `keys('prefix')` o `keys(/^prefix/)` cuando lo que necesitas filtrar es el nombre de la clave.

## ¿Cómo migro los datos que ya tengo? {#how-do-i-migrate-existing-data}

Sigue la [guía de migración](../migration.md) para el prefijo de clave y los cambios de adaptadores de Strata. Migrar desde otra biblioteca necesita su propio lector de los datos anteriores y una transferencia probada de leer, escribir y volver a leer; la guía no incluye una para cada biblioteca.

## ¿Por dónde empiezo? {#where-do-i-start}

Instala el paquete, sigue el [Inicio rápido](../quick-start.md) y luego elige un [adaptador](../api/adapters/README.md). Las apps nativas deben seguir la [verificación en dispositivos](../guides/platforms/device-verification.md).
