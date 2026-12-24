---
title: "Medir el trabajo de almacenamiento"
topics: [examples, performance]
description: "Mide en tu propia app las lecturas, escrituras y consultas locales de Strata Storage, con una muestra acotada por adaptador y dispositivo."
---

# Medir el trabajo de almacenamiento

La velocidad del almacenamiento depende del adaptador, del navegador o dispositivo, del tamaño del valor y del resto de tu aplicación. Mide la escritura y lectura que usas de verdad. La API de Strata no tiene un método `setMany()` ni una configuración `indexedDB.indexes`.

- [Medir una muestra acotada](#measure)
- [Elegir la vía de almacenamiento](#path)
- [Coste de las consultas](#query)

<a id="measure"></a>
## ⏱️ Medir una muestra acotada {#measure}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
const samples = Array.from({ length: 20 }, (_, index) => ({
  id: index,
  title: `Draft ${index}`,
}));

const started = performance.now();
for (const item of samples) {
  await storage.set(`draft:${item.id}`, item, { storage: 'indexedDB' });
}
const writeMilliseconds = performance.now() - started;

const readStarted = performance.now();
const first = await storage.get<{ id: number; title: string }>(
  'draft:0', { storage: 'indexedDB' },
);
const readMilliseconds = performance.now() - readStarted;
```

Ejecuta esto en cada navegador al que apuntas, con valores representativos. `writeMilliseconds` y `readMilliseconds` son mediciones de esa ejecución, no una promesa de velocidad de todo el paquete. Limpia las claves de la muestra cuando termine la medición.

<a id="path"></a>
## 🗂️ Elegir la vía de almacenamiento {#path}

`memory` pierde los valores al recargar. `localStorage` escribe de forma síncrona en el navegador. `indexedDB` es un almacén asíncrono del navegador. Indica el adaptador de forma explícita cuando importe que tus datos perduren:

```typescript
await storage.set('preview', { open: true }, { storage: 'memory' });
await storage.set('draft', { title: 'Working copy' }, {
  storage: 'indexedDB',
});
```

La compresión es opcional. Solo se ejecuta cuando la instancia está configurada para ella, y puede dejar un valor sin comprimir si el resultado no sería más pequeño:

```typescript
const compressedStorage = defineStorage({
  compression: { enabled: true, threshold: 1024 },
});
const articleText = 'A representative paragraph. '.repeat(100);
await compressedStorage.set('article', articleText, {
  storage: 'indexedDB',
  compress: true,
});
```

Reemplaza el `articleText` de la muestra por el valor de tu aplicación. Compara una escritura y una lectura representativas con la compresión activada y desactivada antes de adoptarla.

<a id="query"></a>
## 🔎 Coste de las consultas {#query}

`storage.query()` recorre las claves del adaptador elegido y decodifica cada valor antes de comparar. Strata no expone índices de IndexedDB ni de SQL en su API de clave y valor. Usa una consulta en el servidor para conjuntos de datos grandes o compartidos; mantén acotadas las consultas locales y mídelas en el dispositivo de destino.
